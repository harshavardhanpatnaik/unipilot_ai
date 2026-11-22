import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '..');

describe('Phase 7 Frontend Lecture-to-Learning Agent Suite', () => {
  it('1. Verifies lectureLearning.service.js exports all required session, media, workflow, and quiz methods', () => {
    const servicePath = path.join(frontendRoot, 'src', 'services', 'lectureLearning.service.js');
    assert.ok(fs.existsSync(servicePath), 'lectureLearning.service.js must exist');
    const content = fs.readFileSync(servicePath, 'utf-8');

    assert.ok(content.includes('export async function createSession'));
    assert.ok(content.includes('export async function getSessions'));
    assert.ok(content.includes('export async function getSession'));
    assert.ok(content.includes('export async function deleteSession'));
    assert.ok(content.includes('export async function uploadSessionMaterialFile'));
    assert.ok(content.includes('export async function uploadSessionMaterialText'));
    assert.ok(content.includes('export async function deleteSessionMaterial'));
    assert.ok(content.includes('export async function processSession'));
    assert.ok(content.includes('export async function getSessionDeliverables'));
    assert.ok(content.includes('export async function startSessionQuiz'));
    assert.ok(content.includes('export async function submitSessionQuiz'));
  });

  it('2. Verifies LectureToLearningPage.jsx contains all 6 workspace tabs', () => {
    const pagePath = path.join(frontendRoot, 'src', 'pages', 'LectureToLearningPage.jsx');
    assert.ok(fs.existsSync(pagePath), 'LectureToLearningPage.jsx must exist');
    const content = fs.readFileSync(pagePath, 'utf-8');

    assert.ok(content.includes("id: 'overview'"), 'Includes Overview tab');
    assert.ok(content.includes("id: 'notes'"), 'Includes Smart Notes tab');
    assert.ok(content.includes("id: 'flashcards'"), 'Includes Flashcards tab');
    assert.ok(content.includes("id: 'viva'"), 'Includes Viva tab');
    assert.ok(content.includes("id: 'assessment'"), 'Includes Assessment tab');
    assert.ok(content.includes("id: 'diagram'"), 'Includes Architecture Diagram tab');
  });

  it('3. Verifies LectureToLearningPage.jsx integrates full session CRUD, multi-format media uploads, and 15-node workflow', () => {
    const pagePath = path.join(frontendRoot, 'src', 'pages', 'LectureToLearningPage.jsx');
    const content = fs.readFileSync(pagePath, 'utf-8');

    // Service calls
    assert.ok(content.includes('lectureLearningService.getSessions'));
    assert.ok(content.includes('lectureLearningService.getSession'));
    assert.ok(content.includes('lectureLearningService.createSession'));
    assert.ok(content.includes('lectureLearningService.deleteSession'));
    assert.ok(content.includes('lectureLearningService.uploadSessionMaterialFile'));
    assert.ok(content.includes('lectureLearningService.uploadSessionMaterialText'));
    assert.ok(content.includes('lectureLearningService.deleteSessionMaterial'));
    assert.ok(content.includes('lectureLearningService.processSession'));
    assert.ok(content.includes('lectureLearningService.getSessionDeliverables'));
    assert.ok(content.includes('lectureLearningService.startSessionQuiz'));
    assert.ok(content.includes('lectureLearningService.submitSessionQuiz'));

    // Workflow progress indicators
    assert.ok(content.includes('Smart Notes'));
    assert.ok(content.includes('Flashcards'));
    assert.ok(content.includes('Viva Simulator'));
    assert.ok(content.includes('Mermaid'));
  });

  it('4. Verifies interactive workspace components (flashcard flipping, collapsible viva rubrics, quiz runner)', () => {
    const pagePath = path.join(frontendRoot, 'src', 'pages', 'LectureToLearningPage.jsx');
    const content = fs.readFileSync(pagePath, 'utf-8');

    // Flashcard flipping
    assert.ok(content.includes('isCardFlipped'), 'Tracks flashcard flip state');
    assert.ok(content.includes('currentCardIndex'), 'Tracks active flashcard index');

    // Viva collapsible answers & rubrics
    assert.ok(content.includes('expandedVivaIndex'), 'Tracks expanded viva question index');
    assert.ok(content.includes('scoringCriteria'), 'Renders oral viva rubrics');

    // Quiz runner
    assert.ok(content.includes('activeQuiz'), 'Tracks running assessment');
    assert.ok(content.includes('quizAnswers'), 'Tracks student MCQ selections');
    assert.ok(content.includes('evaluatedQuiz'), 'Displays diagnostic evaluation results');
  });

  it('5. Verifies strict security: no storage of credentials in localStorage or sessionStorage', () => {
    const pagePath = path.join(frontendRoot, 'src', 'pages', 'LectureToLearningPage.jsx');
    const pageContent = fs.readFileSync(pagePath, 'utf-8');
    assert.ok(!pageContent.includes('localStorage.setItem'), 'No localStorage in LectureToLearningPage');
    assert.ok(!pageContent.includes('sessionStorage.setItem'), 'No sessionStorage in LectureToLearningPage');

    const servicePath = path.join(frontendRoot, 'src', 'services', 'lectureLearning.service.js');
    const serviceContent = fs.readFileSync(servicePath, 'utf-8');
    assert.ok(!serviceContent.includes('localStorage.setItem'), 'No localStorage in lectureLearning.service.js');
    assert.ok(!serviceContent.includes('sessionStorage.setItem'), 'No sessionStorage in lectureLearning.service.js');
  });

  it('6. Verifies design system compliance: strictly zero green theme colors used', () => {
    const pagePath = path.join(frontendRoot, 'src', 'pages', 'LectureToLearningPage.jsx');
    const pageContent = fs.readFileSync(pagePath, 'utf-8');

    assert.ok(!pageContent.includes('bg-green-'), 'No bg-green-* classes allowed');
    assert.ok(!pageContent.includes('text-green-'), 'No text-green-* classes allowed');
    assert.ok(!pageContent.includes('border-green-'), 'No border-green-* classes allowed');
  });

  it('7. Verifies Alert.jsx supports danger variant and safely handles missing or unknown variants without throwing', () => {
    const alertPath = path.join(frontendRoot, 'src', 'components', 'ui', 'Alert.jsx');
    assert.ok(fs.existsSync(alertPath), 'Alert.jsx must exist');
    const content = fs.readFileSync(alertPath, 'utf-8');

    assert.ok(content.includes('styles.danger = styles.error'), 'danger variant must map to error style');
    assert.ok(content.includes('styles[normalizedVariant] || styles.error || styles.info'), 'Falls back safely on unknown variant');
    assert.ok(content.includes('style?.icon || AlertCircle'), 'Safely falls back to default icon to prevent cannot read properties of undefined');
  });

  it('8. Verifies LectureToLearningPage.jsx provides direct workflow retry action upon failure', () => {
    const pagePath = path.join(frontendRoot, 'src', 'pages', 'LectureToLearningPage.jsx');
    const content = fs.readFileSync(pagePath, 'utf-8');

    assert.ok(content.includes('Retry Workflow Execution'), 'Provides explicit workflow retry button');
    assert.ok(content.includes('handleRunWorkflow'), 'Wires retry button to execution handler');
  });

  it('9. Verifies api.js interceptor normalizes HTTP 400 and 500 error responses', () => {
    const apiPath = path.join(frontendRoot, 'src', 'services', 'api.js');
    assert.ok(fs.existsSync(apiPath), 'api.js must exist');
    const content = fs.readFileSync(apiPath, 'utf-8');

    assert.ok(content.includes('apiClient.interceptors.response.use'), 'Uses axios response interceptor');
    assert.ok(content.includes('error.response?.data?.error?.message'), 'Extracts backend error message');
    assert.ok(content.includes('error.response?.status || 500'), 'Captures HTTP status code');
  });

  it('10. Verifies Phase 6 Exam Rescue functionality remains untouched and intact', () => {
    const examRescuePath = path.join(frontendRoot, 'src', 'pages', 'ExamRescuePage.jsx');
    assert.ok(fs.existsSync(examRescuePath), 'ExamRescuePage.jsx must exist');
    const content = fs.readFileSync(examRescuePath, 'utf-8');

    assert.ok(content.includes('examRescueService.runAnalysis'));
    assert.ok(content.includes('examRescueService.getStudyPlan'));
    assert.ok(content.includes('examRescueService.generateQuiz'));
  });
});
