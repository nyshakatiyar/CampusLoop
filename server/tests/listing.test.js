import assert from 'node:assert/strict';
import { after, before, mock, test } from 'node:test';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import Listing from '../src/models/Listing.js';
import ExchangeRequest from '../src/models/Request.js';
import User from '../src/models/User.js';

const originalJwtSecret = process.env.JWT_SECRET;
const testJwtSecret = `campusloop-listing-test-${crypto.randomUUID()}`;
const ownerId = '64b000000000000000000001';
const otherUserId = '64b000000000000000000002';
const listingId = '64b000000000000000000003';
const validListing = {
  title: 'Graphing calculator',
  description: 'Scientific calculator in good working condition.',
  category: 'CALCULATORS',
  condition: 'GOOD',
  type: 'SELL',
  price: 250,
};

const tokenFor = (id = ownerId) => jwt.sign({ id }, testJwtSecret, { expiresIn: '1h' });
const asOwner = (requestBuilder) => requestBuilder.set('Authorization', `Bearer ${tokenFor()}`);
const mockTransaction = (t) => {
  const session = {};
  session.withTransaction = async (operation) => operation(session);
  session.endSession = async () => {};
  t.mock.method(mongoose, 'startSession', async () => session);
  return session;
};
const sessionQuery = (result) => ({
  session: async () => result,
});
const existsQuery = (result) => ({
  session: async () => result,
});

before(() => {
  process.env.JWT_SECRET = testJwtSecret;
});

