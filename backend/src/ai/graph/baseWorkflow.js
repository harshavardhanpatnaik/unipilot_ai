import { StateGraph, START, END } from '@langchain/langgraph';
import { AcademicWorkflowAnnotation } from './workflowState.js';
import { normalizeAIError } from '../utils/aiErrorHandler.js';
import executionTracker from './executionTracker.js';
import logger from '../../utils/logger.js';
import AppError from '../../utils/AppError.js';

export { START, END };

/**
 * Base Workflow Builder for LangGraph.js
 *
 * Implements prompts/AI_AGENT_DESIGN.md §3, §4, §5:
 * - Managed node execution with latency tracking
 * - Safe state validation
 * - Conditional edge routing
 * - Unified error handling
 * - Tenancy-isolated execution tracking
 */
export class BaseWorkflow {
  /**
   * @param {string|object} options - Workflow name or configuration object
   * @param {object} [customAnnotation] - Optional override for workflow state annotation
   */
  constructor(options, customAnnotation = AcademicWorkflowAnnotation) {
    if (typeof options === 'object' && options !== null) {
      this.name = options.name || 'unipilot_workflow';
      this.timeoutMs = options.timeoutMs || 30000;
      this.annotation = options.annotation || customAnnotation;
    } else {
      this.name = options || 'unipilot_workflow';
      this.timeoutMs = 30000;
      this.annotation = customAnnotation;
    }

    this.graph = new StateGraph(this.annotation);
    this.compiledApp = null;
    this.nodes = new Set();
  }

  /**
   * Adds a node to the workflow with automatic execution tracking and error catching.
   * @param {string} name - Node name
   * @param {Function} handler - (state) => Promise<Partial<State>>
   */
  addNode(name, handler) {
    if (this.nodes.has(name)) {
      throw AppError.internal(`Node "${name}" is already registered in workflow "${this.name}".`);
    }
    this.nodes.add(name);

    // Wrap handler with latency and logging
    const wrappedHandler = async (state) => {
      // Short-circuit: if workflow is already marked failed, skip downstream node
      if (state.status === 'failed' || (Array.isArray(state.errors) && state.errors.length > 0)) {
        return {
          status: 'failed',
          currentStep: name,
        };
      }

      const startTime = Date.now();
      try {
        const update = await handler(state);
        const durationMs = Date.now() - startTime;

        const logEntry = {
          node: name,
          timestamp: new Date().toISOString(),
          durationMs,
          status: 'success',
        };

        if (state.sessionId) {
          executionTracker.recordStep(state.sessionId.toString(), name, { durationMs, status: 'success' });
        }

        return {
          ...update,
          currentStep: update?.currentStep || name,
          executionLogs: logEntry,
        };
      } catch (err) {
        const durationMs = Date.now() - startTime;
        const normalized = normalizeAIError(err, { workflow: this.name, node: name });

        const logEntry = {
          node: name,
          timestamp: new Date().toISOString(),
          durationMs,
          status: 'error',
          error: normalized.message,
        };

        if (state.sessionId) {
          executionTracker.recordStep(state.sessionId.toString(), name, {
            durationMs,
            status: 'error',
            error: normalized.message,
          });
        }

        return {
          errors: normalized.message,
          status: 'failed',
          executionLogs: logEntry,
        };
      }
    };

    this.graph.addNode(name, wrappedHandler);
    return this;
  }

  /**
   * Connects two nodes with a directed edge.
   * @param {string} from - Source node or START
   * @param {string} to - Target node or END
   */
  addEdge(from, to) {
    this.graph.addEdge(from, to);
    return this;
  }

  /**
   * Adds conditional edge routing from a node based on state values.
   * @param {string} from - Source node
   * @param {Function} conditionFn - (state) => string (target branch key)
   * @param {Record<string, string>} branchMapping - Map of branch keys to node names or END
   */
  addConditionalEdges(from, conditionFn, branchMapping) {
    this.graph.addConditionalEdges(from, conditionFn, branchMapping);
    return this;
  }

  /**
   * Alias for addConditionalEdges
   */
  addConditionalEdge(from, conditionFn, branchMapping) {
    return this.addConditionalEdges(from, conditionFn, branchMapping);
  }

  /**
   * Compiles the graph into an executable runnable.
   * @returns {any} Compiled LangGraph runnable
   */
  compile() {
    this.compiledApp = this.graph.compile();
    return this.compiledApp;
  }

  /**
   * Executes the compiled graph with an initial state.
   * @param {object} initialState
   * @returns {Promise<object>} Final execution state
   */
  async run(initialState) {
    if (!this.compiledApp) {
      this.compile();
    }

    const sessionId = initialState.sessionId
      ? initialState.sessionId.toString()
      : initialState.runId
      ? initialState.runId.toString()
      : null;
    const userId = initialState.userId ? initialState.userId.toString() : null;

    try {
      logger.info(`Starting workflow "${this.name}" execution (session: ${sessionId || 'unknown'})`);
      if (sessionId && userId) {
        executionTracker.startExecution(sessionId, userId, this.name);
      }

      const finalState = await this.compiledApp.invoke(initialState);

      const hasFailed =
        finalState.status === 'failed' || (Array.isArray(finalState.errors) && finalState.errors.length > 0);

      if (hasFailed) {
        const errorSummary = Array.isArray(finalState.errors)
          ? finalState.errors.join('; ')
          : typeof finalState.errors === 'string'
          ? finalState.errors
          : 'Workflow failed';

        logger.error(`Workflow "${this.name}" execution failed: ${errorSummary}`);
        if (sessionId && userId) {
          executionTracker.finishExecution(sessionId, userId, 'failed', { error: errorSummary });
        }
        return {
          ...finalState,
          status: 'failed',
        };
      }

      logger.info(`Workflow "${this.name}" execution completed successfully`);
      if (sessionId && userId) {
        executionTracker.finishExecution(sessionId, userId, 'completed');
      }
      return finalState;
    } catch (err) {
      logger.error(`Workflow "${this.name}" failed: ${err.message}`);
      if (sessionId && userId) {
        executionTracker.finishExecution(sessionId, userId, 'failed', { error: err.message });
      }
      throw normalizeAIError(err, { workflow: this.name });
    }
  }
}

export default BaseWorkflow;
