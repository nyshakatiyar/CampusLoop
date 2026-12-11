import assert from 'node:assert/strict';
import { after, before, mock, test } from 'node:test';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import app from '../src/app.js';
import User from '../src/models/User.js';
import { validateJwtConfiguration } from '../src/config/jwt.js';

const originalJwtSecret = process.env.JWT_SECRET;
const originalJwtExpiresIn = process.env.JWT_EXPIRES_IN;
const testJwtSecret = `campusloop-test-${crypto.randomUUID()}`;
const validRegistration = {
  name: 'Jordan Student',
  email: 'Jordan.Student@Example.edu',
  password: 'strong-password-123',
  campus: 'North Campus',
};

before(() => {
  process.env.JWT_SECRET = testJwtSecret;
  process.env.JWT_EXPIRES_IN = '1h';
});

after(() => {
  if (originalJwtSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = originalJwtSecret;
  }

  if (originalJwtExpiresIn === undefined) {
    delete process.env.JWT_EXPIRES_IN;
  } else {
    process.env.JWT_EXPIRES_IN = originalJwtExpiresIn;
  }
});

test('registration hashes the password, normalizes email, and returns a safe user', async (t) => {
  let savedUser;
  t.mock.method(User.prototype, 'save', async function save() {
    savedUser = this;
    this.createdAt = new Date('2026-01-01T00:00:00.000Z');
    return this;
  });

  const response = await request(app).post('/api/auth/register').send(validRegistration);

  assert.equal(response.status, 201);
  assert.equal(savedUser.email, 'jordan.student@example.edu');
  assert.match(savedUser.passwordHash, /^\$2[aby]\$12\$/);
  assert.equal(await bcrypt.compare(validRegistration.password, savedUser.passwordHash), true);
  assert.deepEqual(response.body.user, {
    id: savedUser._id.toString(),
    name: 'Jordan Student',
    email: 'jordan.student@example.edu',
    campus: 'North Campus',
    createdAt: '2026-01-01T00:00:00.000Z',
  });
  assert.equal('passwordHash' in response.body, false);
  assert.equal('passwordHash' in response.body.user, false);
  assert.equal(jwt.verify(response.body.token, testJwtSecret).id, savedUser._id.toString());
});

test('registration reports duplicate email key errors as 409', async (t) => {
  t.mock.method(User.prototype, 'save', async () => {
    const error = new Error('duplicate key');
    error.code = 11000;
    throw error;
  });

  const response = await request(app).post('/api/auth/register').send(validRegistration);

  assert.equal(response.status, 409);
  assert.deepEqual(response.body, {
    success: false,
    message: 'An account with this email already exists.',
  });
});

test('JWT configuration validation rejects an invalid expiry', () => {
  assert.throws(
    () => validateJwtConfiguration(testJwtSecret, 'not-a-valid-duration'),
    /expiresIn/i,
  );
});

test('registration does not persist a user when JWT signing fails', async (t) => {
  const originalExpiresIn = process.env.JWT_EXPIRES_IN;
  process.env.JWT_EXPIRES_IN = 'not-a-valid-duration';
  let saveCalled = false;
  t.mock.method(User.prototype, 'save', async () => {
    saveCalled = true;
  });

  try {
    const response = await request(app).post('/api/auth/register').send(validRegistration);

    assert.equal(response.status, 500);
    assert.deepEqual(response.body, {
      success: false,
      message: 'An unexpected error occurred.',
    });
    assert.equal(saveCalled, false);
  } finally {
    if (originalExpiresIn === undefined) {
      delete process.env.JWT_EXPIRES_IN;
    } else {
      process.env.JWT_EXPIRES_IN = originalExpiresIn;
    }
  }
});

test('registration maps Mongoose validation failures to 400', async (t) => {
  t.mock.method(User.prototype, 'save', async () => {
    const error = new Error('schema details should not be exposed');
    error.name = 'ValidationError';
    throw error;
  });

  const response = await request(app).post('/api/auth/register').send(validRegistration);

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, {
    success: false,
    message: 'The account details are invalid.',
  });
});

test('unexpected errors remain generic and diagnostics omit error messages', async (t) => {
  t.mock.method(User.prototype, 'save', async () => {
    const error = new Error('private database details');
    error.code = 13;
    throw error;
  });
  const log = t.mock.method(console, 'error', () => {});

  const response = await request(app).post('/api/auth/register').send(validRegistration);

  assert.equal(response.status, 500);
  assert.deepEqual(response.body, {
    success: false,
    message: 'An unexpected error occurred.',
  });
  assert.equal(JSON.stringify(log.mock.calls).includes('private database details'), false);
});

test('registration rejects passwords over bcrypt byte limit', async () => {
  const response = await request(app)
    .post('/api/auth/register')
    .send({ ...validRegistration, password: 'é'.repeat(37) });

  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
  assert.equal(response.body.errors[0].field, 'password');
});

test('login returns a token and safe user for valid credentials', async (t) => {
  const passwordHash = await bcrypt.hash('strong-password-123', 4);
  t.mock.method(User, 'findOne', () => ({
    select: async () => ({
      _id: 'user-123',
      name: 'Jordan Student',
      email: 'jordan.student@example.edu',
      campus: 'North Campus',
      passwordHash,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    }),
  }));

  const response = await request(app)
    .post('/api/auth/login')
    .send({ email: 'jordan.student@example.edu', password: 'strong-password-123' });

  assert.equal(response.status, 200);
  assert.deepEqual(response.body.user, {
    id: 'user-123',
    name: 'Jordan Student',
    email: 'jordan.student@example.edu',
    campus: 'North Campus',
    createdAt: '2026-01-01T00:00:00.000Z',
  });
  assert.equal(jwt.verify(response.body.token, testJwtSecret).id, 'user-123');
  assert.equal('passwordHash' in response.body.user, false);
});

test('login returns 401 for incorrect credentials', async (t) => {
  t.mock.method(User, 'findOne', () => ({
    select: async () => ({
      passwordHash: await bcrypt.hash('another-password', 4),
    }),
  }));

  const response = await request(app)
    .post('/api/auth/login')
    .send({ email: 'jordan.student@example.edu', password: 'strong-password-123' });

  assert.equal(response.status, 401);
  assert.deepEqual(response.body, {
    success: false,
    message: 'Invalid email or password.',
  });
});

test('GET /api/auth/me rejects missing bearer tokens', async () => {
  const response = await request(app).get('/api/auth/me');

  assert.equal(response.status, 401);
  assert.deepEqual(response.body, {
    success: false,
    message: 'Authentication required.',
  });
});

test('GET /api/auth/me returns the authenticated user without its hash', async (t) => {
  t.mock.method(User, 'findById', async (id) => ({
    _id: id,
    name: 'Jordan Student',
    email: 'jordan.student@example.edu',
    campus: 'North Campus',
    passwordHash: 'never-return-this',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
  }));

  const token = jwt.sign({ id: 'user-123' }, testJwtSecret, { expiresIn: '1h' });
  const response = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, {
    success: true,
    user: {
      id: 'user-123',
      name: 'Jordan Student',
      email: 'jordan.student@example.edu',
      campus: 'North Campus',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  });
});
