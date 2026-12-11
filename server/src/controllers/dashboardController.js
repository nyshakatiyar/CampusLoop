import mongoose from 'mongoose';
import Listing from '../models/Listing.js';
import Request from '../models/Request.js';
import User from '../models/User.js';

const RECENT_LIMIT_DEFAULT = 5;

const countFromFacet = (facet) => facet?.[0]?.count || 0;
const serializeRecentRequest = (request) => {
  const { _id, ...fields } = request;
  return { id: _id.toString(), ...fields };
};

const requestJoinStages = (userCollection, listingCollection) => [
  {
    $lookup: {
      from: listingCollection,
      localField: 'listing',
      foreignField: '_id',
      as: 'listingInfo',
    },
  },
  { $unwind: { path: '$listingInfo', preserveNullAndEmptyArrays: true } },
  {
    $lookup: {
      from: userCollection,
      localField: 'requester',
      foreignField: '_id',
      pipeline: [{ $project: { name: 1 } }],
      as: 'requesterInfo',
    },
  },
  { $unwind: { path: '$requesterInfo', preserveNullAndEmptyArrays: true } },
  {
    $lookup: {
      from: userCollection,
      localField: 'owner',
      foreignField: '_id',
      pipeline: [{ $project: { name: 1 } }],
      as: 'ownerInfo',
    },
  },
  { $unwind: { path: '$ownerInfo', preserveNullAndEmptyArrays: true } },
  {
    $project: {
      _id: 1,
      message: 1,
      requestedFrom: 1,
      requestedUntil: 1,
      status: 1,
      createdAt: 1,
      updatedAt: 1,
      listing: {
        id: '$listingInfo._id',
        title: '$listingInfo.title',
        category: '$listingInfo.category',
        type: '$listingInfo.type',
        price: '$listingInfo.price',
        campus: '$listingInfo.campus',
        status: '$listingInfo.status',
      },
      requester: {
        id: '$requesterInfo._id',
        name: '$requesterInfo.name',
      },
      owner: {
        id: '$ownerInfo._id',
        name: '$ownerInfo.name',
      },
    },
  },
];

export const getDashboard = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);
    const recentLimit = Math.min(
      Number(req.query.recentLimit) || RECENT_LIMIT_DEFAULT,
      20,
    );
    const [user, listingResults, requestResults] = await Promise.all([
      User.findById(userId).select('name email campus createdAt').lean(),
      Listing.aggregate([
        { $match: { owner: userId } },
        {
          $facet: {
            counts: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
            recentOwned: [
              { $sort: { createdAt: -1 } },
              { $limit: recentLimit },
              {
                $project: {
                  _id: 1,
                  title: 1,
                  category: 1,
                  condition: 1,
                  type: 1,
                  price: 1,
                  campus: 1,
                  imageUrl: 1,
                  status: 1,
                  createdAt: 1,
                  updatedAt: 1,
                },
              },
            ],
          },
        },
      ]),
      Request.aggregate([
        { $match: { $or: [{ owner: userId }, { requester: userId }] } },
        {
          $facet: {
            incomingPending: [
              { $match: { owner: userId, status: 'PENDING' } },
              { $count: 'count' },
            ],
            outgoingPending: [
              { $match: { requester: userId, status: 'PENDING' } },
              { $count: 'count' },
            ],
            accepted: [{ $match: { status: 'ACCEPTED' } }, { $count: 'count' }],
            completed: [{ $match: { status: 'COMPLETED' } }, { $count: 'count' }],
            recentIncoming: [
              { $match: { owner: userId } },
              { $sort: { createdAt: -1 } },
              { $limit: recentLimit },
              ...requestJoinStages(User.collection.name, Listing.collection.name),
            ],
            recentOutgoing: [
              { $match: { requester: userId } },
              { $sort: { createdAt: -1 } },
              { $limit: recentLimit },
              ...requestJoinStages(User.collection.name, Listing.collection.name),
            ],
          },
        },
      ]),
    ]);

    if (!user) {
      return res.status(401).json({ success: false, message: 'User account is unavailable.' });
    }

    const listingData = listingResults[0] || {};
    const requestData = requestResults[0] || {};
    const listingCounts = Object.fromEntries(
      (listingData.counts || []).map(({ _id, count }) => [_id, count]),
    );

    return res.status(200).json({
      success: true,
      profile: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        campus: user.campus,
        createdAt: user.createdAt,
      },
      counts: {
        totalOwnedListings: Object.values(listingCounts).reduce((sum, count) => sum + count, 0),
        activeListings: listingCounts.ACTIVE || 0,
        reservedListings: listingCounts.RESERVED || 0,
        unavailableListings: listingCounts.UNAVAILABLE || 0,
        incomingPendingRequests: countFromFacet(requestData.incomingPending),
        outgoingPendingRequests: countFromFacet(requestData.outgoingPending),
        acceptedRequests: countFromFacet(requestData.accepted),
        completedExchanges: countFromFacet(requestData.completed),
      },
      recentOwnedListings: (listingData.recentOwned || []).map((listing) => ({
        id: listing._id.toString(),
        title: listing.title,
        category: listing.category,
        condition: listing.condition,
        type: listing.type,
        price: listing.price,
        campus: listing.campus,
        ...(listing.imageUrl ? { imageUrl: listing.imageUrl } : {}),
        status: listing.status,
        createdAt: listing.createdAt,
        updatedAt: listing.updatedAt,
      })),
      recentIncomingRequests: (requestData.recentIncoming || []).map(serializeRecentRequest),
      recentOutgoingRequests: (requestData.recentOutgoing || []).map(serializeRecentRequest),
      recentLimit,
    });
  } catch (error) {
    return next(error);
  }
};
