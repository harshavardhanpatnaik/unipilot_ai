process.env.NODE_ENV = 'test';

import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert';
import request from 'supertest';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { MongoMemoryServer } from 'mongodb-memory-server';

if (!process.env.MONGOMS_SYSTEM_BINARY) {
  process.env.MONGOMS_SYSTEM_BINARY = 'C:\\Program Files\\MongoDB\\Server\\8.3\\bin\\mongod.exe';
}

import app from '../src/app.js';
import User from '../src/models/user.model.js';
import ImageJob from '../src/models/imageJob.model.js';
import GoogleFlowSession from '../src/models/googleFlowSession.model.js';
import {
  validateGenerationParams,
  SUPPORTED_MODELS,
  SUPPORTED_ASPECT_RATIOS,
  SUPPORTED_IMAGE_COUNTS,
} from '../src/services/image/googleFlowImageGeneration.service.js';
import {
  validateImageMagicBytes,
  saveGeneratedImage,
  getStoredImage,
  isPathSafe,
  getUserImageDir,
} from '../src/services/image/imageStorage.service.js';
import {
  assertNotPlaceholder,
  processDownloadedImageFile,
  processImageBuffer,
} from '../src/services/image/googleFlowDownload.service.js';
import { checkUrlState } from '../src/services/image/googleFlowProject.service.js';
import * as googleFlowAutomationService from '../src/services/image/googleFlowAutomation.service.js';

let mongoServer;

