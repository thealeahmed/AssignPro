/**
 * Action Logger
 * Logs all chatbot actions for debugging, monitoring, and audit trail
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const logsDir = path.join(__dirname, '../../logs');

// Ensure logs directory exists
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

export const actionLogger = {
  /**
   * Get log file path for today
   */
  getLogFilePath: () => {
    const today = new Date().toISOString().split('T')[0];
    return path.join(logsDir, `chatbot-${today}.log`);
  },

  /**
   * Log an action
   */
  log: (action, status, details = {}, userId = null) => {
    const logEntry = {
      timestamp: new Date().toISOString(),
      action,
      status, // 'success', 'error', 'denied', 'validation_failed', etc.
      userId,
      details,
      environment: process.env.NODE_ENV || 'development'
    };

    // Write to file
    try {
      const logPath = actionLogger.getLogFilePath();
      const logLine = JSON.stringify(logEntry) + '\n';
      fs.appendFileSync(logPath, logLine);
    } catch (err) {
      console.error('Failed to write log:', err.message);
    }

    // Also log to console in development
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[${action}] ${status}:`, details);
    }

    return logEntry;
  },

  /**
   * Log intent classification
   */
  logIntent: (userMessage, detectedIntent, confidence, userId) => {
    return actionLogger.log('intent_detection', 'success', {
      message: userMessage.substring(0, 100),
      intent: detectedIntent,
      confidence
    }, userId);
  },

  /**
   * Log tool execution
   */
  logToolExecution: (toolName, params, result, userId) => {
    const status = result.success ? 'success' : 'error';
    return actionLogger.log(`tool_${toolName}`, status, {
      params: Object.keys(params),
      error: result.error,
      dataKeys: result.data ? Object.keys(result.data) : null
    }, userId);
  },

  /**
   * Log validation failure
   */
  logValidationFailure: (validator, errors, userId) => {
    return actionLogger.log(`validation_${validator}`, 'validation_failed', {
      errorCount: errors.length,
      errors
    }, userId);
  },

  /**
   * Log permission denial
   */
  logPermissionDenial: (action, reason, userId) => {
    return actionLogger.log(`denied_${action}`, 'denied', {
      reason
    }, userId);
  },

  /**
   * Log hallucination attempt detected
   */
  logHallucination: (hallucType, details, userId) => {
    return actionLogger.log(`hallucination_${hallucType}`, 'blocked', details, userId);
  },

  /**
   * Log API error
   */
  logApiError: (endpoint, errorMessage, userId) => {
    return actionLogger.log(`api_error_${endpoint}`, 'error', {
      error: errorMessage
    }, userId);
  },

  /**
   * Get logs for analysis
   */
  getLogs: (days = 1) => {
    const logs = [];
    for (let i = 0; i < days; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const logPath = path.join(logsDir, `chatbot-${dateStr}.log`);

      if (fs.existsSync(logPath)) {
        const content = fs.readFileSync(logPath, 'utf8');
        const lines = content.trim().split('\n');
        lines.forEach(line => {
          if (line) {
            try {
              logs.push(JSON.parse(line));
            } catch (e) {
              // Skip malformed lines
            }
          }
        });
      }
    }
    return logs;
  },

  /**
   * Analyze logs for insights
   */
  analyze: (logs = null) => {
    const logsToAnalyze = logs || actionLogger.getLogs(1);
    const analysis = {
      totalActions: logsToAnalyze.length,
      byStatus: {},
      byAction: {},
      errors: [],
      deniedActions: [],
      hallucinations: []
    };

    for (const log of logsToAnalyze) {
      // Count by status
      analysis.byStatus[log.status] = (analysis.byStatus[log.status] || 0) + 1;

      // Count by action
      analysis.byAction[log.action] = (analysis.byAction[log.action] || 0) + 1;

      // Collect errors
      if (log.status === 'error') {
        analysis.errors.push({ action: log.action, details: log.details });
      }

      // Collect denials
      if (log.status === 'denied') {
        analysis.deniedActions.push({ action: log.action, details: log.details });
      }

      // Collect hallucinations
      if (log.action.startsWith('hallucination_')) {
        analysis.hallucinations.push(log);
      }
    }

    return analysis;
  }
};

export default actionLogger;
