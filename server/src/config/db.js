import mongoose from 'mongoose';

const connectDB = async (uri) => {
  if (!uri) {
    throw new Error('MONGODB_URI is required to connect to the database.');
  }

  await mongoose.connect(uri);
  return mongoose.connection;
};

export default connectDB;
