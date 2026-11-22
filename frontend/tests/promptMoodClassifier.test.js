import { describe, it } from 'node:test';
import assert from 'node:assert';
import { classifyPromptMood, MOOD_THEMES } from '../src/components/image/animation/promptMoodClassifier.js';

describe('Prompt-Responsive Semantic Mood Classifier Suite', () => {
  it('1. Classifies cosmic & deep space prompts accurately', () => {
    const p1 = 'Photorealistic image of moon surface';
    const mood1 = classifyPromptMood(p1);
    assert.strictEqual(mood1.id, 'cosmic');
    assert.ok(mood1.shaderColors.length >= 5);

    const p2 = 'An astronaut floating in front of an ethereal nebula';
    const mood2 = classifyPromptMood(p2);
    assert.strictEqual(mood2.id, 'cosmic');
  });

  it('2. Classifies divine, celestial & mythological prompts accurately', () => {
    const p1 = 'Lord Vishnu seated on Adishesha in a divine celestial environment';
    const mood1 = classifyPromptMood(p1);
    assert.strictEqual(mood1.id, 'divine');
    assert.ok(mood1.coreGlow.includes('254, 243, 199') || mood1.coreGlow.includes('rgba'));

    const p2 = 'An ancient sacred temple bathed in golden light';
    const mood2 = classifyPromptMood(p2);
    assert.strictEqual(mood2.id, 'divine');
  });

  it('3. Classifies nature & botanical prompts accurately', () => {
    const p1 = 'A beautiful lush green forest waterfall';
    const mood1 = classifyPromptMood(p1);
    assert.strictEqual(mood1.id, 'nature');
    assert.strictEqual(mood1.bgBase, '#021c16');

    const p2 = 'Sunlight filtering through vibrant autumn foliage and mountains';
    const mood2 = classifyPromptMood(p2);
    assert.strictEqual(mood2.id, 'nature');
  });

  it('4. Classifies architectural & cyber technology prompts accurately', () => {
    const p1 = 'Modern sustainable university library with glass facades';
    const mood1 = classifyPromptMood(p1);
    assert.strictEqual(mood1.id, 'architecture');

    const p2 = 'A glowing quantum computing processor circuit board';
    const mood2 = classifyPromptMood(p2);
    assert.strictEqual(mood2.id, 'architecture');
  });

  it('5. Classifies portrait & human studio prompts accurately', () => {
    const p1 = 'Cinematic studio portrait of a woman with dramatic lighting';
    const mood1 = classifyPromptMood(p1);
    assert.strictEqual(mood1.id, 'portrait');

    const p2 = 'Close-up character face looking towards the sunset';
    const mood2 = classifyPromptMood(p2);
    assert.strictEqual(mood2.id, 'portrait');
  });

  it('6. Safely falls back to universal academic AI theme for generic or empty prompts', () => {
    const emptyMood = classifyPromptMood('');
    assert.strictEqual(emptyMood.id, 'universal');

    const nullMood = classifyPromptMood(null);
    assert.strictEqual(nullMood.id, 'universal');

    const genericMood = classifyPromptMood('A random abstract concept 123');
    assert.strictEqual(genericMood.id, 'universal');
  });
});
