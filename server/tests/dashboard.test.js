import assert from 'node:assert/strict';
import { after, before, mock, test } from 'node:test';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import app from '../src/app.js';
import Listing from '../src/models/Listing.js';
import ExchangeRequest from '../src/models/Request.js';
import User from '../src/models/User.js';

const originalJwtSecret = process.env.JWT_SECRET;
const testJwtSecret = `campusloop-dashboard-${crypto.randomUUID()}`;
const userId = '64b000000000000000000001';
const listingId = '64b000000000000000000003';
const requestId = '64b000000000000000000005';
const token = jwt.sign({ id: userId }, testJwtSecret, { expiresIn: '1h' });

before(() => {
  process.env.JWT_SECRET = testJwtSecret;
});

after(() => {
  if (originalJwtSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = originalJwtSecret;
});

const mockDashboardData = (t, { user, listings, requests }) => {
  let listingPipeline;
  let requestPipeline;
  t.mock.method(User, 'findById', () => ({
    select() { return this; },
    lean: async () => user,
  }));
  t.mock.method(Listing, 'aggregate', async (pipeline) => {
    listingPipeline = pipeline;
    return [listings];
  });
  t.mock.method(ExchangeRequest, 'aggregate', async (pipeline) => {
    requestPipeline = pipeline;
    return [requests];
  });
  return {
    listingPipeline: () => listingPipeline,
    requestPipeline: () => requestPipeline,
  };
};

test('dashboard requires authentication', async () => {
  const response = await request(app).get('/api/dashboard/me');

  assert.equal(response.status, 401);
});

test('dashboard returns profile, status counts, all-status owned listings, and safe requests', async (t) => {
  const data = mockDashboardData(t, {
    user: {
      _id: userId,
      name: 'Student',
      email: 'student@example.edu',
      campus: 'North Campus',
      passwordHash: 'never-return',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    },
    listings: {
      counts: [
        { _id: 'ACTIVE', count: 2 },
        { _id: 'RESERVED', count: 1 },
        { _id: 'UNAVAILABLE', count: 3 },
      ],
      recentOwned: [
        {
          _id: listingId,
          title: 'Used textbook',
          category: 'TEXTBOOKS',
          condition: 'GOOD',
          type: 'SELL',
          price: 250,
          campus: 'North Campus',
          status: 'UNAVAILABLE',
          createdAt: new Date('2026-01-02T00:00:00.000Z'),
        },
      ],
    },
    requests: {
      incomingPending: [{ count: 4 }],
      outgoingPending: [{ count: 2 }],
      accepted: [{ count: 1 }],
      completed: [{ count: 5 }],
      recentIncoming: [{
        _id: requestId,
        status: 'PENDING',
        requester: { id: userId, name: 'Requester' },
        owner: { id: userId, name: 'Owner' },
        listing: { id: listingId, title: 'Calculator' },
      }],
      recentOutgoing: [],
    },
  });

  const response = await request(app)
    .get('/api/dashboard/me?recentLimit=7')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(response.status, 200);
  assert.deepEqual(response.body.counts, {
    totalOwnedListings: 6,
    activeListings: 2,
    reservedListings: 1,
    unavailableListings: 3,
    incomingPendingRequests: 4,
    outgoingPendingRequests: 2,
    acceptedRequests: 1,
    completedExchanges: 5,
  });
  assert.equal(response.body.profile.passwordHash, undefined);
  assert.equal(response.body.recentOwnedListings[0].status, 'UNAVAILABLE');
  assert.equal(response.body.recentIncomingRequests[0].id, requestId);
  assert.equal(response.body.recentIncomingRequests[0]._id, undefined);
  assert.equal(response.body.recentIncomingRequests[0].listing.id, listingId);
  assert.equal(response.body.recentIncomingRequests[0].requester.id, userId);
  assert.equal(response.body.recentIncomingRequests[0].requester.email, undefined);
  assert.equal(response.body.recentLimit, 7);
  const ownedFacet = data.listingPipeline()[1].$facet.recentOwned;
  assert.equal(ownedFacet.some((stage) => stage.$match?.status), false);
  assert.equal(data.requestPipeline()[0].$match.$or.length, 2);
});

test('dashboard bounds recent record limit and fails for missing profile', async (t) => {
  const response = await request(app)
    .get('/api/dashboard/me?recentLimit=21')
    .set('Authorization', `Bearer ${token}`);
  assert.equal(response.status, 400);

  mockDashboardData(t, { user: null, listings: {}, requests: {} });
  const missingUser = await request(app)
    .get('/api/dashboard/me')
    .set('Authorization', `Bearer ${token}`);
  assert.equal(missingUser.status, 401);
});

test('dashboard aggregation projections omit private user fields', async (t) => {
  const data = mockDashboardData(t, {
    user: { _id: userId, name: 'Student', email: 'student@example.edu', campus: 'North Campus' },
    listings: { counts: [], recentOwned: [] },
    requests: {
      incomingPending: [],
      outgoingPending: [],
      accepted: [],
      completed: [],
      recentIncoming: [],
      recentOutgoing: [],
    },
  });

  const response = await request(app)
    .get('/api/dashboard/me')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(response.status, 200);
  const serializedPipeline = JSON.stringify(data.requestPipeline());
  assert.equal(serializedPipeline.includes('passwordHash'), false);
  assert.equal(serializedPipeline.includes('email'), false);
});
