import Listing from '../models/Listing.js';
import User from '../models/User.js';

const UPDATE_FIELDS = [
  'title',
  'description',
  'category',
  'condition',
  'type',
  'price',
  'imageUrl',
  'availableUntil',
  'status',
];
const PAGE_SIZE_DEFAULT = 12;

const serializeListing = (listing) => {
  const owner = listing.owner && typeof listing.owner === 'object' &&
    typeof listing.owner.name === 'string'
    ? { name: listing.owner.name }
    : undefined;

  return {
    id: listing._id.toString(),
    title: listing.title,
    description: listing.description,
    category: listing.category,
    condition: listing.condition,
    type: listing.type,
    price: listing.price,
    campus: listing.campus,
    ...(listing.imageUrl ? { imageUrl: listing.imageUrl } : {}),
    ...(listing.availableUntil ? { availableUntil: listing.availableUntil } : {}),
    status: listing.status,
    ...(owner ? { owner } : {}),
    createdAt: listing.createdAt,
    updatedAt: listing.updatedAt,
  };
};

const isDuplicateKeyError = (error) => error?.code === 11000;
const isValidationError = (error) => error?.name === 'ValidationError' || error?.name === 'CastError';
const isReserved = (listing) => listing.status === 'RESERVED';
const sameId = (left, right) => left?.toString() === right?.toString();

const sanitizeSearch = (search) => {
  if (!search) return '';
  return search
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .slice(0, 8)
    .map((term) => term.slice(0, 32))
    .join(' ');
};

export const createListing = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('campus');
    if (!user) {
      return res.status(401).json({ success: false, message: 'User account is unavailable.' });
    }

    const listing = new Listing({
      ...req.body,
      owner: req.user.id,
      campus: user.campus,
      status: 'ACTIVE',
    });
    await listing.save();

    return res.status(201).json({
      success: true,
      message: 'Listing created successfully.',
      listing: serializeListing(listing),
    });
  } catch (error) {
    if (isValidationError(error)) {
      return res.status(400).json({ success: false, message: 'The listing details are invalid.' });
    }
    if (isDuplicateKeyError(error)) {
      return res.status(409).json({ success: false, message: 'A conflicting listing already exists.' });
    }
    return next(error);
  }
};

export const browseListings = async (req, res, next) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Math.min(Number(req.query.limit) || PAGE_SIZE_DEFAULT, 50);
    const filter = { status: 'ACTIVE' };
    for (const field of ['category', 'type', 'condition', 'campus']) {
      if (req.query[field] !== undefined) filter[field] = req.query[field];
    }

    if (req.query.minPrice !== undefined || req.query.maxPrice !== undefined) {
      filter.price = {};
      if (req.query.minPrice !== undefined) filter.price.$gte = Number(req.query.minPrice);
      if (req.query.maxPrice !== undefined) filter.price.$lte = Number(req.query.maxPrice);
    }

    const search = sanitizeSearch(req.query.search);
    if (search) filter.$text = { $search: search };

    const sortOptions = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      price_asc: { price: 1, createdAt: -1 },
      price_desc: { price: -1, createdAt: -1 },
    };
    const sort = sortOptions[req.query.sort] || sortOptions.newest;
    const [listings, total] = await Promise.all([
      Listing.find(filter)
        .select('-__v')
        .populate('owner', 'name')
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Listing.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      listings: listings.map(serializeListing),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getListing = async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.id)
      .select('-__v')
      .populate('owner', 'name')
      .lean();

    if (!listing) {
      return res.status(404).json({ success: false, message: 'Listing not found.' });
    }

    return res.status(200).json({ success: true, listing: serializeListing(listing) });
  } catch (error) {
    return next(error);
  }
};

const findOwnedListing = async (id, ownerId) => {
  const listing = await Listing.findById(id);
  if (!listing) return { response: { status: 404, message: 'Listing not found.' } };
  if (!sameId(listing.owner, ownerId)) {
    return { response: { status: 403, message: 'You cannot modify this listing.' } };
  }
  if (isReserved(listing)) {
    return { response: { status: 409, message: 'Reserved listings cannot be modified.' } };
  }
  return { listing };
};

export const updateListing = async (req, res, next) => {
  try {
    const result = await findOwnedListing(req.params.id, req.user.id);
    if (result.response) {
      return res.status(result.response.status).json({
        success: false,
        message: result.response.message,
      });
    }

    const { listing } = result;
    for (const field of UPDATE_FIELDS) {
      if (Object.hasOwn(req.body, field)) listing[field] = req.body[field];
    }
    await listing.validate();
    await listing.save();

    return res.status(200).json({
      success: true,
      message: 'Listing updated successfully.',
      listing: serializeListing(listing),
    });
  } catch (error) {
    if (isValidationError(error)) {
      return res.status(400).json({ success: false, message: 'The listing details are invalid.' });
    }
    if (isDuplicateKeyError(error)) {
      return res.status(409).json({ success: false, message: 'A conflicting listing already exists.' });
    }
    return next(error);
  }
};

export const deleteListing = async (req, res, next) => {
  try {
    const result = await findOwnedListing(req.params.id, req.user.id);
    if (result.response) {
      return res.status(result.response.status).json({
        success: false,
        message: result.response.message,
      });
    }

    await result.listing.deleteOne();
    return res.status(200).json({
      success: true,
      message: 'Listing deleted successfully.',
    });
  } catch (error) {
    return next(error);
  }
};

