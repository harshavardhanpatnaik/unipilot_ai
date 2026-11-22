import mongoose from 'mongoose';
import config from './env.js';
import logger from '../utils/logger.js';

let isConnected = false;

const readyStateMap = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/**
 * Returns current MongoDB connection status.
 */
export function getDatabaseStatus() {
  const stateCode = mongoose.connection.readyState;
  return {
    state: readyStateMap[stateCode] || 'unknown',
    code: stateCode,
    isConnected: stateCode === 1,
    host: mongoose.connection.host || null,
    name: mongoose.connection.name || null,
  };
}

/**
 * Connects to MongoDB using Mongoose.
 * Non-blocking in development/test so local testing doesn't stall if DB is offline.
 *
 * @param {string} [uri] - Optional override URI for testing
 * @returns {Promise<typeof mongoose>}
 */
export async function connectDatabase(uri = config.database.uri) {
  if (mongoose.connection.readyState === 1) {
    logger.debug('MongoDB is already connected');
    return mongoose;
  }

  // Setup connection event listeners
  mongoose.connection.on('connected', () => {
    isConnected = true;
    logger.info(`MongoDB connected successfully to ${mongoose.connection.host}/${mongoose.connection.name}`);
  });

  mongoose.connection.on('error', (err) => {
    isConnected = false;
    logger.error('MongoDB connection error:', err);
  });

  mongoose.connection.on('disconnected', () => {
    isConnected = false;
    logger.warn('MongoDB connection disconnected');
  });

  try {
    logger.info(`Connecting to MongoDB at ${uri.replace(/\/\/([^:]+):([^@]+)@/, '//$1:[REDACTED]@')}...`);
    await mongoose.connect(uri, config.database.options);
    isConnected = true;
    return mongoose;
  } catch (error) {
    isConnected = false;
    logger.error('Failed to connect to MongoDB:', error);
    // In production, database is critical
    if (config.isProduction) {
      throw error;
    }
    logger.warn('Continuing in development mode with disconnected database status.');
    return null;
  }
}

/**
 * Gracefully disconnects from MongoDB.
 */
export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    try {
      await mongoose.connection.close(false);
      isConnected = false;
      logger.info('MongoDB disconnected cleanly');
    } catch (error) {
      logger.error('Error during MongoDB disconnect:', error);
      throw error;
    }
  }
}

export default {
  connectDatabase,
  disconnectDatabase,
  getDatabaseStatus,
};

