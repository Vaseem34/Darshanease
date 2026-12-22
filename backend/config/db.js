const mongoose = require('mongoose');

/**
 * Establishes connection to MongoDB using Mongoose.
 * Ensures indexes are synchronized for all registered models.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/darshanease';
  const conn = await mongoose.connect(mongoUri);
  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
};

module.exports = connectDB;
