import 'dotenv/config';
import app from './app.js';
import connectDB from './config/db.js';
import { validateJwtConfiguration } from './config/jwt.js';

const requiredEnvironmentVariables = [
  'PORT',
  'MONGODB_URI',
  'JWT_SECRET',
  'JWT_EXPIRES_IN',
  'CLIENT_URL',
];

const validateEnvironment = () => {
  const missingVariables = requiredEnvironmentVariables.filter(
    (name) => !process.env[name]?.trim(),
  );

  if (missingVariables.length > 0) {
    throw new Error(`Missing required environment variables: ${missingVariables.join(', ')}`);
  }

  const port = Number(process.env.PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }

  return port;
};

export const startServer = async () => {
  const port = validateEnvironment();
  validateJwtConfiguration(process.env.JWT_SECRET, process.env.JWT_EXPIRES_IN);
  await connectDB(process.env.MONGODB_URI);

  return new Promise((resolve, reject) => {
    const server = app.listen(port, () => {
      console.log(`CampusLoop API listening on port ${port}.`);
      resolve(server);
    });

    server.once('error', reject);
  });
};

startServer().catch(() => {
  console.error('Server startup failed. Check required configuration and MongoDB availability.');
  process.exitCode = 1;
});
