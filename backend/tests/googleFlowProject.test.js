import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import GoogleFlowSession from '../src/models/googleFlowSession.model.js';
import {
  isValidProjectId,
  extractProjectIdFromUrl,
  buildProjectUrl,
  checkUrlState,
  checkProjectUrlState,
  SELECTORS,
} from '../src/services/image/googleFlowProject.service.js';

describe('Google Flow Project Reuse & Validation Suite', () => {
  let mongoServer;

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  describe('1. Project ID & URL Extraction Utilities', () => {
    it('validates genuine Google Flow project UUIDs correctly', () => {
      assert.strictEqual(isValidProjectId('2c848cd9-1589-490c-b130-8eec99099b84'), true);
      assert.strictEqual(isValidProjectId('da9b3f8f-98c0-4de2-975a-72e37b988fb1'), true);
      assert.strictEqual(isValidProjectId('project_12345678'), true);
      assert.strictEqual(isValidProjectId(''), false);
      assert.strictEqual(isValidProjectId(null), false);
      assert.strictEqual(isValidProjectId('abc'), false); // Too short
      assert.strictEqual(isValidProjectId('bad/slash'), false);
    });

    it('extracts project IDs from absolute and relative Google Flow URLs', () => {
      const fullUrl = 'https://flow.google.com/project/2c848cd9-1589-490c-b130-8eec99099b84';
      assert.strictEqual(extractProjectIdFromUrl(fullUrl), '2c848cd9-1589-490c-b130-8eec99099b84');

      const relativeUrl = '/project/da9b3f8f-98c0-4de2-975a-72e37b988fb1';
      assert.strictEqual(extractProjectIdFromUrl(relativeUrl), 'da9b3f8f-98c0-4de2-975a-72e37b988fb1');

      const queryUrl = 'https://flow.google.com/project/2c848cd9-1589-490c-b130-8eec99099b84?tab=canvas';
      assert.strictEqual(extractProjectIdFromUrl(queryUrl), '2c848cd9-1589-490c-b130-8eec99099b84');

      const homeUrl = 'https://flow.google.com/';
      assert.strictEqual(extractProjectIdFromUrl(homeUrl), null);

      const aboutUrl = 'https://labs.google/flow/about';
      assert.strictEqual(extractProjectIdFromUrl(aboutUrl), null);
    });

    it('builds canonical project URL from valid project ID', () => {
      const url = buildProjectUrl('2c848cd9-1589-490c-b130-8eec99099b84');
      assert.strictEqual(url, 'https://flow.google.com/project/2c848cd9-1589-490c-b130-8eec99099b84');
    });

    it('throws error when attempting to build project URL from invalid ID', () => {
      assert.throws(() => buildProjectUrl('invalid'), /Invalid Google Flow project ID/);
    });

    it('checks URL state and distinguishes login, project workspace, and home page', () => {
      const loginCheck = checkUrlState('https://accounts.google.com/signin/v2/identifier');
      assert.strictEqual(loginCheck.isLoginRequired, true);
      assert.strictEqual(loginCheck.isGoogleFlow, false);

      const homeCheck = checkUrlState('https://flow.google.com/');
      assert.strictEqual(homeCheck.isGoogleFlow, true);
      assert.strictEqual(homeCheck.isLoginRequired, false);

      const projCheck = checkProjectUrlState('https://flow.google.com/project/2c848cd9-1589-490c-b130-8eec99099b84');
      assert.strictEqual(projCheck.isGoogleFlow, true);
      assert.strictEqual(projCheck.isProjectWorkspace, true);
      assert.strictEqual(projCheck.projectId, '2c848cd9-1589-490c-b130-8eec99099b84');
    });
  });

  describe('2. Project Card Selectors & Invariants', () => {
    it('defines accessible project card selectors that do not depend on fragile indices', () => {
      assert.ok(Array.isArray(SELECTORS.PROJECT_CARD_LINKS));
      assert.ok(SELECTORS.PROJECT_CARD_LINKS.includes('a[aria-label="Open project"]'));
      assert.ok(SELECTORS.PROJECT_CARD_LINKS.some((s) => s.includes('/project/')));
    });

    it('defines workspace container readiness selectors', () => {
      assert.ok(Array.isArray(SELECTORS.WORKSPACE_CONTAINER));
      assert.ok(SELECTORS.WORKSPACE_CONTAINER.includes('div[aria-label="What do you want to create?"]'));
    });
  });

  describe('3. Database Persistence & User-Scoped Session Storage', () => {
    const testUserId = new mongoose.Types.ObjectId();

    it('persists activeProjectId, activeProjectName, and activeProjectUrl in GoogleFlowSession', async () => {
      const session = await GoogleFlowSession.create({
        userId: testUserId,
        status: 'connected',
        accountEmail: 'student@university.edu',
        activeProjectId: '2c848cd9-1589-490c-b130-8eec99099b84',
        activeProjectName: 'Nov 16, 10:03 pm',
        activeProjectUrl: 'https://flow.google.com/project/2c848cd9-1589-490c-b130-8eec99099b84',
      });

      assert.strictEqual(session.activeProjectId, '2c848cd9-1589-490c-b130-8eec99099b84');
      assert.strictEqual(session.activeProjectName, 'Nov 16, 10:03 pm');
      assert.strictEqual(session.activeProjectUrl, 'https://flow.google.com/project/2c848cd9-1589-490c-b130-8eec99099b84');

      const safe = session.toSafeJSON();
      assert.strictEqual(safe.activeProjectId, '2c848cd9-1589-490c-b130-8eec99099b84');
      assert.strictEqual(safe.activeProjectName, 'Nov 16, 10:03 pm');
      assert.strictEqual(safe.activeProjectUrl, 'https://flow.google.com/project/2c848cd9-1589-490c-b130-8eec99099b84');
      assert.strictEqual(safe.connected, true);
    });

    it('updates activeProjectId seamlessly for subsequent generation requests (Priority 3)', async () => {
      const updated = await GoogleFlowSession.findOneAndUpdate(
        { userId: testUserId },
        {
          activeProjectId: 'da9b3f8f-98c0-4de2-975a-72e37b988fb1',
          activeProjectName: 'Nov 16 - 16:45',
          activeProjectUrl: 'https://flow.google.com/project/da9b3f8f-98c0-4de2-975a-72e37b988fb1',
        },
        { new: true }
      );

      assert.strictEqual(updated.activeProjectId, 'da9b3f8f-98c0-4de2-975a-72e37b988fb1');
      assert.strictEqual(updated.activeProjectName, 'Nov 16 - 16:45');
    });

    it('strictly isolates project IDs between different users', async () => {
      const userBId = new mongoose.Types.ObjectId();
      const sessionB = await GoogleFlowSession.create({
        userId: userBId,
        status: 'connected',
        accountEmail: 'userb@university.edu',
        activeProjectId: 'user-b-project-99999',
      });

      const sessionA = await GoogleFlowSession.findOne({ userId: testUserId });
      assert.notStrictEqual(sessionA.activeProjectId, sessionB.activeProjectId);
      assert.strictEqual(sessionA.activeProjectId, 'da9b3f8f-98c0-4de2-975a-72e37b988fb1');
      assert.strictEqual(sessionB.activeProjectId, 'user-b-project-99999');
    });
  });
});
