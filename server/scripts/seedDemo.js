import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import connectDB from '../src/config/db.js';
import Listing from '../src/models/Listing.js';
import User from '../src/models/User.js';
import {
  DEMO_CAMPUS,
  createDemoImageUrls,
  demoAccounts,
  demoListings,
} from './demoData.js';

const TARGET_DATABASE = 'campusloop';
const SALT_ROUNDS = 12;
const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;

class SafeSeedError extends Error {}

const counts = {
  users: { created: 0, skipped: 0 },
  listings: { created: 0, skipped: 0 },
};

const validateConfiguration = () => {
  const environment = process.env.NODE_ENV?.toLowerCase();
  if (environment === 'production') {
    throw new SafeSeedError('Demo seeding is disabled in production.');
  }
  if (environment !== 'development') {
    throw new SafeSeedError('Set NODE_ENV=development before seeding demo data.');
  }
  if (process.env.SEED_DEMO !== 'true') {
    throw new SafeSeedError('Set SEED_DEMO=true to explicitly opt in to demo seeding.');
  }

  const password = process.env.DEMO_PASSWORD;
  if (!password || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new SafeSeedError('DEMO_PASSWORD must be at least 8 characters and no more than 72 bytes.');
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) throw new SafeSeedError('MONGODB_URI is required.');

  let uriDatabase;
  try {
    const parsedUri = new URL(uri);
    uriDatabase = decodeURIComponent(parsedUri.pathname.replace(/^\/+/, ''));
  } catch {
    throw new SafeSeedError('MONGODB_URI must be a valid MongoDB URI for the CampusLoop development database.');
  }
  if (uriDatabase !== TARGET_DATABASE) {
    throw new SafeSeedError('MONGODB_URI must target the CampusLoop development database named campusloop.');
  }

  let imageUrls;
  try {
    imageUrls = createDemoImageUrls(process.env.DEMO_IMAGE_BASE_URL);
  } catch {
    throw new SafeSeedError('DEMO_IMAGE_BASE_URL must be an absolute HTTP or HTTPS base URL without credentials, query, or fragment.');
  }

  return { password, uri, imageUrls };
};

const makeListingDocument = (entry, owner, now, imageUrls) => {
  const imageUrl = imageUrls[entry.key];
  return new Listing({
    owner: owner._id,
    title: entry.title,
    description: entry.description,
    category: entry.category,
    condition: entry.condition,
    type: entry.type,
    price: entry.price,
    campus: DEMO_CAMPUS,
    status: 'ACTIVE',
    ...(imageUrl ? { imageUrl } : {}),
    ...(entry.type === 'BORROW'
      ? { availableUntil: new Date(now + entry.availableUntilDays * DAY_IN_MILLISECONDS) }
      : {}),
  });
};

const seedDemoData = async ({ password, uri, imageUrls }) => {
  const connection = await connectDB(uri);
  if (connection.db?.databaseName !== TARGET_DATABASE) {
    throw new SafeSeedError('Connected database did not match the CampusLoop development database.');
  }

  const accountByEmail = new Map();
  const newUsers = [];

  for (const account of demoAccounts) {
    const existing = await User.findOne({ email: account.email })
      .select('name campus')
      .lean();

    if (existing) {
      counts.users.skipped += 1;
      if (existing.name === account.name && existing.campus === DEMO_CAMPUS) {
        accountByEmail.set(account.email, existing);
      } else {
        accountByEmail.set(account.email, null);
      }
      continue;
    }

    const user = new User({
      ...account,
      campus: DEMO_CAMPUS,
      passwordHash: await bcrypt.hash(password, SALT_ROUNDS),
    });
    await user.validate();
    accountByEmail.set(account.email, user);
    newUsers.push(user);
  }

  const ownerIds = [...accountByEmail.values()]
    .filter(Boolean)
    .map((owner) => owner._id);
  const existingListings = ownerIds.length
    ? await Listing.find({
        owner: { $in: ownerIds },
        title: { $in: demoListings.map(({ title }) => title) },
      }).select('owner title').lean()
    : [];
  const existingListingKeys = new Set(
    existingListings.map(({ owner, title }) => `${owner.toString()}:${title}`),
  );
  const newListingDocuments = [];
  const now = Date.now();

  for (const entry of demoListings) {
    const owner = accountByEmail.get(entry.ownerEmail);
    if (!owner) {
      counts.listings.skipped += 1;
      continue;
    }

    const identity = `${owner._id.toString()}:${entry.title}`;
    if (existingListingKeys.has(identity)) {
      counts.listings.skipped += 1;
      continue;
    }

    const listing = makeListingDocument(entry, owner, now, imageUrls);
    await listing.validate();
    newListingDocuments.push(listing);
    existingListingKeys.add(identity);
  }

  for (const user of newUsers) {
    await user.save();
    counts.users.created += 1;
  }

  for (const listing of newListingDocuments) {
    await listing.save();
    counts.listings.created += 1;
  }
};

const reportCounts = () => {
  console.log(`Users: ${counts.users.created} created, ${counts.users.skipped} skipped.`);
  console.log(`Listings: ${counts.listings.created} created, ${counts.listings.skipped} skipped.`);
};

const main = async () => {
  try {
    await seedDemoData(validateConfiguration());
    console.log('CampusLoop demo data seeding completed.');
  } catch (error) {
    console.error(
      error instanceof SafeSeedError
        ? error.message
        : `Demo seeding failed (${error?.name || 'UnknownError'}). Sensitive connection details were not logged.`,
    );
    process.exitCode = 1;
  } finally {
    try {
      await mongoose.disconnect();
    } catch {
      console.error('Could not close the MongoDB connection cleanly.');
      process.exitCode = 1;
    }
    reportCounts();
  }
};

await main();