describe('Phase 4: Google Flow Image Generation Automation & Delivery Suite', () => {
  let userAId;
  let userBId;
  let userACookie;
  let userBCookie;

  const userA = {
    name: 'Marie Curie',
    email: 'marie.curie@flow.edu',
    password: 'Password123#Marie',
  };

  const userB = {
    name: 'Albert Einstein',
    email: 'albert.einstein@flow.edu',
    password: 'Password123#Albert',
  };

  // Helper to build a valid fake PNG buffer (> 1KB) with PNG magic bytes
  function createValidPngBuffer(size = 2048) {
    const buf = Buffer.alloc(size);
    // PNG Header: 89 50 4E 47 0D 0A 1A 0A
    buf[0] = 0x89;
    buf[1] = 0x50;
    buf[2] = 0x4e;
    buf[3] = 0x47;
    buf[4] = 0x0d;
    buf[5] = 0x0a;
    buf[6] = 0x1a;
    buf[7] = 0x0a;
    return buf;
  }

  // Helper to build a valid fake JPEG buffer (> 1KB)
  function createValidJpegBuffer(size = 2048) {
    const buf = Buffer.alloc(size);
    // JPEG Header: FF D8 FF
    buf[0] = 0xff;
    buf[1] = 0xd8;
    buf[2] = 0xff;
    return buf;
  }

  // Helper to build a valid fake WebP buffer (> 1KB)
  function createValidWebpBuffer(size = 2048) {
    const buf = Buffer.alloc(size);
    // RIFF .... WEBP
    buf.write('RIFF', 0);
    buf.write('WEBP', 8);
    return buf;
  }

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);

    // Register User A
    const resA = await request(app).post('/api/v1/auth/register').send(userA);
    assert.strictEqual(resA.status, 201);
    userAId = resA.body.data.user.id;
    userACookie = resA.headers['set-cookie'];

    // Register User B
    const resB = await request(app).post('/api/v1/auth/register').send(userB);
    assert.strictEqual(resB.status, 201);
    userBId = resB.body.data.user.id;
    userBCookie = resB.headers['set-cookie'];
  });

  after(async () => {
    googleFlowAutomationService.terminateAllProcesses();
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  describe('1. Model & Schema Validation', () => {
    it('creates an ImageJob with default Phase 4 attributes', async () => {
      const job = await ImageJob.create({
        userId: userAId,
        prompt: 'Diagram of a DNA double helix',
      });

      assert.strictEqual(job.status, 'preparing');
      assert.strictEqual(job.model, 'Nano Banana Pro');
      assert.strictEqual(job.aspectRatio, '16:9');
      assert.strictEqual(job.imageCount, 1);
      assert.strictEqual(job.mode, 'image');
      assert.strictEqual(job.agent, false);
      assert.strictEqual(job.provider, 'google_flow');
      assert.deepStrictEqual(job.images, []);
      assert.deepStrictEqual(job.logs, []);
    });

    it('supports all 11 required lifecycle states', async () => {
      const states = [
        'ready',
        'preparing',
        'opening_flow',
        'configuring',
        'submitting_prompt',
        'generating',
        'downloading',
        'saving_result',
        'completed',
        'failed',
        'cancelled',
      ];

      for (const st of states) {
        const job = await ImageJob.create({
          userId: userAId,
          prompt: `Testing state ${st}`,
          status: st,
        });
        assert.strictEqual(job.status, st);
      }
    });

    it('rejects prompts exceeding 1000 characters', async () => {
      const longPrompt = 'a'.repeat(1001);
      await assert.rejects(async () => {
        await ImageJob.create({
          userId: userAId,
          prompt: longPrompt,
        });
      }, /Prompt cannot exceed 1000 characters/);
    });
  });

  describe('2. Parameter & UI Validation Service', () => {
    it('validates supported models, aspect ratios, and counts correctly', () => {
      const valid = validateGenerationParams({
        prompt: 'Quantum superposition visualization',
        model: 'Nano Banana 2 Lite',
        aspectRatio: '1:1',
        imageCount: 2,
      });

      assert.strictEqual(valid.prompt, 'Quantum superposition visualization');
      assert.strictEqual(valid.model, 'Nano Banana 2 Lite');
      assert.strictEqual(valid.aspectRatio, '1:1');
      assert.strictEqual(valid.imageCount, 2);
      assert.strictEqual(valid.mode, 'image');
      assert.strictEqual(valid.agent, false);
    });

    it('rejects empty or whitespace-only prompts', () => {
      assert.throws(() => {
        validateGenerationParams({ prompt: '   ' });
      }, /A non-empty image prompt is required/);
    });

    it('rejects unsupported models', () => {
      assert.throws(() => {
        validateGenerationParams({
          prompt: 'Valid prompt',
          model: 'Unsupported Super Model 9000',
        });
      }, /Unsupported model/);
    });

    it('rejects unsupported aspect ratios', () => {
      assert.throws(() => {
        validateGenerationParams({
          prompt: 'Valid prompt',
          aspectRatio: '21:9',
        });
      }, /Unsupported aspect ratio/);
    });

    it('rejects unsupported image counts', () => {
      assert.throws(() => {
        validateGenerationParams({
          prompt: 'Valid prompt',
          imageCount: 10,
        });
      }, /Unsupported image count/);
    });
  });

  describe('3. Image Storage, Magic Byte Checking & Path Security', () => {
    it('identifies genuine PNG, JPEG, and WebP magic numbers', () => {
      const pngBuf = createValidPngBuffer();
      const jpegBuf = createValidJpegBuffer();
      const webpBuf = createValidWebpBuffer();
      const corruptBuf = Buffer.from('NOT AN IMAGE FILE HEADER DATA');

      assert.strictEqual(validateImageMagicBytes(pngBuf).valid, true);
      assert.strictEqual(validateImageMagicBytes(pngBuf).format, 'png');

      assert.strictEqual(validateImageMagicBytes(jpegBuf).valid, true);
      assert.strictEqual(validateImageMagicBytes(jpegBuf).format, 'jpeg');

      assert.strictEqual(validateImageMagicBytes(webpBuf).valid, true);
      assert.strictEqual(validateImageMagicBytes(webpBuf).format, 'webp');

      assert.strictEqual(validateImageMagicBytes(corruptBuf).valid, false);
    });

    it('rejects buffers smaller than 1KB', async () => {
      const tinyBuf = Buffer.alloc(500);
      tinyBuf[0] = 0x89;
      tinyBuf[1] = 0x50;
      tinyBuf[2] = 0x4e;
      tinyBuf[3] = 0x47;

      await assert.rejects(async () => {
        await saveGeneratedImage(userAId, tinyBuf);
      }, /file smaller than 1KB/);
    });

    it('detects and prevents directory traversal attacks', () => {
      const maliciousPath = path.join(getUserImageDir(userAId), '..', '..', 'secrets.txt');
      assert.strictEqual(isPathSafe(userAId, maliciousPath), false);
    });

    it('saves valid image buffer to student-isolated storage and retrieves it', async () => {
      const pngBuf = createValidPngBuffer(4096);
      const saved = await saveGeneratedImage(userAId, pngBuf, { jobId: 'testjob123' });

      assert.ok(saved.filename.startsWith('testjob123_'));
      assert.strictEqual(saved.mimeType, 'image/png');
      assert.strictEqual(saved.fileSize, 4096);
      assert.ok(fs.existsSync(saved.localPath));

      const retrieved = await getStoredImage(userAId, saved.filename);
      assert.strictEqual(retrieved.fileSize, 4096);
      assert.strictEqual(retrieved.mimeType, 'image/png');
    });
  });

  describe('4. Download & Placeholder Guards', () => {
    it('rejects mock and placeholder URLs', () => {
      assert.throws(() => {
        assertNotPlaceholder('https://images.unsplash.com/photo-12345');
      }, /detected forbidden placeholder or mock source/);

      assert.throws(() => {
        assertNotPlaceholder('data:image/svg+xml;utf8,<svg>placeholder</svg>');
      }, /detected forbidden placeholder or mock source/);

      // Does not throw on valid paths
      assert.doesNotThrow(() => {
        assertNotPlaceholder('gen_1700000000_output.png');
      });
    });

    it('validates and ingests downloaded temporary image files', async () => {
      const tempFile = path.join(os.tmpdir(), `temp_img_${Date.now()}.png`);
      fs.writeFileSync(tempFile, createValidPngBuffer(3000));

      const processed = await processDownloadedImageFile(userAId, tempFile, { jobId: 'dl_job_1' });
      assert.strictEqual(processed.mimeType, 'image/png');
      assert.strictEqual(processed.fileSize, 3000);
      assert.strictEqual(fs.existsSync(tempFile), false, 'Temporary download file must be cleaned up');
    });
  });

  describe('5. Project Navigation & URL Detection', () => {
    it('detects Google Flow vs Login Redirect URLs correctly', () => {
      assert.deepStrictEqual(checkUrlState('https://flow.google.com/studio'), {
        isGoogleFlow: true,
        isLoginRequired: false,
      });

      assert.deepStrictEqual(checkUrlState('https://accounts.google.com/ServiceLogin?flowEntry=...'), {
        isGoogleFlow: false,
        isLoginRequired: true,
      });

      assert.deepStrictEqual(checkUrlState('https://example.com/other'), {
        isGoogleFlow: false,
        isLoginRequired: false,
      });
    });
  });

  describe('6. Pre-flight Session Guards & Concurrency Limits', () => {
    it('rejects generation if Google Flow session is not connected', async () => {
      // Ensure User B has no connected session
      await GoogleFlowSession.deleteMany({ userId: userBId });

      await assert.rejects(async () => {
        await googleFlowAutomationService.createImageJob(userBId, {
          prompt: 'Illustration of mitochondria',
        });
      }, /Google Flow account is not connected/);
    });

    it('enforces single-job concurrency per student to prevent profile lock collisions', async () => {
      // Connect User A session in DB
      await GoogleFlowSession.findOneAndUpdate(
        { userId: userAId },
        {
          userId: userAId,
          status: 'connected',
          accountEmail: 'marie.curie@flow.edu',
        },
        { upsert: true }
      );

      // Create an existing active job
      const activeJob = await ImageJob.create({
        userId: userAId,
        prompt: 'Active in progress generation',
        status: 'generating',
      });

      // Attempt to launch another job while first is still generating
      await assert.rejects(async () => {
        await googleFlowAutomationService.createImageJob(userAId, {
          prompt: 'Second concurrent request',
        });
      }, /An image generation job is already in progress/);

      // Cleanup
      await ImageJob.deleteOne({ _id: activeJob._id });
    });
  });

  describe('7. API Endpoints, Ownership & Multi-Tenant Security', () => {
    let jobA;

    beforeEach(async () => {
      // Ensure connected sessions
      await GoogleFlowSession.findOneAndUpdate(
        { userId: userAId },
        { userId: userAId, status: 'connected', accountEmail: 'marie.curie@flow.edu' },
        { upsert: true }
      );
      await GoogleFlowSession.findOneAndUpdate(
        { userId: userBId },
        { userId: userBId, status: 'connected', accountEmail: 'albert.einstein@flow.edu' },
        { upsert: true }
      );

      // Clean jobs
      await ImageJob.deleteMany({});

      // Create a completed job for User A with a real test PNG
      const pngBuf = createValidPngBuffer(2048);
      const saved = await saveGeneratedImage(userAId, pngBuf, { jobId: 'jobA' });

      jobA = await ImageJob.create({
        userId: userAId,
        prompt: 'Periodic table of elements visualization',
        model: 'Nano Banana Pro',
        aspectRatio: '16:9',
        status: 'completed',
        images: [
          {
            imageId: 'img_jobA_1',
            filename: saved.filename,
            localPath: saved.localPath,
            url: `/api/v1/image-jobs/jobA/image/0`,
            fileSize: saved.fileSize,
            mimeType: saved.mimeType,
          },
        ],
        logs: [
          { status: 'preparing', message: 'Job initialized' },
          { status: 'completed', message: 'Job finished' },
        ],
      });
    });

    it('POST /api/v1/image-jobs creates a job and returns 201', async () => {
      const res = await request(app)
        .post('/api/v1/image-jobs')
        .set('Cookie', userACookie)
        .send({
          prompt: 'Illustration of radioactive decay alpha particles',
          model: 'Nano Banana Pro',
          aspectRatio: '16:9',
          imageCount: 1,
        });

      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.data.prompt, 'Illustration of radioactive decay alpha particles');
      assert.strictEqual(res.body.data.status, 'preparing');
    });

    it('GET /api/v1/image-jobs lists recent jobs for authenticated student', async () => {
      const res = await request(app)
        .get('/api/v1/image-jobs')
        .set('Cookie', userACookie);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.ok(Array.isArray(res.body.data));
      assert.ok(res.body.data.length >= 1);
      assert.strictEqual(res.body.data[0]._id.toString(), jobA._id.toString());
    });

    it('GET /api/v1/image-jobs/:id retrieves status, metadata and progress logs', async () => {
      const res = await request(app)
        .get(`/api/v1/image-jobs/${jobA._id}`)
        .set('Cookie', userACookie);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.data.status, 'completed');
      assert.strictEqual(res.body.data.logs.length, 2);
      assert.strictEqual(res.body.data.images.length, 1);
    });

    it('GET /api/v1/image-jobs/:id streams authenticated image binary with proper headers', async () => {
      const res = await request(app)
        .get(`/api/v1/image-jobs/${jobA._id}/image/0`)
        .set('Cookie', userACookie);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.headers['content-type'], 'image/png');
      assert.ok(res.headers['content-disposition'].includes('inline; filename='));
      assert.strictEqual(res.body.length, 2048);
    });

    it('POST /api/v1/image-jobs/:id/cancel cancels an in-progress job', async () => {
      const activeJob = await ImageJob.create({
        userId: userAId,
        prompt: 'To be cancelled',
        status: 'generating',
      });

      const res = await request(app)
        .post(`/api/v1/image-jobs/${activeJob._id}/cancel`)
        .set('Cookie', userACookie);

      assert.strictEqual(res.status, 200);
      const updated = await ImageJob.findById(activeJob._id);
      assert.strictEqual(updated.status, 'cancelled');
    });

    it('ENFORCES TENANT ISOLATION: User B cannot access User A image job metadata', async () => {
      const res = await request(app)
        .get(`/api/v1/image-jobs/${jobA._id}`)
        .set('Cookie', userBCookie);

      assert.strictEqual(res.status, 404);
      assert.strictEqual(res.body.success, false);
    });

    it('ENFORCES TENANT ISOLATION: User B cannot stream or download User A image binary', async () => {
      const res = await request(app)
        .get(`/api/v1/image-jobs/${jobA._id}/image/0`)
        .set('Cookie', userBCookie);

      assert.strictEqual(res.status, 404);
    });

    it('ENFORCES TENANT ISOLATION: User B cannot cancel User A image job', async () => {
      const res = await request(app)
        .post(`/api/v1/image-jobs/${jobA._id}/cancel`)
        .set('Cookie', userBCookie);

      assert.strictEqual(res.status, 404);
      // Status remains completed
      const check = await ImageJob.findById(jobA._id);
      assert.strictEqual(check.status, 'completed');
    });
  });
});
