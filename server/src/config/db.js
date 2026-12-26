import mongoose from 'mongoose';

const connectDB = async (mongoUri = process.env.MONGO_URI) => {
  if (!mongoUri) throw new Error('MONGO_URI is required to connect to MongoDB.');
  const conn = await mongoose.connect(mongoUri);
  console.log(`MongoDB connected: ${conn.connection.host}`);
  return conn;
};

export default connectDB;
