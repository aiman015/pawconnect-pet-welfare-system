import request from 'supertest';
import app from '../src/app.js';
import { computeLostFoundMatch } from '../src/utils/matcher.js';
import { computeAdoptionCompatibility } from '../src/utils/compatibility.js';
import { connectTestDb, clearTestDb, closeTestDb } from './setup.js';

describe('Rescue status transitions and Lost/Found + Adoption matching utils', () => {
  beforeAll(async () => {
    await connectTestDb();
  });

  afterEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  it('allows forward-only rescue status transitions and rejects backward or same-step transitions', async () => {
    const rescuer = request.agent(app);
    await rescuer.post('/api/v1/auth/register').send({
      name: 'Rescuer Tariq',
      email: 'rescuer@example.com',
      password: 'Password@123',
      role: 'rescuer',
      city: 'Lahore',
    });

    const createRes = await rescuer.post('/api/v1/rescues').send({
      animalType: 'dog',
      estimatedAge: '2 years',
      gender: 'male',
      condition: 'injured',
      urgency: 'high',
      description: 'Limping dog near park entrance needing urgent checkup.',
      location: {
        address: 'Model Town Park Gate 2',
        city: 'Lahore',
        lat: 31.4826,
        lng: 74.3239,
      },
    });
    expect(createRes.status).toBe(201);
    const rescueId = createRes.body.data.rescue._id;

    // Forward transition 1: reported -> rescuer-assigned
    const step1 = await rescuer.patch(`/api/v1/rescues/${rescueId}/status`).send({
      status: 'rescuer-assigned',
      note: 'Heading out now',
    });
    expect(step1.status).toBe(200);
    expect(step1.body.data.rescue.status).toBe('rescuer-assigned');

    // Forward transition 2: rescuer-assigned -> at-vet-clinic
    const step2 = await rescuer.patch(`/api/v1/rescues/${rescueId}/status`).send({
      status: 'at-vet-clinic',
      note: 'Arrived at clinic',
    });
    expect(step2.status).toBe(200);
    expect(step2.body.data.rescue.status).toBe('at-vet-clinic');

    // Same-status rejected
    const sameStep = await rescuer.patch(`/api/v1/rescues/${rescueId}/status`).send({
      status: 'at-vet-clinic',
    });
    expect(sameStep.status).toBe(400);

    // Backward jump rejected
    const backwardStep = await rescuer.patch(`/api/v1/rescues/${rescueId}/status`).send({
      status: 'reported',
    });
    expect(backwardStep.status).toBe(400);
  });

  it('computes lost/found match score with hard filters and weighted reasons', () => {
    const lostDog = {
      type: 'lost',
      species: 'dog',
      breed: 'Golden Retriever',
      color: 'Golden',
      size: 'large',
      gender: 'male',
      microchipInfo: 'MC-998877',
      collarTagInfo: 'Blue leather collar',
      specialMarks: 'Small scar above left brow',
      dateTime: '2026-10-01T10:00:00.000Z',
      location: { city: 'Lahore', coordinates: [74.35, 31.52] },
    };

    const foundDog = {
      type: 'found',
      species: 'dog',
      breed: 'Golden Retriever',
      color: 'Golden Cream',
      size: 'large',
      gender: 'male',
      microchipInfo: 'mc-998877',
      collarTagInfo: 'Wearing blue collar',
      specialMarks: 'Noticeable scar above left eye',
      dateTime: '2026-10-02T12:00:00.000Z',
      location: { city: 'Lahore', coordinates: [74.352, 31.521] },
    };

    const mismatchSpecies = { ...foundDog, species: 'cat' };
    const sameType = { ...foundDog, type: 'lost' };

    expect(computeLostFoundMatch(lostDog, mismatchSpecies).score).toBe(0);
    expect(computeLostFoundMatch(lostDog, sameType).score).toBe(0);

    const strongMatch = computeLostFoundMatch(lostDog, foundDog);
    expect(strongMatch.score).toBeGreaterThanOrEqual(75);
    expect(strongMatch.reasons.length).toBeGreaterThan(2);
  });

  it('computes adoption compatibility score accurately for matching vs mismatched traits', () => {
    const gentleCat = {
      name: 'Luna',
      species: 'cat',
      energyLevel: 'low',
      size: 'small',
      goodWithChildren: true,
      goodWithPets: true,
      adoptionFee: 2000,
    };

    const greatScore = computeAdoptionCompatibility(gentleCat, {
      preferredSpecies: 'cat',
      livingType: 'apartment',
      hasChildren: true,
      otherPets: 'cats',
      experienceLevel: 'first-time',
      hoursAvailablePerDay: 4,
      monthlyBudget: 8000,
      preferredSize: 'small',
    });

    const adultOnlyDog = {
      name: 'Rex',
      species: 'dog',
      energyLevel: 'high',
      size: 'large',
      goodWithChildren: false,
      goodWithPets: false,
      adoptionFee: 15000,
    };

    const weakScore = computeAdoptionCompatibility(adultOnlyDog, {
      preferredSpecies: 'cat',
      livingType: 'apartment',
      hasChildren: true,
      otherPets: 'dogs',
      hoursAvailablePerDay: 1,
      monthlyBudget: 3000,
      preferredSize: 'small',
    });

    expect(greatScore.score).toBeGreaterThan(80);
    expect(weakScore.score).toBeLessThan(greatScore.score);
    expect(weakScore.reasons.some((r) => r.includes('Warning'))).toBe(true);
  });
});

