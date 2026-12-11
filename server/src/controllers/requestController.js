import Request from '../models/Request.js';
import {
  acceptExchangeRequest,
  cancelExchangeRequest,
  completeExchangeRequest,
  createExchangeRequest,
  isDuplicateActiveRequestError,
  rejectExchangeRequest,
  RequestServiceError,
} from '../services/requestService.js';

const PAGE_SIZE_DEFAULT = 12;

const serializeRequest = (request) => ({
  id: request._id.toString(),
  listing: request.listing && typeof request.listing === 'object' &&
    typeof request.listing.title === 'string'
    ? {
        id: (request.listing.id || request.listing._id)?.toString(),
        title: request.listing.title,
        category: request.listing.category,
        type: request.listing.type,
        condition: request.listing.condition,
        price: request.listing.price,
        campus: request.listing.campus,
        status: request.listing.status,
      }
    : request.listing?.toString(),
  requester: request.requester && typeof request.requester === 'object' &&
    typeof request.requester.name === 'string'
    ? {
        id: (request.requester.id || request.requester._id)?.toString(),
        name: request.requester.name,
      }
    : request.requester?.toString(),
  owner: request.owner && typeof request.owner === 'object' &&
    typeof request.owner.name === 'string'
    ? {
        id: (request.owner.id || request.owner._id)?.toString(),
        name: request.owner.name,
      }
    : request.owner?.toString(),
  message: request.message,
  ...(request.requestedFrom ? { requestedFrom: request.requestedFrom } : {}),
  ...(request.requestedUntil ? { requestedUntil: request.requestedUntil } : {}),
  status: request.status,
  createdAt: request.createdAt,
  updatedAt: request.updatedAt,
});

const sendServiceError = (error, res, next) => {
  if (error instanceof RequestServiceError) {
    return res.status(error.status).json({ success: false, message: error.message });
  }
  if (isDuplicateActiveRequestError(error)) {
    return res.status(409).json({
      success: false,
      message: 'An active request already exists for this listing.',
    });
  }
  return next(error);
};

export const createRequest = async (req, res, next) => {
  try {
    const exchangeRequest = await createExchangeRequest({
      listingId: req.params.id,
      requesterId: req.user.id,
      message: req.body.message,
      requestedFrom: req.body.requestedFrom,
      requestedUntil: req.body.requestedUntil,
    });
    return res.status(201).json({
      success: true,
      message: 'Request created successfully.',
      request: serializeRequest(exchangeRequest),
    });
  } catch (error) {
    return sendServiceError(error, res, next);
  }
};

const populateRequestDetails = (query) =>
  query
    .populate('listing', 'title category type condition price campus status')
    .populate('requester', 'name')
    .populate('owner', 'name')
    .sort({ createdAt: -1 })
    .lean();

export const getMyRequests = async (req, res, next) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Math.min(Number(req.query.limit) || PAGE_SIZE_DEFAULT, 50);
    const statusFilter = req.query.status ? { status: req.query.status } : {};
    const incomingFilter = { owner: req.user.id, ...statusFilter };
    const outgoingFilter = { requester: req.user.id, ...statusFilter };
    const [incoming, incomingTotal, outgoing, outgoingTotal] = await Promise.all([
      populateRequestDetails(Request.find(incomingFilter).skip((page - 1) * limit).limit(limit)),
      Request.countDocuments(incomingFilter),
      populateRequestDetails(Request.find(outgoingFilter).skip((page - 1) * limit).limit(limit)),
      Request.countDocuments(outgoingFilter),
    ]);

    return res.status(200).json({
      success: true,
      incoming: incoming.map(serializeRequest),
      outgoing: outgoing.map(serializeRequest),
      pagination: {
        page,
        limit,
        incoming: { total: incomingTotal, totalPages: Math.ceil(incomingTotal / limit) },
        outgoing: { total: outgoingTotal, totalPages: Math.ceil(outgoingTotal / limit) },
      },
    });
  } catch (error) {
    return next(error);
  }
};

const transition = (operation) => async (req, res, next) => {
  try {
    const exchangeRequest = await operation(req.params.id, req.user.id);
    return res.status(200).json({
      success: true,
      message: 'Request status updated successfully.',
      request: serializeRequest(exchangeRequest),
    });
  } catch (error) {
    return sendServiceError(error, res, next);
  }
};

export const acceptRequest = transition((requestId, ownerId) =>
  acceptExchangeRequest({ requestId, ownerId }));

export const rejectRequest = transition((requestId, ownerId) =>
  rejectExchangeRequest({ requestId, ownerId }));

export const cancelRequest = transition((requestId, userId) =>
  cancelExchangeRequest({ requestId, userId }));

export const completeRequest = transition((requestId, ownerId) =>
  completeExchangeRequest({ requestId, ownerId }));
