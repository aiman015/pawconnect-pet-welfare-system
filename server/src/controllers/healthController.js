import env from '../config/env.js';
import { getDBStatus } from '../config/db.js';
import asyncHandler from '../utils/asyncHandler.js';
import { apiSuccess } from '../utils/apiResponse.js';

export const getHealth = asyncHandler(async (_req, res) => {
  const dbStatus = getDBStatus();

  return apiSuccess(
    res,
    {
      service: 'PawConnect API',
      version: '1.0.0',
      environment: env.nodeEnv,
      status: dbStatus === 'connected' ? 'healthy' : 'degraded',
      database: dbStatus,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    },
    'PawConnect API is running smoothly'
  );
});

export default { getHealth };

