import assert from 'node:assert/strict';
import { after, before, mock, test } from 'node:test';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import Listing from '../src/models/Listing.js';
import ExchangeRequest from '../src/models/Request.js';

const originalJwtSecret = process.env.JWT_SECRET;
const testJwtSecret = `campusloop-requests-${crypto.randomUUID()}`;
const ownerId = '64b000000000000000000001';
const requesterId = '64b000000000000000000002';
const otherId = '64b000000000000000000004';
const listingId = '64b000000000000000000003';
const requestId = '64b000000000000000000005';
const validBorrowDates = {
  requestedFrom: '2030-01-10T00:00:00.000Z',
  requestedUntil: '2030-01-15T00:00:00.000Z',
};

const tokenFor = (id) => jwt.sign({ id }, testJwtSecret, { expiresIn: '1h' });
const asUser = (builder, id) => builder.set('Authorization', `Bearer ${tokenFor(id)}`);
const mockTransaction = (t) => {
  const session = {};
  session.withTransaction = async (operation) => operation(session);
  session.endSession = async () => {};
  t.mock.method(mongoose, 'startSession', async () => session);
  return session;
};
const queryResult = (result) => ({
  session: async () => result,
});
const existsResult = (result) => ({
  session: async () => result,
});

before(() => {
  process.env.JWT_SECRET = testJwtSecret;
});

