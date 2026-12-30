import mongoose from 'mongoose';
import { config } from './env.js';

let memoryServer = null;

export const connectDatabase = async () => {
  // If explicitly requested or if attempting URI fails
  if (config.useInMemoryDb) {
    try {
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create();
      const uri = memoryServer.getUri();
      await mongoose.connect(uri);
      console.log(`[Database] Connected to in-memory MongoDB at: ${uri}`);
      return;
    } catch (err) {
      console.warn('[Database] In-memory server could not start:', err.message);
    }
  }

  try {
    // Attempt connection to configured URI with short timeout for quick fallback
    await mongoose.connect(config.mongoUri, {
      serverSelectionTimeoutMS: 4000,
      connectTimeoutMS: 4000,
    });
    console.log(`[Database] Successfully connected to MongoDB at: ${config.mongoUri}`);
  } catch (err) {
    console.warn(`[Database] Primary MongoDB connection failed (${err.message}). Starting local MongoMemoryServer fallback...`);
    try {
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create();
      const uri = memoryServer.getUri();
      await mongoose.connect(uri);
      console.log(`[Database] Fallback connected to in-memory MongoDB at: ${uri}`);
    } catch (fallbackErr) {
      console.error('[Database] Fatal: Could not connect to primary or fallback MongoDB:', fallbackErr.message);
      throw fallbackErr;
    }
  }
};

export const disconnectDatabase = async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
  }
};
