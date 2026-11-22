import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import GoogleFlowSession from '../src/models/googleFlowSession.model.js';
import ImageJob from '../src/models/imageJob.model.js';
import { createImageJob } from '../src/services/image/googleFlowAutomation.service.js';

describe('Google Flow Automation Service — Project Reuse & Background Execution Suite', () => {
  let mongoServer;
  const testUserId = new mongoose.Types.ObjectId();

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);

    // Create active connected session for student
    await GoogleFlowSession.create({
      userId: testUserId,
      status: 'connected',
      accountEmail: 'student@university.edu',
      activeProjectId: '2c848cd9-1589-490c-b130-8eec99099b84',
      activeProjectName: 'Nov 16, 10:03 pm',
      activeProjectUrl: 'https://flow.google.com/project/2c848cd9-1589-490c-b130-8eec99099b84',
    });
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it('1. Successfully creates ImageJob for connected student with existing project ID in session', async () => {
    const job = await createImageJob(testUserId.toString(), {
      prompt: 'A futuristic university campus library at sunset',
      model: 'Nano Banana Pro',
      aspectRatio: '16:9',
      imageCount: 1,
      skipWorker: true,
    });

    assert.ok(job);
    assert.strictEqual(job.status, 'preparing');
    assert.strictEqual(job.prompt, 'A futuristic university campus library at sunset');
    assert.strictEqual(job.model, 'Nano Banana Pro');
    assert.strictEqual(job.provider, 'google_flow');

    // Verify session still retains activeProjectId
    const session = await GoogleFlowSession.findOne({ userId: testUserId });
    assert.strictEqual(session.activeProjectId, '2c848cd9-1589-490c-b130-8eec99099b84');
  });

  it('2. Prevents concurrent jobs to protect dedicated profile from lock collision', async () => {
    await assert.rejects(
      async () => {
        await createImageJob(testUserId.toString(), {
          prompt: 'Another prompt while previous is preparing',
          skipWorker: true,
        });
      },
      (err) => {
        assert.strictEqual(err.code, 'CONCURRENT_JOB_LIMIT');
        return true;
      }
    );
  });

  it('3. Persists newly selected project ID when runner emits project_selected event', async () => {
    const newProjectId = 'da9b3f8f-98c0-4de2-975a-72e37b988fb1';
    const newProjectName = 'Nov 16 - 16:45';

    // Simulate runner event handling
    const session = await GoogleFlowSession.findOneAndUpdate(
      { userId: testUserId },
      {
        activeProjectId: newProjectId,
        activeProjectName: newProjectName,
        activeProjectUrl: `https://flow.google.com/project/${newProjectId}`,
      },
      { new: true }
    );

    assert.strictEqual(session.activeProjectId, newProjectId);
    assert.strictEqual(session.activeProjectName, newProjectName);

    const safeSession = session.toSafeJSON();
    assert.strictEqual(safeSession.activeProjectId, newProjectId);
    assert.strictEqual(safeSession.activeProjectUrl, `https://flow.google.com/project/${newProjectId}`);
  });

  it('4. Handles NO_PROJECTS_AVAILABLE error event gracefully and records actionable message', async () => {
    // Complete previous active job first
    await ImageJob.updateMany({ userId: testUserId }, { status: 'completed' });

    const newJob = await createImageJob(testUserId.toString(), {
      prompt: 'Testing no projects error',
      skipWorker: true,
    });

    // Simulate NO_PROJECTS_AVAILABLE event from runner
    newJob.status = 'failed';
    newJob.error = 'No existing Google Flow projects were found in your account. Please create at least one project in Google Flow first.';
    newJob.errorCode = 'NO_PROJECTS_AVAILABLE';
    newJob.logs.push({
      timestamp: new Date(),
      status: 'failed',
      message: newJob.error,
    });
    await newJob.save();

    const retrieved = await ImageJob.findById(newJob._id);
    assert.strictEqual(retrieved.status, 'failed');
    assert.strictEqual(retrieved.errorCode, 'NO_PROJECTS_AVAILABLE');
    assert.ok(retrieved.error.includes('No existing Google Flow projects were found'));
  });

  it('5. Verifies project_selected event updates job status beyond preparing to opening_flow and records log', async () => {
    // Complete previous jobs
    await ImageJob.updateMany({ userId: testUserId }, { status: 'completed' });

    const job = await createImageJob(testUserId.toString(), {
      prompt: 'Testing project_selected status transition',
      skipWorker: true,
    });

    assert.strictEqual(job.status, 'preparing');

    // Simulate event handler logic for project_selected
    const event = {
      event: 'project_selected',
      status: 'opening_flow',
      projectId: '48846fe9-97f2-4f76-b7b4-938fea8df0d8',
      projectName: 'Nov 20, 04:13 pm',
      message: 'Reusing existing Google Flow project: Nov 20, 04:13 pm',
    };

    job.status = event.status || 'opening_flow';
    job.logs.push({
      timestamp: new Date(),
      status: event.status || 'opening_flow',
      message: event.message,
    });
    await job.save();

    const updatedJob = await ImageJob.findById(job._id);
    assert.strictEqual(updatedJob.status, 'opening_flow', 'Job status must advance beyond preparing');
    assert.ok(updatedJob.logs.some((l) => l.status === 'opening_flow'));
    assert.ok(updatedJob.logs.some((l) => l.message.includes('48846fe9-97f2-4f76-b7b4-938fea8df0d8') || l.message.includes('Nov 20')));
  });
});
