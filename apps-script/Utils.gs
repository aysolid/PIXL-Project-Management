/**
 * Utils.gs
 * Utility functions for PIXL Lab Project Management System
 */

/**
 * Generate a UUID v4
 * @returns {string}
 */
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

/**
 * Get current user information
 * @returns {Object} {email, name}
 */
function getCurrentUser() {
  const email = Session.getActiveUser().getEmail();
  const user = UserService.getUserByEmail(email);

  return {
    email: email,
    name: user ? user.Name : email,
    userID: user ? user.UserID : null,
    role: user ? user.Role : null
  };
}

/**
 * Parse date string to Date object
 * @param {string|Date} dateInput
 * @returns {Date|null}
 */
function parseDate(dateInput) {
  if (!dateInput) return null;
  if (dateInput instanceof Date) return dateInput;

  try {
    const date = new Date(dateInput);
    return isNaN(date.getTime()) ? null : date;
  } catch (error) {
    return null;
  }
}

/**
 * Format date for display
 * @param {Date} date
 * @param {string} format - 'short', 'long', 'datetime'
 * @returns {string}
 */
function formatDate(date, format = 'short') {
  if (!date) return '';

  const d = parseDate(date);
  if (!d) return '';

  switch (format) {
    case 'short':
      return Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd');
    case 'long':
      return Utilities.formatDate(d, Session.getScriptTimeZone(), 'MMMM dd, yyyy');
    case 'datetime':
      return Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
    default:
      return Utilities.formatDate(d, Session.getScriptTimeZone(), format);
  }
}

/**
 * Validate email address
 * @param {string} email
 * @returns {boolean}
 */
function validateEmail(email) {
  if (!email) return false;
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
}

/**
 * Get lock with timeout
 * @param {string} lockName
 * @param {number} timeout - milliseconds
 * @returns {Lock|null}
 */
function getLock(lockName, timeout = LOCK_TIMEOUT) {
  const lock = LockService.getScriptLock();

  try {
    lock.waitLock(timeout);
    return lock;
  } catch (error) {
    Logger.log(`Failed to acquire lock ${lockName}: ${error.message}`);
    return null;
  }
}

/**
 * Release lock
 * @param {Lock} lock
 */
function releaseLock(lock) {
  if (lock) {
    try {
      lock.releaseLock();
    } catch (error) {
      Logger.log(`Error releasing lock: ${error.message}`);
    }
  }
}

/**
 * Batch read sheet data
 * @param {string} sheetName
 * @param {string} range - Optional range (default: all data)
 * @returns {Array}
 */
function batchGetSheetData(sheetName, range = null) {
  const sheet = getSheet(sheetName);

  if (range) {
    return sheet.getRange(range).getValues();
  }

  const lastRow = sheet.getLastRow();
  if (lastRow === 0) return [];

  return sheet.getRange(1, 1, lastRow, sheet.getLastColumn()).getValues();
}

/**
 * Batch update sheet with values
 * @param {string} sheetName
 * @param {Array} values - 2D array of values
 * @param {number} startRow - Starting row (1-indexed)
 * @param {number} startCol - Starting column (1-indexed)
 */
function batchUpdateSheet(sheetName, values, startRow = 1, startCol = 1) {
  if (!values || values.length === 0) return;

  const sheet = getSheet(sheetName);
  const numRows = values.length;
  const numCols = values[0].length;

  sheet.getRange(startRow, startCol, numRows, numCols).setValues(values);
}

/**
 * Append rows to sheet
 * @param {string} sheetName
 * @param {Array} rows - Array of row arrays
 */
function appendRows(sheetName, rows) {
  if (!rows || rows.length === 0) return;

  const sheet = getSheet(sheetName);

  rows.forEach(row => {
    sheet.appendRow(row);
  });
}

/**
 * Convert sheet data to objects
 * @param {Array} data - 2D array from sheet (includes headers)
 * @returns {Array} Array of objects
 */
function dataToObjects(data) {
  if (!data || data.length < 2) return [];

  const headers = data[0];
  const objects = [];

  for (let i = 1; i < data.length; i++) {
    const obj = {};
    for (let j = 0; j < headers.length; j++) {
      obj[headers[j]] = data[i][j];
    }
    objects.push(obj);
  }

  return objects;
}

/**
 * Find row index by ID in sheet
 * @param {string} sheetName
 * @param {string} idValue
 * @param {number} idColumn - Column index (0-indexed)
 * @returns {number|null} Row index (1-indexed) or null
 */
