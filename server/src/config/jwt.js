import jwt from 'jsonwebtoken';

export const validateJwtConfiguration = (secret, expiresIn) => {
  if (!secret || !expiresIn) {
    throw new Error('JWT_SECRET and JWT_EXPIRES_IN are required.');
  }

  jwt.sign({ configCheck: true }, secret, { expiresIn });
};

export const createAccessToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });
