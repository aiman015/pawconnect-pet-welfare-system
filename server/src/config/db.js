import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import env from './env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let embeddedServer = null;

/**
 * Zero-install fallback for local development: if nothing is listening on the default
 * localhost MongoDB port, start a built-in MongoDB (via mongodb-memory-server) whose data is
 * saved in server/.mongo-data so it survives restarts. The first run downloads the MongoDB
 * binary once (~100 MB). Disable with USE_EMBEDDED_DB=false.
 */
const startEmbeddedDB = async () => {
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const dbPath = path.resolve(__dirname, '../../.mongo-data');
  fs.mkdirSync(dbPath, { recursive: true });
  embeddedServer = await MongoMemoryServer.create({
    instance: { dbPath, storageEngine: 'wiredTiger' },
  });
  return embeddedServer.getUri('pawconnect');
};

const canUseEmbeddedDB = () =>
  env.isDev &&
  process.env.USE_EMBEDDED_DB !== 'false' &&
  /(127\.0\.0\.1|localhost)/.test(env.mongoUri);

mongoose.set('strictQuery', true);

const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 3000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const connectDB = async () => {
  let attempt = 0;

  if (canUseEmbeddedDB()) {
    try {
      const conn = await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 2500 });
      console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
      return conn;
    } catch {
      console.log('No MongoDB found on localhost. Starting the built-in development database...');
      console.log('(First run downloads MongoDB once, about 100 MB. Please wait.)');
      try {
        const uri = await startEmbeddedDB();
        const conn = await mongoose.connect(uri);
        console.log(`Built-in MongoDB ready: ${conn.connection.host}/${conn.connection.name}`);
        return conn;
      } catch (embeddedError) {
        console.error('Could not start the built-in database:', embeddedError.message);
        console.error('Install MongoDB Community, or set MONGO_URI in server/.env to a MongoDB Atlas string.');
        throw embeddedError;
      }
    }
  }

  while (attempt < MAX_RETRIES) {
    attempt += 1;
    try {
      const conn = await mongoose.connect(env.mongoUri, {
        serverSelectionTimeoutMS: 5000,
      });

      console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
      return conn;
    } catch (error) {
      console.error(
        `MongoDB connection attempt ${attempt}/${MAX_RETRIES} failed: ${error.message}`
      );
      if (attempt >= MAX_RETRIES) {
        throw error;
      }
      console.log(`Retrying MongoDB connection in ${RETRY_DELAY_MS / 1000}s...`);
      await sleep(RETRY_DELAY_MS);
    }
  }
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    console.log('MongoDB connection closed cleanly.');
  }
  if (embeddedServer) {
    await embeddedServer.stop({ doCleanup: false }).catch(() => {});
    embeddedServer = null;
  }
};

export const getDBStatus = () => {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
};

export default connectDB;

