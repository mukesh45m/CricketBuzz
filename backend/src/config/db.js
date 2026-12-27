import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from './logger.js';

mongoose.set('strictQuery', true);

const STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let listenersAttached = false;

export function getDbStatus() {
  const readyState = mongoose.connection.readyState;
  return {
    status: STATE_LABELS[readyState] || 'unknown',
    readyState,
    name: mongoose.connection.name || null,
  };
}

export async function connectDB(uri = env.MONGO_URI) {
  if (!listenersAttached) {
    mongoose.connection.on('connected', () => {
      logger.info({ db: mongoose.connection.name }, 'MongoDB connected');
    });
    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected');
    });
    mongoose.connection.on('error', (err) => {
      logger.error({ err }, 'MongoDB connection error');
    });
    listenersAttached = true;
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  await mongoose.connect(uri, {
    autoIndex: !env.isProd,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  });

  return mongoose.connection;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
