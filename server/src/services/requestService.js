import mongoose from 'mongoose';
import Listing from '../models/Listing.js';
import Request from '../models/Request.js';

export class RequestServiceError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const fail = (status, message) => {
  throw new RequestServiceError(status, message);
};

const sameId = (left, right) => left?.toString() === right?.toString();

export const runInTransaction = async (operation) => {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await operation(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
};

export const createExchangeRequest = async ({
  listingId,
  requesterId,
  message = '',
  requestedFrom,
  requestedUntil,
}) =>
  runInTransaction(async (session) => {
    const listing = await Listing.findOneAndUpdate(
      { _id: listingId, status: 'ACTIVE' },
      { $inc: { requestSequence: 1 } },
      { returnDocument: 'after', session },
    );
    if (!listing) {
      const exists = await Listing.exists({ _id: listingId }).session(session);
      if (!exists) fail(404, 'Listing not found.');
      fail(409, 'Listing is not available for requests.');
    }

    if (sameId(listing.owner, requesterId)) {
      fail(403, 'You cannot request your own listing.');
    }

    if (listing.type === 'BORROW') {
      if (!requestedFrom || !requestedUntil) {
        fail(400, 'Borrow requests require requestedFrom and requestedUntil.');
      }
      const from = new Date(requestedFrom);
      const until = new Date(requestedUntil);
      if (
        !Number.isFinite(from.getTime()) ||
        !Number.isFinite(until.getTime()) ||
        from <= new Date() ||
        until <= from ||
        (listing.availableUntil && until > listing.availableUntil)
      ) {
        fail(400, 'Borrowing dates are invalid for this listing.');
      }
    } else if (requestedFrom !== undefined || requestedUntil !== undefined) {
      fail(400, 'Borrowing dates are only valid for BORROW listings.');
    }

    const activeRequestKey = `${listingId}:${requesterId}`;
    if (await Request.exists({ activeRequestKey }).session(session)) {
      fail(409, 'An active request already exists for this listing.');
    }

    const [request] = await Request.create(
      [{
        listing: listing._id,
        requester: requesterId,
        owner: listing.owner,
        message,
        ...(requestedFrom ? { requestedFrom: new Date(requestedFrom) } : {}),
        ...(requestedUntil ? { requestedUntil: new Date(requestedUntil) } : {}),
        status: 'PENDING',
        activeRequestKey,
      }],
      { session },
    );

    return request;
  });

const loadOwnedPendingRequest = async ({ requestId, ownerId, session }) => {
  const request = await Request.findById(requestId).session(session);
  if (!request) fail(404, 'Request not found.');
  if (!sameId(request.owner, ownerId)) fail(403, 'You cannot manage this request.');
  if (request.status !== 'PENDING') fail(409, 'Only pending requests can be managed.');
  return request;
};

export const acceptExchangeRequest = ({ requestId, ownerId }) =>
  runInTransaction(async (session) => {
    const request = await loadOwnedPendingRequest({ requestId, ownerId, session });
    const listing = await Listing.findOneAndUpdate(
      { _id: request.listing, owner: ownerId, status: 'ACTIVE' },
      { $set: { status: 'RESERVED' } },
      { returnDocument: 'after', session },
    );
    if (!listing) fail(409, 'Listing is no longer available for reservation.');

    const accepted = await Request.findOneAndUpdate(
      { _id: request._id, owner: ownerId, status: 'PENDING' },
      { $set: { status: 'ACCEPTED' } },
      { returnDocument: 'after', session },
    );
    if (!accepted) fail(409, 'Request is no longer pending.');

    await Request.updateMany(
      { listing: request.listing, _id: { $ne: request._id }, status: 'PENDING' },
      { $set: { status: 'REJECTED' }, $unset: { activeRequestKey: 1 } },
      { session },
    );
    return accepted;
  });

export const rejectExchangeRequest = ({ requestId, ownerId }) =>
  runInTransaction(async (session) => {
    const request = await loadOwnedPendingRequest({ requestId, ownerId, session });
    const rejected = await Request.findOneAndUpdate(
      { _id: request._id, owner: ownerId, status: 'PENDING' },
      { $set: { status: 'REJECTED' }, $unset: { activeRequestKey: 1 } },
      { returnDocument: 'after', session },
    );
    if (!rejected) fail(409, 'Request is no longer pending.');
    return rejected;
  });

export const cancelExchangeRequest = ({ requestId, userId }) =>
  runInTransaction(async (session) => {
    const request = await Request.findById(requestId).session(session);
    if (!request) fail(404, 'Request not found.');
    const requester = sameId(request.requester, userId);
    const owner = sameId(request.owner, userId);
    if (!requester && !owner) fail(403, 'You cannot cancel this request.');
    if (request.status === 'PENDING' && !requester) {
      fail(403, 'Only the requester can cancel a pending request.');
    }
    if (request.status !== 'PENDING' && request.status !== 'ACCEPTED') {
      fail(409, 'This request cannot be cancelled.');
    }

    if (request.status === 'ACCEPTED') {
      if (!requester && !owner) fail(403, 'You cannot cancel this request.');
      const listing = await Listing.findOneAndUpdate(
        { _id: request.listing, status: 'RESERVED' },
        { $set: { status: 'ACTIVE' } },
        { returnDocument: 'after', session },
      );
      if (!listing) fail(409, 'The listing reservation is no longer active.');
    }

    const cancelled = await Request.findOneAndUpdate(
      { _id: request._id, status: request.status, $or: [{ requester: userId }, { owner: userId }] },
      { $set: { status: 'CANCELLED' }, $unset: { activeRequestKey: 1 } },
      { returnDocument: 'after', session },
    );
    if (!cancelled) fail(409, 'Request state changed; try again.');
    return cancelled;
  });

export const completeExchangeRequest = ({ requestId, ownerId }) =>
  runInTransaction(async (session) => {
    const request = await Request.findById(requestId).session(session);
    if (!request) fail(404, 'Request not found.');
    if (!sameId(request.owner, ownerId)) fail(403, 'You cannot complete this request.');
    if (request.status !== 'ACCEPTED') fail(409, 'Only accepted requests can be completed.');

    const listing = await Listing.findOneAndUpdate(
      { _id: request.listing, owner: ownerId, status: 'RESERVED' },
      { $set: { status: 'ACTIVE' } },
      { returnDocument: 'after', session },
    );
    if (!listing) fail(409, 'The listing reservation is no longer active.');
    if (listing.type !== 'BORROW') {
      listing.status = 'UNAVAILABLE';
      await listing.save({ session });
    }

    const completed = await Request.findOneAndUpdate(
      { _id: request._id, owner: ownerId, status: 'ACCEPTED' },
      { $set: { status: 'COMPLETED' }, $unset: { activeRequestKey: 1 } },
      { returnDocument: 'after', session },
    );
    if (!completed) fail(409, 'Request state changed; try again.');
    return completed;
  });

export const isDuplicateActiveRequestError = (error) =>
  error?.code === 11000 && error?.keyPattern?.activeRequestKey;
