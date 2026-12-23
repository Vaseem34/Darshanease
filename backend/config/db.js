const mongoose = require('mongoose');

let cachedConnectionPromise = null;

/**
 * Establishes connection to MongoDB using Mongoose and reuses warm connections
 * across serverless invocations.
 */
const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!cachedConnectionPromise) {
    const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/darshanease';
    cachedConnectionPromise = mongoose
      .connect(mongoUri, { serverSelectionTimeoutMS: 10000 })
      .then((conn) => {
        console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
        return conn;
      })
      .catch((error) => {
        cachedConnectionPromise = null;
        throw error;
      });
  }

  return cachedConnectionPromise;
};

module.exports = connectDB;