after(() => {
  if (originalJwtSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = originalJwtSecret;
});

test('authenticated student creates a request with server-derived participants', async (t) => {
  mockTransaction(t);
  const listing = { _id: listingId, owner: ownerId, type: 'SELL', status: 'ACTIVE' };
  t.mock.method(Listing, 'findOneAndUpdate', async () => listing);
  t.mock.method(ExchangeRequest, 'exists', () => existsResult(false));
  let inserted;
  t.mock.method(ExchangeRequest, 'create', async ([document]) => {
    inserted = document;
    return [{ ...document, _id: requestId, createdAt: new Date(), updatedAt: new Date() }];
  });

  const response = await asUser(
    request(app).post(`/api/listings/${listingId}/requests`).send({
      message: 'I would like to buy this.',
      requester: ownerId,
      owner: requesterId,
      status: 'ACCEPTED',
    }),
    requesterId,
  );
  assert.equal(response.status, 400);

  const validResponse = await asUser(
    request(app).post(`/api/listings/${listingId}/requests`)
      .send({ message: 'Interested in this item.' }),
    requesterId,
  );
  assert.equal(validResponse.status, 201);
  assert.equal(inserted.requester, requesterId);
  assert.equal(inserted.owner.toString(), ownerId);
  assert.equal(inserted.status, 'PENDING');
  assert.equal(inserted.activeRequestKey, `${listingId}:${requesterId}`);
});

test('request creation requires authentication and rejects invalid listing IDs', async () => {
  const unauthenticated = await request(app)
    .post(`/api/listings/${listingId}/requests`)
    .send({});
  const invalidId = await asUser(
    request(app).post('/api/listings/not-an-id/requests').send({}),
    requesterId,
  );

  assert.equal(unauthenticated.status, 401);
  assert.equal(invalidId.status, 400);
});

test('self-requests and duplicate active requests are rejected', async (t) => {
  mockTransaction(t);
  const listing = { _id: listingId, owner: requesterId, type: 'SELL', status: 'ACTIVE' };
  t.mock.method(Listing, 'findOneAndUpdate', async () => listing);
  t.mock.method(ExchangeRequest, 'exists', () => existsResult(true));

  const response = await asUser(
    request(app).post(`/api/listings/${listingId}/requests`).send({}),
    requesterId,
  );
  assert.equal(response.status, 403);

  listing.owner = ownerId;
  const duplicate = await asUser(
    request(app).post(`/api/listings/${listingId}/requests`).send({}),
    requesterId,
  );
  assert.equal(duplicate.status, 409);
});

test('missing or unavailable listings cannot receive requests', async (t) => {
  mockTransaction(t);
  t.mock.method(Listing, 'findOneAndUpdate', async () => null);
  let listingExists = true;
  t.mock.method(Listing, 'exists', () => existsResult(listingExists));

  const unavailable = await asUser(
    request(app).post(`/api/listings/${listingId}/requests`).send({}),
    requesterId,
  );
  assert.equal(unavailable.status, 409);

  listingExists = null;
  const missing = await asUser(
    request(app).post(`/api/listings/${listingId}/requests`).send({}),
    requesterId,
  );
  assert.equal(missing.status, 404);
});

test('BORROW requests enforce required ordered dates and listing availability', async (t) => {
  mockTransaction(t);
  const listing = {
    _id: listingId,
    owner: ownerId,
    type: 'BORROW',
    status: 'ACTIVE',
    availableUntil: new Date('2030-01-20T00:00:00.000Z'),
  };
  t.mock.method(Listing, 'findOneAndUpdate', async () => listing);
  t.mock.method(ExchangeRequest, 'exists', () => existsResult(false));
  t.mock.method(ExchangeRequest, 'create', async ([document]) => [{ ...document, _id: requestId }]);

  const missingDates = await asUser(
    request(app).post(`/api/listings/${listingId}/requests`).send({}),
    requesterId,
  );
  assert.equal(missingDates.status, 400);

  const datesAfterAvailability = await asUser(
    request(app).post(`/api/listings/${listingId}/requests`)
      .send({ requestedFrom: validBorrowDates.requestedFrom, requestedUntil: '2030-01-21T00:00:00.000Z' }),
    requesterId,
  );
  assert.equal(datesAfterAvailability.status, 400);

  const valid = await asUser(
    request(app).post(`/api/listings/${listingId}/requests`).send(validBorrowDates),
    requesterId,
  );
  assert.equal(valid.status, 201);
});

test('non-BORROW requests reject borrowing dates', async (t) => {
  mockTransaction(t);
  t.mock.method(Listing, 'findOneAndUpdate', async () => ({
    _id: listingId,
    owner: ownerId,
    type: 'SELL',
    status: 'ACTIVE',
  }));

  const response = await asUser(
    request(app).post(`/api/listings/${listingId}/requests`).send(validBorrowDates),
    requesterId,
  );
  assert.equal(response.status, 400);
});

test('only the owner can accept or reject a pending request', async (t) => {
  const session = mockTransaction(t);
  const pending = {
    _id: requestId,
    listing: listingId,
    requester: requesterId,
    owner: ownerId,
    status: 'PENDING',
  };
  t.mock.method(ExchangeRequest, 'findById', () => queryResult(pending));
  let updateOptions;
  t.mock.method(Listing, 'findOneAndUpdate', async (filter, update, options) => {
    updateOptions = options;
    return { _id: listingId, status: 'RESERVED' };
  });
  t.mock.method(ExchangeRequest, 'findOneAndUpdate', async () => ({ ...pending, status: 'ACCEPTED' }));
  t.mock.method(ExchangeRequest, 'updateMany', async () => ({ modifiedCount: 0 }));

  const unauthorized = await asUser(
    request(app).patch(`/api/requests/${requestId}/accept`),
    requesterId,
  );
  assert.equal(unauthorized.status, 403);

  const accepted = await asUser(
    request(app).patch(`/api/requests/${requestId}/accept`),
    ownerId,
  );
  assert.equal(accepted.status, 200);
  assert.equal(updateOptions.returnDocument, 'after');
  assert.equal(updateOptions.session, session);

  const rejected = await asUser(
    request(app).patch(`/api/requests/${requestId}/reject`),
    ownerId,
  );
  assert.equal(rejected.status, 200);
});

test('acceptance conflicts when listing is no longer active and rejects competing requests', async (t) => {
  mockTransaction(t);
  const pending = {
    _id: requestId,
    listing: listingId,
    requester: requesterId,
    owner: ownerId,
    status: 'PENDING',
  };
  let reservationAvailable = false;
  let competingUpdate;
  t.mock.method(ExchangeRequest, 'findById', () => queryResult(pending));
  t.mock.method(Listing, 'findOneAndUpdate', async () =>
    reservationAvailable ? { _id: listingId, type: 'SELL' } : null);
  const conflict = await asUser(request(app).patch(`/api/requests/${requestId}/accept`), ownerId);
  assert.equal(conflict.status, 409);

  reservationAvailable = true;
  t.mock.method(ExchangeRequest, 'findOneAndUpdate', async () => ({ ...pending, status: 'ACCEPTED' }));
  t.mock.method(ExchangeRequest, 'updateMany', async (filter, update) => {
    competingUpdate = { filter, update };
    return { modifiedCount: 1 };
  });
  const accepted = await asUser(request(app).patch(`/api/requests/${requestId}/accept`), ownerId);
  assert.equal(accepted.status, 200);
  assert.equal(competingUpdate.filter.status, 'PENDING');
  assert.equal(competingUpdate.update.$set.status, 'REJECTED');
});

test('concurrent accept attempts cannot reserve one listing twice', async (t) => {
  mockTransaction(t);
  const pendingRequests = [requestId, otherId].map((id) => ({
    _id: id,
    listing: listingId,
    requester: requesterId,
    owner: ownerId,
    status: 'PENDING',
  }));
  let reservationAttempts = 0;
  t.mock.method(ExchangeRequest, 'findById', (id) =>
    queryResult(pendingRequests.find((item) => item._id === id)));
  t.mock.method(Listing, 'findOneAndUpdate', async () => {
    reservationAttempts += 1;
    return reservationAttempts === 1 ? { _id: listingId, status: 'RESERVED' } : null;
  });
  t.mock.method(ExchangeRequest, 'findOneAndUpdate', async (filter) => ({
    ...pendingRequests.find((item) => item._id === filter._id),
    status: 'ACCEPTED',
  }));
  t.mock.method(ExchangeRequest, 'updateMany', async () => ({ modifiedCount: 1 }));

  const [first, second] = await Promise.all([
    asUser(request(app).patch(`/api/requests/${requestId}/accept`), ownerId),
    asUser(request(app).patch(`/api/requests/${otherId}/accept`), ownerId),
  ]);
  assert.deepEqual([first.status, second.status].sort(), [200, 409]);
  assert.equal(reservationAttempts, 2);
});

test('requester can cancel a pending request and owner cannot', async (t) => {
  mockTransaction(t);
  const pending = { _id: requestId, listing: listingId, requester: requesterId, owner: ownerId, status: 'PENDING' };
  t.mock.method(ExchangeRequest, 'findById', () => queryResult(pending));
  t.mock.method(ExchangeRequest, 'findOneAndUpdate', async () => ({ ...pending, status: 'CANCELLED' }));

  const ownerAttempt = await asUser(request(app).patch(`/api/requests/${requestId}/cancel`), ownerId);
  assert.equal(ownerAttempt.status, 403);
  const requesterAttempt = await asUser(request(app).patch(`/api/requests/${requestId}/cancel`), requesterId);
  assert.equal(requesterAttempt.status, 200);
});

test('cancelling an accepted request releases the listing reservation', async (t) => {
  mockTransaction(t);
  const accepted = { _id: requestId, listing: listingId, requester: requesterId, owner: ownerId, status: 'ACCEPTED' };
  let listingUpdate;
  t.mock.method(ExchangeRequest, 'findById', () => queryResult(accepted));
  t.mock.method(Listing, 'findOneAndUpdate', async (filter, update) => {
    listingUpdate = { filter, update };
    return { _id: listingId, status: 'ACTIVE' };
  });
  t.mock.method(ExchangeRequest, 'findOneAndUpdate', async () => ({ ...accepted, status: 'CANCELLED' }));

  const response = await asUser(request(app).patch(`/api/requests/${requestId}/cancel`), requesterId);
  assert.equal(response.status, 200);
  assert.equal(listingUpdate.filter.status, 'RESERVED');
  assert.equal(listingUpdate.update.$set.status, 'ACTIVE');
});

test('owner completes an accepted exchange and applies listing type completion status', async (t) => {
  mockTransaction(t);
  const accepted = { _id: requestId, listing: listingId, requester: requesterId, owner: ownerId, status: 'ACCEPTED' };
  const listing = { _id: listingId, owner: ownerId, type: 'SELL', status: 'ACTIVE', async save() {} };
  let saveOptions;
  listing.save = async (options) => { saveOptions = options; };
  t.mock.method(ExchangeRequest, 'findById', () => queryResult(accepted));
  t.mock.method(Listing, 'findOneAndUpdate', async () => listing);
  t.mock.method(ExchangeRequest, 'findOneAndUpdate', async () => ({ ...accepted, status: 'COMPLETED' }));

  const response = await asUser(
    request(app).patch(`/api/requests/${requestId}/complete`),
    ownerId,
  );
  assert.equal(response.status, 200);
  assert.equal(listing.status, 'UNAVAILABLE');
  assert.ok(saveOptions);
});

test('completed BORROW listings return to ACTIVE and invalid transitions conflict', async (t) => {
  mockTransaction(t);
  const completed = {
    _id: requestId,
    listing: listingId,
    requester: requesterId,
    owner: ownerId,
    status: 'ACCEPTED',
  };
  const listing = { _id: listingId, owner: ownerId, type: 'BORROW', status: 'RESERVED' };
  t.mock.method(ExchangeRequest, 'findById', () => queryResult(completed));
  t.mock.method(Listing, 'findOneAndUpdate', async (filter, update) => {
    assert.equal(filter.status, 'RESERVED');
    assert.equal(update.$set.status, 'ACTIVE');
    listing.status = update.$set.status;
    return listing;
  });
  t.mock.method(ExchangeRequest, 'findOneAndUpdate', async () => ({
    ...completed,
    status: 'COMPLETED',
  }));

  const response = await asUser(
    request(app).patch(`/api/requests/${requestId}/complete`),
    ownerId,
  );
  assert.equal(response.status, 200);
  assert.equal(listing.status, 'ACTIVE');

  completed.status = 'COMPLETED';
  const invalid = await asUser(
    request(app).patch(`/api/requests/${requestId}/complete`),
    ownerId,
  );
  assert.equal(invalid.status, 409);
});

test('transaction unavailability fails without performing non-atomic writes', async (t) => {
  const session = { endSession: async () => {} };
  t.mock.method(mongoose, 'startSession', async () => ({
    ...session,
    withTransaction: async () => {
      throw new Error('transaction unavailable');
    },
  }));
  const listingWrite = t.mock.method(Listing, 'findOneAndUpdate', async () => {
    assert.fail('database write should not run when transaction fails before callback');
  });

  const response = await asUser(
    request(app).post(`/api/listings/${listingId}/requests`).send({}),
    requesterId,
  );
  assert.equal(response.status, 500);
  assert.equal(listingWrite.mock.callCount(), 0);
});

test('my requests endpoint requires auth and returns safe incoming/outgoing data', async (t) => {
  const makeQuery = (result) => ({
    skip() { return this; },
    limit() { return this; },
    populate() { return this; },
    sort() { return this; },
    lean: async () => result,
  });
  const row = {
    _id: requestId,
    listing: { _id: listingId, title: 'Calculator', campus: 'North', imageUrl: 'ignored-private' },
    requester: { _id: requesterId, name: 'Requester', email: 'private@example.edu' },
    owner: { _id: ownerId, name: 'Owner', email: 'private@example.edu' },
    message: 'Interested',
    status: 'PENDING',
    createdAt: new Date('2026-01-01T00:00:00Z'),
  };
  t.mock.method(ExchangeRequest, 'find', () => makeQuery([row]));
  t.mock.method(ExchangeRequest, 'countDocuments', async () => 1);

  const unauthenticated = await request(app).get('/api/requests/mine');
  assert.equal(unauthenticated.status, 401);
  const response = await asUser(request(app).get('/api/requests/mine?limit=1'), ownerId);
  assert.equal(response.status, 200);
  assert.equal(response.body.incoming[0].requester.email, undefined);
  assert.equal(response.body.outgoing[0].owner.email, undefined);
  assert.equal(response.body.incoming[0].listing.imageUrl, undefined);
  assert.equal(response.body.incoming[0].id, requestId);
  assert.equal(response.body.incoming[0]._id, undefined);
  assert.equal(response.body.incoming[0].listing.id, listingId);
  assert.equal(response.body.incoming[0].requester.id, requesterId);
  assert.equal(response.body.pagination.limit, 1);
});

test('duplicate active index errors return conflict and invalid states do not transition', async (t) => {
  mockTransaction(t);
  const pending = { _id: requestId, listing: listingId, requester: requesterId, owner: ownerId, status: 'PENDING' };
  t.mock.method(Listing, 'findOneAndUpdate', async () => ({ _id: listingId, owner: ownerId, type: 'SELL' }));
  t.mock.method(ExchangeRequest, 'exists', () => existsResult(false));
  t.mock.method(ExchangeRequest, 'create', async () => {
    const error = new Error('duplicate');
    error.code = 11000;
    error.keyPattern = { activeRequestKey: 1 };
    throw error;
  });
  const duplicate = await asUser(
    request(app).post(`/api/listings/${listingId}/requests`).send({}),
    requesterId,
  );
  assert.equal(duplicate.status, 409);

  t.mock.method(ExchangeRequest, 'findById', () => queryResult({ ...pending, status: 'REJECTED' }));
  const transition = await asUser(
    request(app).patch(`/api/requests/${requestId}/accept`),
    ownerId,
  );
  assert.equal(transition.status, 409);
});
