import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '..');

describe('Phase 6 Frontend Exam Rescue Agent Integration Suite', () => {
  it('1. Verifies subject.service.js exports all required CRUD methods', () => {
    const servicePath = path.join(frontendRoot, 'src', 'services', 'subject.service.js');
    assert.ok(fs.existsSync(servicePath), 'subject.service.js must exist');
    const content = fs.readFileSync(servicePath, 'utf-8');

    assert.ok(content.includes('export async function getSubjects'));
    assert.ok(content.includes('export async function getSubject'));
    assert.ok(content.includes('export async function createSubject'));
    assert.ok(content.includes('export async function updateSubject'));
    assert.ok(content.includes('export async function deleteSubject'));
  });

  it('2. Verifies material.service.js exports document upload and retrieval methods', () => {
    const servicePath = path.join(frontendRoot, 'src', 'services', 'material.service.js');
    assert.ok(fs.existsSync(servicePath), 'material.service.js must exist');
    const content = fs.readFileSync(servicePath, 'utf-8');

    assert.ok(content.includes('export async function uploadMaterialFile'));
    assert.ok(content.includes('export async function uploadMaterialText'));
    assert.ok(content.includes('export async function getMaterials'));
    assert.ok(content.includes('export async function deleteMaterial'));
  });

  it('3. Verifies examRescue.service.js exports all workflow, plan, and quiz methods', () => {
    const servicePath = path.join(frontendRoot, 'src', 'services', 'examRescue.service.js');
    assert.ok(fs.existsSync(servicePath), 'examRescue.service.js must exist');
    const content = fs.readFileSync(servicePath, 'utf-8');

    assert.ok(content.includes('export async function runAnalysis'));
    assert.ok(content.includes('export async function getStudyPlan'));
    assert.ok(content.includes('export async function updateTopicProgress'));
    assert.ok(content.includes('export async function updateScheduleProgress'));
    assert.ok(content.includes('export async function generateQuiz'));
    assert.ok(content.includes('export async function submitQuiz'));
    assert.ok(content.includes('export async function getQuiz'));
    assert.ok(content.includes('export async function getQuizzesBySubject'));
  });

  it('4. Verifies SubjectsPage.jsx provides course creation, deletion, and workspace navigation', () => {
    const pagePath = path.join(frontendRoot, 'src', 'pages', 'SubjectsPage.jsx');
    assert.ok(fs.existsSync(pagePath), 'SubjectsPage.jsx must exist');
    const content = fs.readFileSync(pagePath, 'utf-8');

    assert.ok(content.includes('subjectService.getSubjects'), 'Loads subjects via API');
    assert.ok(content.includes('subjectService.createSubject'), 'Creates subject via API');
    assert.ok(content.includes('subjectService.deleteSubject'), 'Deletes subject via API');
    assert.ok(content.includes('/exam-rescue?subjectId='), 'Navigates to Exam Rescue with subjectId');
  });

  it('5. Verifies ExamRescuePage.jsx integrates 5 workspace views and LangGraph workflow', () => {
    const pagePath = path.join(frontendRoot, 'src', 'pages', 'ExamRescuePage.jsx');
    assert.ok(fs.existsSync(pagePath), 'ExamRescuePage.jsx must exist');
    const content = fs.readFileSync(pagePath, 'utf-8');

    // 5 Workspace tabs
    assert.ok(content.includes("id: 'overview'"));
    assert.ok(content.includes("id: 'syllabus'"));
    assert.ok(content.includes("id: 'topics'"));
    assert.ok(content.includes("id: 'timetable'"));
    assert.ok(content.includes("id: 'assessment'"));

    // Services integration
    assert.ok(content.includes('examRescueService.runAnalysis'));
    assert.ok(content.includes('examRescueService.getStudyPlan'));
    assert.ok(content.includes('examRescueService.updateTopicProgress'));
    assert.ok(content.includes('examRescueService.updateScheduleProgress'));
    assert.ok(content.includes('examRescueService.generateQuiz'));
    assert.ok(content.includes('examRescueService.submitQuiz'));
    assert.ok(content.includes('materialService.uploadMaterialFile'));

    // Verification of evidence grounding UI and weak topic indicators
    assert.ok(content.includes('frequencyCount'));
    assert.ok(content.includes('evidenceReferences'));
    assert.ok(content.includes('weakTopics'));
    assert.ok(content.includes('revisionRecommendations'));
  });

  it('6. Verifies strict security: no storage of credentials in localStorage or sessionStorage', () => {
    const pagePath = path.join(frontendRoot, 'src', 'pages', 'ExamRescuePage.jsx');
    const pageContent = fs.readFileSync(pagePath, 'utf-8');
    assert.ok(!pageContent.includes('localStorage.setItem'), 'No localStorage in ExamRescuePage');
    assert.ok(!pageContent.includes('sessionStorage.setItem'), 'No sessionStorage in ExamRescuePage');

    const servicePath = path.join(frontendRoot, 'src', 'services', 'examRescue.service.js');
    const serviceContent = fs.readFileSync(servicePath, 'utf-8');
    assert.ok(!serviceContent.includes('localStorage.setItem'), 'No localStorage in examRescue.service.js');
  });
});

