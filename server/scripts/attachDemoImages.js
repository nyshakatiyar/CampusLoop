import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../src/config/db.js';
import Listing from '../src/models/Listing.js';
import Request from '../src/models/Request.js';
import User from '../src/models/User.js';
import {
  DEMO_CAMPUS,
  createDemoImageUrls,
  demoAccounts,
  demoListings,
} from './demoData.js';

const TARGET_DATABASE = 'campusloop';
const ACTIVE_REQUEST_STATUSES = ['PENDING', 'ACCEPTED'];

class AttachDemoImagesError extends Error {}

const readDatabaseName = (uri) => {
  try {
    return decodeURIComponent(new URL(uri).pathname.replace(/^\/+/, ''));
  } catch {
    throw new AttachDemoImagesError('MONGODB_URI must be a valid MongoDB URI for the CampusLoop development database.');
  }
};

const validateConfiguration = () => {
  if (process.env.NODE_ENV?.toLowerCase() !== 'development') {
    throw new AttachDemoImagesError('Set NODE_ENV=development before attaching demo images.');
  }
  if (process.env.ATTACH_DEMO_IMAGES !== 'true') {
    throw new AttachDemoImagesError('Set ATTACH_DEMO_IMAGES=true to explicitly opt in.');
  }

  const dryRunValue = process.env.DEMO_IMAGES_DRY_RUN ?? 'true';
  if (!['true', 'false'].includes(dryRunValue)) {
    throw new AttachDemoImagesError('DEMO_IMAGES_DRY_RUN must be true or false.');
  }

  const dryRun = dryRunValue === 'true';
  if (dryRun && process.env.APPLY_DEMO_IMAGES === 'true') {
    throw new AttachDemoImagesError('Set DEMO_IMAGES_DRY_RUN=false when explicitly applying image updates.');
  }
  if (!dryRun && process.env.APPLY_DEMO_IMAGES !== 'true') {
    throw new AttachDemoImagesError('Set APPLY_DEMO_IMAGES=true as a second opt-in before writing listing images.');
  }

  const uri = process.env.MONGODB_URI;
  if (!uri || readDatabaseName(uri) !== TARGET_DATABASE) {
    throw new AttachDemoImagesError('MONGODB_URI must target the CampusLoop development database named campusloop.');
  }

  let imageUrls;
  try {
    imageUrls = createDemoImageUrls(process.env.DEMO_IMAGE_BASE_URL);
  } catch {
    throw new AttachDemoImagesError('Set DEMO_IMAGE_BASE_URL to an absolute HTTP or HTTPS base URL without credentials, query, or fragment.');
  }
  if (Object.keys(imageUrls).length !== demoListings.length) {
    throw new AttachDemoImagesError('DEMO_IMAGE_BASE_URL is required to build URLs for every demo listing image.');
  }

  return { uri, dryRun, imageUrls };
};

const withSession = (query, session) => (session ? query.session(session) : query);

