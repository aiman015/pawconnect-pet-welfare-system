import request from 'supertest';
import app from '../src/app.js';
import { connectTestDb, clearTestDb, closeTestDb } from './setup.js';

describe('Pet CRUD ownership and recurring CareTask workflow', () => {
  beforeAll(async () => {
    await connectTestDb();
  });

  afterEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  const registerAndAgent = async (email, name) => {
    const agent = request.agent(app);
    await agent.post('/api/v1/auth/register').send({
      name,
      email,
      password: 'Password@123',
      role: 'owner',
    });
    return agent;
  };

  it('prevents non-owners from reading, updating, or deleting another user pet (IDOR check)', async () => {
    const ownerA = await registerAndAgent('ownera@example.com', 'Owner A');
    const ownerB = await registerAndAgent('ownerb@example.com', 'Owner B');

    const createRes = await ownerA.post('/api/v1/pets').send({
      name: 'Simba',
      species: 'dog',
      breed: 'Golden Retriever',
      gender: 'male',
    });
    expect(createRes.status).toBe(201);
    const petId = createRes.body.data.pet._id;

    // Owner B cannot get, update, or delete Owner A's pet
    expect((await ownerB.get(`/api/v1/pets/${petId}`)).status).toBe(403);
    expect((await ownerB.put(`/api/v1/pets/${petId}`).send({ name: 'Stolen' })).status).toBe(403);
    expect((await ownerB.delete(`/api/v1/pets/${petId}`)).status).toBe(403);

    // Owner A can read and update
    const getOwn = await ownerA.get(`/api/v1/pets/${petId}`);
    expect(getOwn.status).toBe(200);
    expect(getOwn.body.data.pet.name).toBe('Simba');

    const updateOwn = await ownerA.put(`/api/v1/pets/${petId}`).send({ breed: 'Labrador' });
    expect(updateOwn.status).toBe(200);
    expect(updateOwn.body.data.pet.breed).toBe('Labrador');
  });

  it('completes a recurring weekly care task and automatically schedules the next occurrence', async () => {
    const owner = await registerAndAgent('caretaker@example.com', 'Care Taker');
    const petRes = await owner.post('/api/v1/pets').send({
      name: 'Milo',
      species: 'cat',
      breed: 'Persian',
    });
    const petId = petRes.body.data.pet._id;

    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const taskRes = await owner.post('/api/v1/tasks').send({
      pet: petId,
      title: 'Brush Coat',
      category: 'grooming',
      frequency: 'weekly',
      dueDate: tomorrow.toISOString(),
      time: '10:00',
    });
    expect(taskRes.status).toBe(201);
    const taskId = taskRes.body.data.task._id;

    const completeRes = await owner.patch(`/api/v1/tasks/${taskId}/complete`);
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.data.task.status).toBe('completed');
    expect(completeRes.body.data.nextTask).toBeTruthy();
    expect(completeRes.body.data.nextTask.status).toBe('pending');
    expect(completeRes.body.data.nextTask.frequency).toBe('weekly');

    const originalDue = new Date(taskRes.body.data.task.dueDate).getTime();
    const nextDue = new Date(completeRes.body.data.nextTask.dueDate).getTime();
    const diffDays = Math.round((nextDue - originalDue) / (1000 * 60 * 60 * 24));
    expect(diffDays).toBe(7);
  });
});

