/**
 * Config.gs
 * Configuration constants and sheet names for PIXL Lab Project Management System
 */

// Sheet Names - These must match exactly
const SHEETS = {
  CONFIG: 'Config',
  USERS: 'Users',
  PROJECTS: 'Projects',
  TASKS: 'Tasks',
  COMMENTS: 'Comments',
  ATTACHMENTS: 'Attachments',
  MILESTONES: 'Milestones',
  DELIVERABLES: 'Deliverables',
  SESSIONS: 'Sessions',
  EQUIPMENT: 'Equipment',
  CHECKOUTS: 'Checkouts',
  INTAKES: 'Intakes',
  TEMPLATES: 'Templates',
  WIKI: 'Wiki',
  NOTIFICATIONS: 'Notifications',
  AUDIT_LOG: 'AuditLog',
  PROJECT_MEMBERS: 'ProjectMembers'
};

// Configuration Keys
const CONFIG_KEYS = {
  APP_NAME: 'APP_NAME',
  ADMIN_EMAILS: 'ADMIN_EMAILS',
  NOTIFICATION_ENABLED: 'NOTIFICATION_ENABLED',
  DAILY_DIGEST_TIME: 'DAILY_DIGEST_TIME',
  PROJECT_STATUSES: 'PROJECT_STATUSES',
  TASK_STATUSES: 'TASK_STATUSES',
  INTAKE_STATUSES: 'INTAKE_STATUSES',
  DELIVERABLE_STATUSES: 'DELIVERABLE_STATUSES',
  SESSION_STATUSES: 'SESSION_STATUSES',
  EQUIPMENT_STATUSES: 'EQUIPMENT_STATUSES'
};

// Default Status Values
const DEFAULT_STATUSES = {
  PROJECT: ['Planning', 'Active', 'On Hold', 'Completed', 'Archived'],
  TASK: ['To Do', 'In Progress', 'In Review', 'Done', 'Blocked'],
  INTAKE: ['Submitted', 'Triaged', 'Scheduled', 'In Progress', 'Done', 'Rejected'],
  DELIVERABLE: ['Not Started', 'In Progress', 'Review', 'Submitted', 'Complete'],
  SESSION: ['Scheduled', 'Prep', 'In Progress', 'Complete', 'Cancelled'],
  EQUIPMENT: ['Available', 'Checked Out', 'Maintenance', 'Retired']
};

// Role Constants
const ROLES = {
  PI: 'PI',
  LAB_MANAGER: 'Lab Manager',
  PROJECT_LEAD: 'Project Lead',
  RA: 'RA',
  GUEST: 'Guest'
};

// Priority Levels
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

// Risk Levels
const RISK_LEVELS = ['None', 'Low', 'Medium', 'High'];

// Entity Types for polymorphic relationships
const ENTITY_TYPES = {
  PROJECT: 'Project',
  TASK: 'Task',
  INTAKE: 'Intake',
  SESSION: 'Session',
  DELIVERABLE: 'Deliverable',
  WIKI: 'Wiki',
  COMMENT: 'Comment'
};

// Audit Actions
const AUDIT_ACTIONS = {
  CREATE: 'CREATE',
  UPDATE: 'UPDATE',
  DELETE: 'DELETE'
};

// Notification Types
const NOTIFICATION_TYPES = {
  TASK_DUE: 'TaskDue',
  MENTION: 'Mention',
  PROJECT_UPDATE: 'ProjectUpdate',
  DIGEST_DAILY: 'DigestDaily',
  DIGEST_WEEKLY: 'DigestWeekly',
  TASK_ASSIGNED: 'TaskAssigned',
  TASK_BLOCKED: 'TaskBlocked',
  SESSION_REMINDER: 'SessionReminder'
};

// Form Types for Intakes
const INTAKE_FORM_TYPES = [
  'Task Request',
  'Equipment Issue',
  'Participant Scheduling',
  'IRB Change',
  'Analysis Request',
  'Publication Support'
];

// Deliverable Types
const DELIVERABLE_TYPES = ['Grant', 'Report', 'Poster', 'Manuscript', 'Presentation', 'Other'];

// Cache Keys and Timeouts
const CACHE = {
  USER_KEY_PREFIX: 'user_',
  CONFIG_KEY: 'app_config',
  TIMEOUT: 600 // 10 minutes
};

// Lock Timeouts (milliseconds)
const LOCK_TIMEOUT = 30000; // 30 seconds

// Batch Operation Sizes
const BATCH_SIZE = 1000;

/**
 * Get the active spreadsheet
 * @returns {Spreadsheet}
 */
function getSpreadsheet() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

/**
 * Get a sheet by name
 * @param {string} sheetName
 * @returns {Sheet}
 */
function getSheet(sheetName) {
  const ss = getSpreadsheet();
  let sheet = ss.getSheetByName(sheetName);

  if (!sheet) {
    throw new Error(`Sheet not found: ${sheetName}`);
  }

  return sheet;
}

/**
 * Get configuration value
 * @param {string} key
 * @returns {string|null}
 */
function getConfig(key) {
  try {
    const cache = CacheService.getScriptCache();
    const cached = cache.get(CACHE.CONFIG_KEY);

    if (cached) {
      const config = JSON.parse(cached);
      return config[key] || null;
    }

    const sheet = getSheet(SHEETS.CONFIG);
    const data = sheet.getDataRange().getValues();
    const config = {};

    for (let i = 1; i < data.length; i++) {
      const [configKey, value] = data[i];
      if (configKey) {
        config[configKey] = value;
      }
    }

    cache.put(CACHE.CONFIG_KEY, JSON.stringify(config), CACHE.TIMEOUT);
    return config[key] || null;
  } catch (error) {
    Logger.log(`Error getting config ${key}: ${error.message}`);
    return null;
  }
}

/**
 * Set configuration value
 * @param {string} key
 * @param {string} value
 * @param {string} category
 * @param {string} description
 */
function setConfig(key, value, category = 'config', description = '') {
  const sheet = getSheet(SHEETS.CONFIG);
  const data = sheet.getDataRange().getValues();

  // Find existing key
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === key) {
      sheet.getRange(i + 1, 2).setValue(value);
      sheet.getRange(i + 1, 5).setValue(new Date());

      // Clear cache
      CacheService.getScriptCache().remove(CACHE.CONFIG_KEY);
      return;
    }
  }

  // Add new config
  sheet.appendRow([key, value, category, description, new Date()]);
  CacheService.getScriptCache().remove(CACHE.CONFIG_KEY);
}