const buildUpdatePlan = async ({ imageUrls, session }) => {
  const accountQuery = User.find({ email: { $in: demoAccounts.map(({ email }) => email) } })
    .select('name email campus')
    .lean();
  const accounts = await withSession(accountQuery, session);
  const expectedAccounts = new Map(demoAccounts.map((account) => [account.email, account]));
  const accountByEmail = new Map(
    accounts
      .filter(({ name, email, campus }) => (
        expectedAccounts.get(email)?.name === name && campus === DEMO_CAMPUS
      ))
      .map((account) => [account.email, account]),
  );
  const ownerIds = [...accountByEmail.values()].map(({ _id }) => _id);

  const listingQuery = Listing.find({
    owner: { $in: ownerIds },
    title: { $in: demoListings.map(({ title }) => title) },
  })
    .select('owner title status imageUrl')
    .lean();
  const listings = ownerIds.length ? await withSession(listingQuery, session) : [];
  const candidateListings = [];
  const skipped = [];

  for (const entry of demoListings) {
    const owner = accountByEmail.get(entry.ownerEmail);
    if (!owner) {
      skipped.push({ title: entry.title, reason: 'demo owner missing or profile does not match' });
      continue;
    }

    const matches = listings.filter(
      (listing) => listing.owner.toString() === owner._id.toString() && listing.title === entry.title,
    );
    if (matches.length !== 1) {
      skipped.push({
        title: entry.title,
        reason: matches.length ? 'ambiguous exact owner/title match' : 'exact demo listing not found',
      });
      continue;
    }

    const [listing] = matches;
    if (listing.status !== 'ACTIVE') {
      skipped.push({ title: entry.title, reason: 'listing is not ACTIVE' });
      continue;
    }
    candidateListings.push({ entry, owner, listing, imageUrl: imageUrls[entry.key] });
  }

  const candidateIds = candidateListings.map(({ listing }) => listing._id);
  const requestQuery = Request.find({
    listing: { $in: candidateIds },
    status: { $in: ACTIVE_REQUEST_STATUSES },
  })
    .select('listing status')
    .lean();
  const activeRequests = candidateIds.length
    ? await withSession(requestQuery, session)
    : [];
  const listingsWithActiveRequests = new Set(
    activeRequests.map(({ listing }) => listing.toString()),
  );

  const plan = [];
  for (const candidate of candidateListings) {
    const listingId = candidate.listing._id.toString();
    if (listingsWithActiveRequests.has(listingId)) {
      skipped.push({ title: candidate.entry.title, reason: 'listing has a pending or accepted request' });
    } else if (candidate.listing.imageUrl === candidate.imageUrl) {
      skipped.push({ title: candidate.entry.title, reason: 'configured image is already attached' });
    } else {
      plan.push(candidate);
    }
  }

  return { plan, skipped };
};

const applyUpdatePlan = async ({ plan, session }) => {
  for (const { entry, owner, listing, imageUrl } of plan) {
    const filter = {
      _id: listing._id,
      owner: owner._id,
      title: entry.title,
      status: 'ACTIVE',
      imageUrl: listing.imageUrl === undefined ? { $exists: false } : listing.imageUrl,
    };
    const result = await Listing.updateOne(
      filter,
      { $set: { imageUrl } },
      { session, runValidators: true, timestamps: false },
    );
    if (result.matchedCount !== 1) {
      throw new AttachDemoImagesError(`Listing changed while preparing its image update: ${entry.title}. No updates were committed.`);
    }
  }
};

const reportPlan = ({ plan, skipped }, dryRun) => {
  console.log(`Mode: ${dryRun ? 'DRY RUN - no listing records were changed.' : 'APPLY - imageUrl fields updated.'}`);
  for (const { owner, entry, listing, imageUrl } of plan) {
    console.log(
      `${dryRun ? 'Would update' : 'Updated'} "${entry.title}" for ${owner.email}: ${listing.imageUrl || '(no current image)'} -> ${imageUrl}`,
    );
  }
  for (const item of skipped) {
    console.log(`Skipped "${item.title}": ${item.reason}.`);
  }
  console.log(`Listings: ${dryRun ? `${plan.length} planned` : `${plan.length} updated`}, ${skipped.length} skipped.`);
};

const main = async () => {
  let dryRun = true;
  let result = { plan: [], skipped: [] };
  try {
    const configuration = validateConfiguration();
    dryRun = configuration.dryRun;

    const connection = await connectDB(configuration.uri);
    if (connection.db?.databaseName !== TARGET_DATABASE) {
      throw new AttachDemoImagesError('Connected database did not match the CampusLoop development database.');
    }

    if (dryRun) {
      result = await buildUpdatePlan(configuration);
      reportPlan(result, true);
      return;
    }

    const session = await mongoose.startSession();
    try {
      result = await session.withTransaction(async () => {
        const planResult = await buildUpdatePlan({ ...configuration, session });
        await applyUpdatePlan({ ...planResult, session });
        return planResult;
      });
      reportPlan(result, false);
    } finally {
      await session.endSession();
    }
  } catch (error) {
    console.error(
      error instanceof AttachDemoImagesError
        ? error.message
        : `Demo image attachment failed (${error?.name || 'UnknownError'}). Sensitive connection details were not logged.`,
    );
    process.exitCode = 1;
  } finally {
    try {
      await mongoose.disconnect();
    } catch {
      console.error('Could not close the MongoDB connection cleanly.');
      process.exitCode = 1;
    }
  }
};

await main();