after(() => {
  if (originalJwtSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = originalJwtSecret;
});

test('authenticated student can create a listing with server-derived owner and campus', async (t) => {
  t.mock.method(User, 'findById', () => ({
    select: async () => ({ campus: 'North Campus' }),
  }));
  let savedListing;
  t.mock.method(Listing.prototype, 'save', async function save() {
    savedListing = this;
    this.createdAt = new Date('2026-01-01T00:00:00.000Z');
    this.updatedAt = this.createdAt;
    return this;
  });

  const response = await asOwner(
    request(app).post('/api/listings').send({ ...validListing, owner: otherUserId, campus: 'Fake' }),
  );

  assert.equal(response.status, 400);
  assert.equal(savedListing, undefined);
  const validResponse = await asOwner(request(app).post('/api/listings').send(validListing));
  assert.equal(validResponse.status, 201);
  assert.equal(savedListing.owner.toString(), ownerId);
  assert.equal(savedListing.campus, 'North Campus');
  assert.equal(savedListing.status, 'ACTIVE');
  assert.deepEqual(validResponse.body.listing.owner, { id: ownerId });
  assert.equal(validResponse.body.listing.campus, 'North Campus');
});

test('listing creation requires authentication', async () => {
  const response = await request(app).post('/api/listings').send(validListing);

  assert.equal(response.status, 401);
});

test('listing validation rejects invalid fields and invalid type/price combinations', async () => {
  const invalidSell = await request(app)
    .post('/api/listings')
    .set('Authorization', `Bearer ${tokenFor()}`)
    .send({ ...validListing, price: 0 });
  const manipulatedStatus = await request(app)
    .post('/api/listings')
    .set('Authorization', `Bearer ${tokenFor()}`)
    .send({ ...validListing, status: 'RESERVED' });
  const invalidUrl = await request(app)
    .post('/api/listings')
    .set('Authorization', `Bearer ${tokenFor()}`)
    .send({ ...validListing, imageUrl: 'javascript:alert(1)' });

  assert.equal(invalidSell.status, 400);
  assert.equal(manipulatedStatus.status, 400);
  assert.equal(invalidUrl.status, 400);
});

test('BORROW and DONATE listings require a zero price', async () => {
  const response = await request(app)
    .post('/api/listings')
    .set('Authorization', `Bearer ${tokenFor()}`)
    .send({ ...validListing, type: 'DONATE', price: 1 });

  assert.equal(response.status, 400);
});

test('model validation rejects non-finite prices without database access', async () => {
  const listing = new Listing({
    owner: ownerId,
    title: 'Graphing calculator',
    description: 'Scientific calculator in good working condition.',
    category: 'CALCULATORS',
    condition: 'GOOD',
    type: 'SELL',
    price: Infinity,
    campus: 'North Campus',
  });

  await assert.rejects(listing.validate(), { name: 'ValidationError' });
});

test('owner can update a listing and complete-document validation rejects mismatched price', async (t) => {
  const session = mockTransaction(t);
  const listing = {
    _id: listingId,
    owner: ownerId,
    ...validListing,
    campus: 'North Campus',
    status: 'ACTIVE',
    async validate() {
      if (this.type !== 'SELL' && this.price !== 0) {
        const error = new Error('schema details');
        error.name = 'ValidationError';
        throw error;
      }
    },
    async save() { return this; },
  };
  let updateOptions;
  t.mock.method(Listing, 'findOneAndUpdate', async (filter, update, options) => {
    updateOptions = options;
    return listing;
  });
  t.mock.method(ExchangeRequest, 'exists', () => existsQuery(false));

  const response = await asOwner(
    request(app).patch(`/api/listings/${listingId}`).send({ title: 'Updated calculator' }),
  );
  assert.equal(response.status, 200);
  assert.equal(updateOptions.returnDocument, 'after');
  assert.equal(updateOptions.session, session);
  assert.equal(response.body.listing.title, 'Updated calculator');

  const invalidResponse = await asOwner(
    request(app).patch(`/api/listings/${listingId}`).send({ type: 'DONATE' }),
  );
  assert.equal(invalidResponse.status, 400);
});

test('only listing owner can update or delete', async (t) => {
  mockTransaction(t);
  const listing = {
    _id: listingId,
    owner: ownerId,
    status: 'ACTIVE',
    async validate() {},
    async save() {},
    async deleteOne() {},
  };
  t.mock.method(Listing, 'findOneAndUpdate', async () => null);
  t.mock.method(Listing, 'findById', () => sessionQuery(listing));

  const updateResponse = await request(app)
    .patch(`/api/listings/${listingId}`)
    .set('Authorization', `Bearer ${tokenFor(otherUserId)}`)
    .send({ title: 'Other student title' });
  const deleteResponse = await request(app)
    .delete(`/api/listings/${listingId}`)
    .set('Authorization', `Bearer ${tokenFor(otherUserId)}`);

  assert.equal(updateResponse.status, 403);
  assert.equal(deleteResponse.status, 403);
});

test('owner can delete an available listing', async (t) => {
  mockTransaction(t);
  let deleted = false;
  const listing = {
    _id: listingId,
    owner: ownerId,
    status: 'ACTIVE',
  };
  t.mock.method(Listing, 'findOneAndUpdate', async () => listing);
  t.mock.method(Listing, 'findById', () => sessionQuery({
    ...listing,
  }));
  t.mock.method(ExchangeRequest, 'exists', () => existsQuery(false));
  t.mock.method(Listing, 'deleteOne', async () => {
    deleted = true;
    return { deletedCount: 1 };
  });

  const response = await asOwner(request(app).delete(`/api/listings/${listingId}`));

  assert.equal(response.status, 200);
  assert.equal(deleted, true);
});

test('invalid listing IDs return 400 and missing listings return 404', async (t) => {
  const query = {
    select() { return this; },
    populate() { return this; },
    lean: async () => null,
  };
  t.mock.method(Listing, 'findById', () => query);

  const invalidResponse = await request(app).get('/api/listings/not-an-object-id');
  const missingResponse = await request(app).get(`/api/listings/${listingId}`);

  assert.equal(invalidResponse.status, 400);
  assert.equal(missingResponse.status, 404);
});

test('browse filters search and prices, restricts to ACTIVE, and applies bounded pagination', async (t) => {
  let capturedFilter;
  let capturedSort;
  let capturedSkip;
  let capturedLimit;
  const query = {
    select() { return this; },
    populate() { return this; },
    sort(value) { capturedSort = value; return this; },
    skip(value) { capturedSkip = value; return this; },
    limit(value) { capturedLimit = value; return this; },
    lean: async () => [{
      _id: listingId,
      owner: { _id: ownerId, name: 'Student', email: 'private@example.edu' },
      ...validListing,
      campus: 'North Campus',
      status: 'ACTIVE',
    }],
  };
  t.mock.method(Listing, 'find', (filter) => {
    capturedFilter = filter;
    return query;
  });
  t.mock.method(Listing, 'countDocuments', async () => 21);

  const response = await request(app)
    .get('/api/listings')
    .query({
      search: 'calculator " OR $where',
      category: 'CALCULATORS',
      campus: 'North Campus',
      minPrice: 100,
      maxPrice: 400,
      sort: 'price_asc',
      page: 2,
      limit: 50,
    });

  assert.equal(response.status, 200);
  assert.equal(capturedFilter.status, 'ACTIVE');
  assert.deepEqual(capturedFilter.price, { $gte: 100, $lte: 400 });
  assert.equal(capturedFilter.$text.$search.includes('$where'), false);
  assert.deepEqual(capturedSort, { price: 1, createdAt: -1 });
  assert.equal(capturedSkip, 50);
  assert.equal(capturedLimit, 50);
  assert.deepEqual(response.body.pagination, { page: 2, limit: 50, total: 21, totalPages: 1 });
  assert.equal(response.body.listings[0].owner.name, 'Student');
  assert.equal(response.body.listings[0].owner.email, undefined);
});

test('browse rejects invalid filters and limits above maximum', async () => {
  const response = await request(app).get('/api/listings?limit=51&sort=%24where');

  assert.equal(response.status, 400);
});

test('reserved listings cannot be updated or deleted', async (t) => {
  mockTransaction(t);
  const listing = {
    _id: listingId,
    owner: ownerId,
    status: 'RESERVED',
    async validate() {},
    async save() {},
    async deleteOne() {},
  };
  t.mock.method(Listing, 'findOneAndUpdate', async () => null);
  t.mock.method(Listing, 'findById', () => sessionQuery(listing));

  const updateResponse = await asOwner(
    request(app).patch(`/api/listings/${listingId}`).send({ title: 'Changed item' }),
  );
  const deleteResponse = await asOwner(request(app).delete(`/api/listings/${listingId}`));

  assert.equal(updateResponse.status, 409);
  assert.equal(deleteResponse.status, 409);
});

test('active requests block listing edits and request history prevents deletion', async (t) => {
  mockTransaction(t);
  const listing = {
    _id: listingId,
    owner: ownerId,
    status: 'ACTIVE',
    ...validListing,
    async validate() {},
    async save() {},
  };
  let deleteCalled = false;
  t.mock.method(Listing, 'findOneAndUpdate', async () => listing);
  t.mock.method(Listing, 'findById', () => sessionQuery(listing));
  t.mock.method(ExchangeRequest, 'exists', () => existsQuery(true));
  t.mock.method(Listing, 'deleteOne', async () => {
    deleteCalled = true;
    return { deletedCount: 1 };
  });

  const updateResponse = await asOwner(
    request(app).patch(`/api/listings/${listingId}`).send({ title: 'Edited title' }),
  );
  const deleteResponse = await asOwner(request(app).delete(`/api/listings/${listingId}`));

  assert.equal(updateResponse.status, 409);
  assert.equal(deleteResponse.status, 409);
  assert.equal(deleteCalled, false);
});
