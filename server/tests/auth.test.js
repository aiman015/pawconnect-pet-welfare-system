import request from 'supertest';
import app from '../src/app.js';
import User from '../src/models/User.js';
import { connectTestDb, clearTestDb, closeTestDb } from './setup.js';

describe('Auth cookies, role guards, CORS, and ObjectId validation', () => {
  beforeAll(async () => {
    await connectTestDb();
  });

  afterEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  it('registers user using httpOnly cookie (no token in JSON), rejects self-admin, and clears cookie on logout', async () => {
    const agent = request.agent(app);

    // Block self-registration as admin
    const adminAttempt = await agent.post('/api/v1/auth/register').send({
      name: 'Sneaky Admin',
      email: 'sneaky@example.com',
      password: 'Password@123',
      role: 'admin',
    });
    expect(adminAttempt.status).toBe(403);

    // Normal owner registration
    const regRes = await agent.post('/api/v1/auth/register').send({
      name: 'Ayesha Khan',
      email: 'ayesha@example.com',
      password: 'Password@123',
      role: 'owner',
      city: 'Lahore',
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.success).toBe(true);
    expect(regRes.body.data.token).toBeUndefined();
    expect(regRes.body.data.user.email).toBe('ayesha@example.com');

    const cookies = regRes.headers['set-cookie'] || [];
    expect(cookies.some((c) => c.startsWith('pawconnect_token=') && c.includes('HttpOnly'))).toBe(
      true
    );

    // Authenticated GET /auth/me via cookie
    const meRes = await agent.get('/api/v1/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('ayesha@example.com');

    // Unauthenticated request fails with 401
    const unauthRes = await request(app).get('/api/v1/auth/me');
    expect(unauthRes.status).toBe(401);

    // Logout clears cookie
    const logoutRes = await agent.post('/api/v1/auth/logout');
    expect(logoutRes.status).toBe(200);

    const afterLogout = await agent.get('/api/v1/auth/me');
    expect(afterLogout.status).toBe(401);
  });

  it('enforces admin role on /admin/stats and allows admin login', async () => {
    const ownerAgent = request.agent(app);
    await ownerAgent.post('/api/v1/auth/register').send({
      name: 'Owner One',
      email: 'owner@example.com',
      password: 'Password@123',
      role: 'owner',
    });

    const denied = await ownerAgent.get('/api/v1/admin/stats');
    expect(denied.status).toBe(403);

    await User.create({
      name: 'Super Admin',
      email: 'admin@example.com',
      password: 'Password@123',
      role: 'admin',
      isVerified: true,
    });

    const adminAgent = request.agent(app);
    const loginRes = await adminAgent.post('/api/v1/auth/login').send({
      email: 'admin@example.com',
      password: 'Password@123',
    });
    expect(loginRes.status).toBe(200);

    const allowed = await adminAgent.get('/api/v1/admin/stats');
    expect(allowed.status).toBe(200);
    expect(allowed.body.success).toBe(true);
  });

  it('returns 403 JSON on disallowed CORS origin and 400 on invalid ObjectId params', async () => {
    const corsRes = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'https://malicious.example.org');
    expect(corsRes.status).toBe(403);
    expect(corsRes.body.success).toBe(false);

    const agent = request.agent(app);
    await agent.post('/api/v1/auth/register').send({
      name: 'Owner Test',
      email: 'ownertest@example.com',
      password: 'Password@123',
    });

    const badIdRes = await agent.get('/api/v1/pets/not-an-object-id');
    expect(badIdRes.status).toBe(400);
  });
});

