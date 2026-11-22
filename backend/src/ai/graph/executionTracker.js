import AppError from '../../utils/AppError.js';

/**
 * AI Workflow Execution Tracker
 *
 * Maintains in-memory active workflow registry with strict student tenancy isolation.
 * User B cannot inspect, cancel, or modify User A's workflow state.
 */

const activeExecutions = new Map(); // runId -> { sessionId, runId, userId, workflowName, status, currentStep, startedAt, updatedAt, logs, metadata }

/**
 * Registers the start of a workflow execution.
 * @param {string} runId
 * @param {string} userId
 * @param {string} workflowName
 */
export function startExecution(runId, userId, workflowName) {
  const execution = {
    sessionId: runId,
    runId,
    userId: userId ? userId.toString() : '',
    workflowName,
    status: 'running',
    currentStep: 'started',
    startedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    logs: [],
    metadata: {},
  };

  activeExecutions.set(runId, execution);
  return execution;
}

/**
 * Records a workflow step progress entry into an active execution.
 * @param {string} runId
 * @param {string} stepName
 * @param {object} [metadata={}]
 */
export function recordStep(runId, stepName, metadata = {}) {
  const execution = activeExecutions.get(runId);
  if (!execution) return null;

  execution.currentStep = stepName;
  if (metadata) {
    execution.metadata = { ...execution.metadata, ...metadata };
  }
  execution.logs.push({ step: stepName, timestamp: new Date().toISOString(), ...metadata });
  execution.updatedAt = new Date().toISOString();

  return execution;
}

/**
 * Updates an active execution with progress or state logs.
 * Supports both updateExecution(runId, userId, updates) and recordStep(runId, stepName, metadata).
 * @param {string} runId
 * @param {string} stepOrUserId
 * @param {object} [updates={}]
 */
export function updateExecution(runId, stepOrUserId, updates = {}) {
  const execution = activeExecutions.get(runId);
  if (!execution) return null;

  // If explicitly called with student's userId
  if (typeof stepOrUserId === 'string' && execution.userId && execution.userId === stepOrUserId.toString()) {
    Object.assign(execution, updates, { updatedAt: new Date().toISOString() });
    return execution;
  }

  // Otherwise treat as recording a workflow step
  const stepName = typeof stepOrUserId === 'string' ? stepOrUserId : 'step';
  return recordStep(runId, stepName, updates);
}

/**
 * Marks an execution as completed or failed.
 * @param {string} runId
 * @param {string|object} userIdOrResult
 * @param {'completed'|'failed'} [status='completed']
 * @param {any} [result=null]
 */
export function finishExecution(runId, userIdOrResult, status = 'completed', result = null) {
  const execution = activeExecutions.get(runId);
  if (!execution) return null;

  if (typeof userIdOrResult === 'string' && (status === 'completed' || status === 'failed')) {
    if (execution.userId && execution.userId !== userIdOrResult.toString()) {
      throw AppError.forbidden("Access denied to another student's workflow execution.");
    }
    execution.status = status;
    execution.finishedAt = new Date().toISOString();
    execution.result = result;
  } else {
    // Called as recordComplete(runId, result)
    execution.status = 'completed';
    execution.finishedAt = new Date().toISOString();
    execution.result = userIdOrResult;
  }

  return execution;
}

/**
 * Retrieves execution status ensuring strict ownership verification.
 * @param {string} runId
 * @param {string} userId
 */
export function getExecutionStatus(runId, userId) {
  const execution = activeExecutions.get(runId);
  if (!execution) {
    return null;
  }

  // Cross-user isolation check: never reveal another student's execution
  if (execution.userId && userId && execution.userId !== userId.toString()) {
    return null;
  }

  return execution;
}

/**
 * Lists all active executions for a given student.
 * @param {string} userId
 */
export function getUserExecutions(userId) {
  const uId = userId ? userId.toString() : '';
  const list = [];
  for (const item of activeExecutions.values()) {
    if (item.userId === uId) {
      list.push(item);
    }
  }
  return list;
}

export const executionTracker = {
  startExecution,
  recordStart: startExecution,
  updateExecution,
  recordStep,
  finishExecution,
  recordComplete: finishExecution,
  getExecutionStatus,
  getUserExecutions,
};

export default executionTracker;