function findRowByID(sheetName, idValue, idColumn = 0) {
  const data = batchGetSheetData(sheetName);

  for (let i = 1; i < data.length; i++) {
    if (data[i][idColumn] === idValue) {
      return i + 1; // Return 1-indexed row number
    }
  }

  return null;
}

/**
 * Update row by ID
 * @param {string} sheetName
 * @param {string} idValue
 * @param {Object} updates - Object with column names and new values
 * @param {number} idColumn - Column index (0-indexed)
 * @returns {boolean} Success
 */
function updateRowByID(sheetName, idValue, updates, idColumn = 0) {
  const lock = getLock(`update_${sheetName}_${idValue}`);
  if (!lock) return false;

  try {
    const sheet = getSheet(sheetName);
    const data = sheet.getDataRange().getValues();
    const headers = data[0];

    // Find row
    let rowIndex = null;
    for (let i = 1; i < data.length; i++) {
      if (data[i][idColumn] === idValue) {
        rowIndex = i + 1;
        break;
      }
    }

    if (!rowIndex) {
      return false;
    }

    // Apply updates
    for (const [key, value] of Object.entries(updates)) {
      const colIndex = headers.indexOf(key);
      if (colIndex >= 0) {
        sheet.getRange(rowIndex, colIndex + 1).setValue(value);
      }
    }

    return true;
  } finally {
    releaseLock(lock);
  }
}

/**
 * Delete row by ID (soft delete - set Archived flag)
 * @param {string} sheetName
 * @param {string} idValue
 * @param {number} idColumn - Column index (0-indexed)
 * @returns {boolean}
 */
function deleteRowByID(sheetName, idValue, idColumn = 0) {
  return updateRowByID(sheetName, idValue, { Archived: true }, idColumn);
}

/**
 * Sanitize HTML to prevent XSS
 * @param {string} html
 * @returns {string}
 */
function sanitizeHTML(html) {
  if (!html) return '';
  return html.replace(/[<>]/g, '');
}

/**
 * Parse JSON safely
 * @param {string} jsonString
 * @param {*} defaultValue
 * @returns {*}
 */
function parseJSON(jsonString, defaultValue = null) {
  if (!jsonString) return defaultValue;

  try {
    return JSON.parse(jsonString);
  } catch (error) {
    Logger.log(`JSON parse error: ${error.message}`);
    return defaultValue;
  }
}

/**
 * Convert object to JSON string safely
 * @param {*} obj
 * @returns {string}
 */
function toJSON(obj) {
  try {
    return JSON.stringify(obj);
  } catch (error) {
    Logger.log(`JSON stringify error: ${error.message}`);
    return '{}';
  }
}

/**
 * Check if date is overdue
 * @param {Date|string} dueDate
 * @returns {boolean}
 */
function isOverdue(dueDate) {
  const due = parseDate(dueDate);
  if (!due) return false;

  const now = new Date();
  now.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);

  return due < now;
}

/**
 * Check if date is due soon (within days)
 * @param {Date|string} dueDate
 * @param {number} days
 * @returns {boolean}
 */
function isDueSoon(dueDate, days = 3) {
  const due = parseDate(dueDate);
  if (!due) return false;

  const now = new Date();
  const soon = new Date();
  soon.setDate(now.getDate() + days);

  return due >= now && due <= soon;
}

/**
 * Get relative time string (e.g., "2 days ago", "in 3 hours")
 * @param {Date|string} date
 * @returns {string}
 */
function getRelativeTime(date) {
  const d = parseDate(date);
  if (!d) return '';

  const now = new Date();
  const diffMs = now - d;
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays > 0) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  if (diffHours > 0) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffMins > 0) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
  return 'just now';
}

/**
 * Extract mentions from text (e.g., "@user@example.com")
 * @param {string} text
 * @returns {Array} Array of email addresses
 */
function extractMentions(text) {
  if (!text) return [];

  const regex = /@([^\s@]+@[^\s@]+\.[^\s@]+)/g;
  const mentions = [];
  let match;

  while ((match = regex.exec(text)) !== null) {
    mentions.push(match[1]);
  }

  return mentions;
}

/**
 * Truncate string to length
 * @param {string} str
 * @param {number} maxLength
 * @returns {string}
 */
function truncate(str, maxLength = 100) {
  if (!str) return '';
  if (str.length <= maxLength) return str;
  return str.substring(0, maxLength - 3) + '...';
}
