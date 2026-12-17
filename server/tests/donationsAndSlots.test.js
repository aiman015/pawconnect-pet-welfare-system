import request from 'supertest';
import app from '../src/app.js';
import Clinic from '../src/models/Clinic.js';
import User from '../src/models/User.js';
import { connectTestDb, clearTestDb, closeTestDb } from './setup.js';

describe('Atomic Campaign Donations and Clinic Appointment Slot Double-Booking Guard', () => {
  beforeAll(async () => {
    await connectTestDb();
  });

  afterEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  it('increments campaign totals atomically, auto-completes at target, and blocks further donations', async () => {
    const shelterAgent = request.agent(app);
    await shelterAgent.post('/api/v1/auth/register').send({
      name: 'Hope Shelter',
      email: 'shelter@example.com',
      password: 'Password@123',
      role: 'shelter',
    });

    const campRes = await shelterAgent.post('/api/v1/campaigns').send({
      title: 'Surgery for Snowy',
      petName: 'Snowy',
      story: 'Needs orthopedic fracture repair after roadside accident.',
      treatmentRequired: 'Leg Fracture Repair',
      category: 'surgery',
      targetAmount: 5000,
    });
    expect(campRes.status).toBe(201);
    const campaignId = campRes.body.data.campaign._id;

    // Approve campaign via admin or directly verify since shelter campaigns might default pending
    const donorAgent = request.agent(app);
    await donorAgent.post('/api/v1/auth/register').send({
      name: 'Generous Donor',
      email: 'donor@example.com',
      password: 'Password@123',
      role: 'donor',
    });

    const don1 = await donorAgent.post(`/api/v1/campaigns/${campaignId}/donate`).send({
      amount: 1500,
      message: 'Get well soon Snowy!',
    });
    expect(don1.status).toBe(201);
    expect(don1.body.data.campaign.collectedAmount).toBe(1500);
    expect(don1.body.data.campaign.donorCount).toBe(1);
    expect(don1.body.data.campaign.status).toBe('active');

    const don2 = await donorAgent.post(`/api/v1/campaigns/${campaignId}/donate`).send({
      amount: 3500,
      isAnonymous: true,
    });
    expect(don2.status).toBe(201);
    expect(don2.body.data.campaign.collectedAmount).toBe(5000);
    expect(don2.body.data.campaign.donorCount).toBe(2);
    expect(don2.body.data.campaign.status).toBe('completed');

    // Completed campaign refuses extra donations
    const don3 = await donorAgent.post(`/api/v1/campaigns/${campaignId}/donate`).send({
      amount: 500,
    });
    expect(don3.status).toBe(400);
  });

  it('lists available clinic time slots and rejects double-booked appointments with 409', async () => {
    const vet = await User.create({
      name: 'Dr. Sara',
      email: 'vet@example.com',
      password: 'Password@123',
      role: 'vet',
    });

    const clinic = await Clinic.create({
      owner: vet._id,
      name: 'Paws & Care Vet Clinic',
      address: '12 Main Blvd',
      city: 'Lahore',
      location: { type: 'Point', coordinates: [74.35, 31.52] },
      phone: '+92-300-1234567',
      isApproved: true,
      doctors: [
        {
          name: 'Dr. Sara',
          specialization: 'Small Animals',
          availability: '09:00-12:00',
        },
      ],
      timings: [
        { day: 'Mon', open: '09:00', close: '12:00' },
        { day: 'Tue', open: '09:00', close: '12:00' },
        { day: 'Wed', open: '09:00', close: '12:00' },
        { day: 'Thu', open: '09:00', close: '12:00' },
        { day: 'Fri', open: '09:00', close: '12:00' },
        { day: 'Sat', open: '09:00', close: '12:00' },
        { day: 'Sun', open: '09:00', close: '12:00' },
      ],
    });

    // Always a week ahead, so the "future date" rule (FR-VET-11) never fails the test
    const bookingDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    const slotsBefore = await request(app)
      .get('/api/v1/appointments/slots')
      .query({ clinicId: clinic._id.toString(), date: bookingDate, doctor: 'Dr. Sara' });
    expect(slotsBefore.status).toBe(200);
    expect(slotsBefore.body.data.slots.some((s) => s.time === '10:00' && !s.isBooked)).toBe(true);

    const owner1 = request.agent(app);
    await owner1.post('/api/v1/auth/register').send({
      name: 'Owner One',
      email: 'owner1@example.com',
      password: 'Password@123',
      role: 'owner',
    });

    const book1 = await owner1.post('/api/v1/appointments').send({
      clinic: clinic._id.toString(),
      doctor: 'Dr. Sara',
      date: bookingDate,
      time: '10:00',
      reason: 'Annual Rabies Booster',
    });
    expect(book1.status).toBe(201);

    const slotsAfter = await request(app)
      .get('/api/v1/appointments/slots')
      .query({ clinicId: clinic._id.toString(), date: bookingDate, doctor: 'Dr. Sara' });
    expect(slotsAfter.status).toBe(200);
    const slot10 = slotsAfter.body.data.slots.find((s) => s.time === '10:00');
    expect(slot10.isBooked).toBe(true);

    const owner2 = request.agent(app);
    await owner2.post('/api/v1/auth/register').send({
      name: 'Owner Two',
      email: 'owner2@example.com',
      password: 'Password@123',
      role: 'owner',
    });

    const bookConflict = await owner2.post('/api/v1/appointments').send({
      clinic: clinic._id.toString(),
      doctor: 'Dr. Sara',
      date: bookingDate,
      time: '10:00',
      reason: 'Ear Infection Check',
    });
    expect(bookConflict.status).toBe(409);
  });
});

