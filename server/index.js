// Entry point used when the API runs on Vercel.
// Vercel loads this file instead of src/server.js, so it connects to MongoDB
// on the first request and then reuses that connection.
// Local development (npm run dev / npm start) still uses src/server.js.
import express from 'express';
import app from './src/app.js';
import { connectDB } from './src/config/db.js';

const server = express();
server.set('trust proxy', 1);

let connecting = null;

server.use(async (_req, _res, next) => {
  try {
    connecting = connecting || connectDB();
    await connecting;
    next();
  } catch (error) {
    connecting = null; // try again on the next request
    next(error);
  }
});

server.use(app);

export default server;
