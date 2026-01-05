/**
 * AuditLog.gs
 * Audit logging service for PIXL Lab Project Management System
 */

/**
 * Log an action to the audit log
 * @param {string} action - CREATE, UPDATE, DELETE
 * @param {string} entityType - Project, Task, etc.
 * @param {string} entityID
 * @param {string} fieldName - Field that changed (for UPDATE)
 * @param {string} oldValue - Previous value (for UPDATE)
 * @param {string} newValue - New value (for UPDATE/CREATE)
 */
function logAction(action, entityType, entityID, fieldName = '', oldValue = '', newValue = '') {
  try {
    const user = getCurrentUser();
    const logID = generateUUID();
    const timestamp = new Date();

    // Get client IP (not reliably available in Apps Script, use placeholder)
    const ipAddress = '';

    const logEntry = [
      logID,
      timestamp,
      user.userID || user.email,
      action,
      entityType,
      entityID,
      fieldName,
      String(oldValue),
      String(newValue),
      ipAddress
    ];

    appendRows(SHEETS.AUDIT_LOG, [logEntry]);
  } catch (error) {
    Logger.log(`Error logging action: ${error.message}`);
    // Don't throw - logging failures shouldn't break operations
  }
}

/**
 * Get audit log for an entity
 * @param {string} entityType
 * @param {string} entityID
 * @param {number} limit - Max records to return
 * @returns {Array}
 */
function getAuditLog(entityType, entityID, limit = 50) {
  const data = batchGetSheetData(SHEETS.AUDIT_LOG);
  const logs = [];

  for (let i = data.length - 1; i >= 1; i--) { // Start from end (most recent)
    const [logID, timestamp, userID, action, logEntityType, logEntityID, fieldName, oldValue, newValue, ipAddress] = data[i];

    if (logEntityType === entityType && logEntityID === entityID) {
      logs.push({
        LogID: logID,
        Timestamp: timestamp,
        UserID: userID,
        Action: action,
        EntityType: logEntityType,
        EntityID: logEntityID,
        FieldName: fieldName,
        OldValue: oldValue,
        NewValue: newValue,
        IPAddress: ipAddress
      });

      if (logs.length >= limit) break;
    }
  }

  return logs;
}

/**
 * Get recent activity (all entities, recent first)
 * @param {number} limit
 * @returns {Array}
 */
function getRecentActivity(limit = 20) {
  const data = batchGetSheetData(SHEETS.AUDIT_LOG);
  const logs = [];

  for (let i = data.length - 1; i >= 1 && logs.length < limit; i--) {
    const [logID, timestamp, userID, action, entityType, entityID, fieldName, oldValue, newValue, ipAddress] = data[i];

    logs.push({
      LogID: logID,
      Timestamp: timestamp,
      UserID: userID,
      Action: action,
      EntityType: entityType,
      EntityID: entityID,
      FieldName: fieldName,
      OldValue: oldValue,
      NewValue: newValue,
      IPAddress: ipAddress
    });
  }

  return logs;
}

/**
 * Get activity for a project (all related entities)
 * @param {string} projectID
 * @param {number} limit
 * @returns {Array}
 */
function getProjectActivity(projectID, limit = 50) {
  const data = batchGetSheetData(SHEETS.AUDIT_LOG);
  const logs = [];

  // Get all tasks for this project
  const tasks = TaskService.getTasksByProject(projectID);
  const taskIDs = tasks.map(t => t.TaskID);

  for (let i = data.length - 1; i >= 1; i--) {
    const [logID, timestamp, userID, action, entityType, entityID, fieldName, oldValue, newValue, ipAddress] = data[i];

    // Include if it's the project itself or related entities
    if (
      (entityType === ENTITY_TYPES.PROJECT && entityID === projectID) ||
      (entityType === ENTITY_TYPES.TASK && taskIDs.includes(entityID)) ||
      (entityType === ENTITY_TYPES.MILESTONE && data[i][5] === projectID) || // EntityID matches projectID for milestones
      (entityType === ENTITY_TYPES.DELIVERABLE && data[i][5] === projectID)
    ) {
      logs.push({
        LogID: logID,
        Timestamp: timestamp,
        UserID: userID,
        Action: action,
        EntityType: entityType,
        EntityID: entityID,
        FieldName: fieldName,
        OldValue: oldValue,
        NewValue: newValue,
        IPAddress: ipAddress
      });

      if (logs.length >= limit) break;
    }
  }

  return logs;
}

/**
 * Get user's recent actions
 * @param {string} userID
 * @param {number} limit
 * @returns {Array}
 */
function getUserActivity(userID, limit = 50) {
  const data = batchGetSheetData(SHEETS.AUDIT_LOG);
  const logs = [];

  for (let i = data.length - 1; i >= 1; i--) {
    const [logID, timestamp, logUserID, action, entityType, entityID, fieldName, oldValue, newValue, ipAddress] = data[i];

    if (logUserID === userID) {
      logs.push({
        LogID: logID,
        Timestamp: timestamp,
        UserID: logUserID,
        Action: action,
        EntityType: entityType,
        EntityID: entityID,
        FieldName: fieldName,
        OldValue: oldValue,
        NewValue: newValue,
        IPAddress: ipAddress
      });

      if (logs.length >= limit) break;
    }
  }

  return logs;
}

/**
 * Format activity log for display
 * @param {Array} logs - Array of log objects
 * @returns {Array} Formatted activity items
 */
function formatActivityLog(logs) {
  return logs.map(log => {
    const user = UserService.getUserByID(log.UserID);
    const userName = user ? user.Name : log.UserID;

    let description = '';

    switch (log.Action) {
      case AUDIT_ACTIONS.CREATE:
        description = `${userName} created ${log.EntityType.toLowerCase()}`;
        break;
      case AUDIT_ACTIONS.UPDATE:
        description = `${userName} updated ${log.FieldName} in ${log.EntityType.toLowerCase()}`;
        if (log.OldValue && log.NewValue) {
          description += ` (from "${log.OldValue}" to "${log.NewValue}")`;
        }
        break;
      case AUDIT_ACTIONS.DELETE:
        description = `${userName} deleted ${log.EntityType.toLowerCase()}`;
        break;
      default:
        description = `${userName} performed ${log.Action} on ${log.EntityType.toLowerCase()}`;
    }

    return {
      id: log.LogID,
      timestamp: log.Timestamp,
      description: description,
      user: userName,
      action: log.Action,
      entityType: log.EntityType,
      entityID: log.EntityID
    };
  });
}

/**
 * Clean up old audit logs (older than days)
 * @param {number} days - Delete logs older than this many days
 * @returns {number} Number of logs deleted
 */
function cleanupAuditLogs(days = 365) {
  const sheet = getSheet(SHEETS.AUDIT_LOG);
  const data = sheet.getDataRange().getValues();

  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days);

  let deleteCount = 0;

  // Delete from bottom to top to avoid index shifting
  for (let i = data.length - 1; i >= 1; i--) {
    const timestamp = data[i][1]; // Timestamp column

    if (timestamp < cutoffDate) {
      sheet.deleteRow(i + 1);
      deleteCount++;
    }
  }

  Logger.log(`Cleaned up ${deleteCount} audit log entries older than ${days} days`);
  return deleteCount;
}
