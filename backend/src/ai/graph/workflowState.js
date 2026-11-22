import { Annotation } from '@langchain/langgraph';

/**
 * Standard AI Workflow State Annotation
 *
 * Defines typed channels for LangGraph state management across both agents
 * as specified in prompts/AI_AGENT_DESIGN.md §3 & §4.
 */
export const AcademicWorkflowAnnotation = Annotation.Root({
  // Tenancy & Session identifiers
  userId: Annotation({
    reducer: (prev, next) => next || prev || '',
    default: () => '',
  }),
  sessionId: Annotation({
    reducer: (prev, next) => next || prev || '',
    default: () => '',
  }),
  subject: Annotation({
    reducer: (prev, next) => next || prev || '',
    default: () => '',
  }),

  // Workflow navigation
  currentStep: Annotation({
    reducer: (prev, next) => next || prev || 'INIT',
    default: () => 'INIT',
  }),
  status: Annotation({
    reducer: (prev, next) => next || prev || 'idle',
    default: () => 'idle', // 'idle' | 'running' | 'completed' | 'failed'
  }),

  // Document & Context Channels
  documents: Annotation({
    reducer: (prev, next) => (next ? next : prev),
    default: () => [],
  }),
  sourceContext: Annotation({
    reducer: (prev, next) => next || prev || '',
    default: () => '',
  }),

  // Deliverables & Structured Outputs
  structuredData: Annotation({
    reducer: (prev, next) => (next ? { ...prev, ...next } : prev),
    default: () => ({}),
  }),

  // Error and Execution Tracking
  errors: Annotation({
    reducer: (prev, next) => {
      if (!next) return prev;
      return Array.isArray(next) ? prev.concat(next) : prev.concat([next]);
    },
    default: () => [],
  }),
  retryCount: Annotation({
    reducer: (prev, next) => (typeof next === 'number' ? next : prev),
    default: () => 0,
  }),
  executionLogs: Annotation({
    reducer: (prev, next) => {
      if (!next) return prev;
      return Array.isArray(next) ? prev.concat(next) : prev.concat([next]);
    },
    default: () => [],
  }),
  metadata: Annotation({
    reducer: (prev, next) => (next ? { ...prev, ...next } : prev),
    default: () => ({}),
  }),
  urgency: Annotation({
    reducer: (prev, next) => next || prev || 'normal',
    default: () => 'normal',
  }),
});

export default AcademicWorkflowAnnotation;

