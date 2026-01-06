/**
 * Setup.gs
 * Installation and initialization script for PIXL Lab Project Management System
 */

/**
 * Main setup function - Run this once to create all sheets and initial data
 */
function setupSheets() {
  const ss = getSpreadsheet();

  Logger.log('Starting setup...');

  // Create all sheets
  createSheet(ss, SHEETS.CONFIG, getConfigHeaders());
  createSheet(ss, SHEETS.USERS, getUsersHeaders());
  createSheet(ss, SHEETS.PROJECTS, getProjectsHeaders());
  createSheet(ss, SHEETS.TASKS, getTasksHeaders());
  createSheet(ss, SHEETS.COMMENTS, getCommentsHeaders());
  createSheet(ss, SHEETS.ATTACHMENTS, getAttachmentsHeaders());
  createSheet(ss, SHEETS.MILESTONES, getMilestonesHeaders());
  createSheet(ss, SHEETS.DELIVERABLES, getDeliverablesHeaders());
  createSheet(ss, SHEETS.SESSIONS, getSessionsHeaders());
  createSheet(ss, SHEETS.EQUIPMENT, getEquipmentHeaders());
  createSheet(ss, SHEETS.CHECKOUTS, getCheckoutsHeaders());
  createSheet(ss, SHEETS.INTAKES, getIntakesHeaders());
  createSheet(ss, SHEETS.TEMPLATES, getTemplatesHeaders());
  createSheet(ss, SHEETS.WIKI, getWikiHeaders());
  createSheet(ss, SHEETS.NOTIFICATIONS, getNotificationsHeaders());
  createSheet(ss, SHEETS.AUDIT_LOG, getAuditLogHeaders());
  createSheet(ss, SHEETS.PROJECT_MEMBERS, getProjectMembersHeaders());

  Logger.log('All sheets created');

  // Setup default configuration
  setupDefaultConfig();

  Logger.log('Setup complete!');
  SpreadsheetApp.getUi().alert('Setup complete! Please run setupDefaultUsers() next and add admin emails.');
}

/**
 * Create a sheet with headers if it doesn't exist
 */
function createSheet(ss, sheetName, headers) {
  let sheet = ss.getSheetByName(sheetName);

  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    Logger.log(`Created sheet: ${sheetName}`);
  }

  // Set headers
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
    Logger.log(`Set headers for: ${sheetName}`);
  }
}

// Header Definitions

function getConfigHeaders() {
  return ['Key', 'Value', 'Category', 'Description', 'LastModified'];
}

function getUsersHeaders() {
  return ['UserID', 'Email', 'Username', 'Name', 'Role', 'Active', 'PasswordHash', 'AvatarURL', 'NotificationPrefs', 'CreatedAt', 'LastLoginAt'];
}

function getProjectsHeaders() {
  return [
    'ProjectID', 'Title', 'Description', 'Status', 'LeadUserID', 'StartDate', 'TargetEndDate',
    'ActualEndDate', 'Priority', 'RiskLevel', 'RiskNotes', 'NextMilestone', 'LastUpdateDate',
    'Tags', 'FolderURL', 'CreatedAt', 'CreatedBy', 'Archived'
  ];
}

function getTasksHeaders() {
  return [
    'TaskID', 'ProjectID', 'ParentTaskID', 'Title', 'Description', 'Status', 'Priority',
    'AssignedTo', 'DueDate', 'StartDate', 'CompletedDate', 'EstimatedHours', 'ActualHours',
    'Tags', 'BlockedBy', 'BlockedReason', 'ChecklistJSON', 'RecurringRule', 'Position',
    'CreatedAt', 'CreatedBy', 'UpdatedAt', 'Archived'
  ];
}

function getCommentsHeaders() {
  return ['CommentID', 'EntityType', 'EntityID', 'UserID', 'Content', 'Mentions', 'CreatedAt', 'UpdatedAt', 'Deleted'];
}

function getAttachmentsHeaders() {
  return ['AttachmentID', 'EntityType', 'EntityID', 'Name', 'URL', 'Type', 'UploadedBy', 'UploadedAt'];
}

function getMilestonesHeaders() {
  return [
    'MilestoneID', 'ProjectID', 'Title', 'Description', 'Type', 'TargetDate', 'ActualDate',
    'Status', 'OwnerUserID', 'Position', 'CreatedAt'
  ];
}

function getDeliverablesHeaders() {
  return [
    'DeliverableID', 'ProjectID', 'Title', 'Type', 'Status', 'OwnerUserID', 'DueDate',
    'SubmittedDate', 'ArtifactURL', 'Notes', 'CreatedAt', 'UpdatedAt'
  ];
}

function getSessionsHeaders() {
  return [
    'SessionID', 'ProjectID', 'Title', 'SessionDate', 'Duration', 'Location', 'FacilitatorUserID',
    'Status', 'ParticipantInfo', 'EquipmentNeeded', 'ChecklistJSON', 'Notes', 'CreatedAt', 'UpdatedAt'
  ];
}

function getEquipmentHeaders() {
  return [
    'EquipmentID', 'Name', 'Type', 'SerialNumber', 'Status', 'Location', 'PurchaseDate',
    'WarrantyExpires', 'MaintenanceSchedule', 'Notes', 'CreatedAt'
  ];
}

function getCheckoutsHeaders() {
  return [
    'CheckoutID', 'EquipmentID', 'UserID', 'ProjectID', 'SessionID', 'CheckoutDate',
    'ExpectedReturnDate', 'ActualReturnDate', 'CheckoutCondition', 'ReturnCondition', 'Notes'
  ];
}

function getIntakesHeaders() {
  return [
    'IntakeID', 'FormType', 'Title', 'Description', 'SubmittedBy', 'Status', 'Priority',
    'AssignedTo', 'ProjectID', 'DueDate', 'FormDataJSON', 'CreatedAt', 'UpdatedAt',
    'TriagedAt', 'TriagedBy', 'CompletedAt'
  ];
}

function getTemplatesHeaders() {
  return ['TemplateID', 'Type', 'Name', 'Description', 'Category', 'TemplateJSON', 'CreatedBy', 'CreatedAt', 'Active'];
}

function getWikiHeaders() {
  return [
    'WikiID', 'ProjectID', 'Title', 'Slug', 'Content', 'Type', 'ParentWikiID', 'Position',
    'CreatedBy', 'CreatedAt', 'UpdatedBy', 'UpdatedAt', 'Archived'
  ];
}

function getNotificationsHeaders() {
  return [
    'NotificationID', 'UserID', 'Type', 'Title', 'Message', 'EntityType', 'EntityID',
    'Sent', 'SentAt', 'Read', 'ReadAt', 'CreatedAt'
  ];
}

function getAuditLogHeaders() {
  return ['LogID', 'Timestamp', 'UserID', 'Action', 'EntityType', 'EntityID', 'FieldName', 'OldValue', 'NewValue', 'IPAddress'];
}

function getProjectMembersHeaders() {
  return ['MembershipID', 'ProjectID', 'UserID', 'Role', 'CanEdit', 'AddedBy', 'AddedAt', 'RemovedAt'];
}

/**
 * Setup default configuration values
 */
function setupDefaultConfig() {
  const configData = [
    ['APP_NAME', 'PIXL Lab Project Manager', 'config', 'Application name', new Date()],
    ['ADMIN_EMAILS', '', 'config', 'Comma-separated admin emails', new Date()],
    ['NOTIFICATION_ENABLED', 'true', 'notifications', 'Enable email notifications', new Date()],
    ['DAILY_DIGEST_TIME', '08:00', 'notifications', 'Time for daily digest (HH:MM)', new Date()],
    ['PROJECT_STATUSES', DEFAULT_STATUSES.PROJECT.join(','), 'statuses', 'Project status options', new Date()],
    ['TASK_STATUSES', DEFAULT_STATUSES.TASK.join(','), 'statuses', 'Task status options', new Date()],
    ['INTAKE_STATUSES', DEFAULT_STATUSES.INTAKE.join(','), 'statuses', 'Intake status options', new Date()],
    ['DELIVERABLE_STATUSES', DEFAULT_STATUSES.DELIVERABLE.join(','), 'statuses', 'Deliverable status options', new Date()],
    ['SESSION_STATUSES', DEFAULT_STATUSES.SESSION.join(','), 'statuses', 'Session status options', new Date()],
    ['EQUIPMENT_STATUSES', DEFAULT_STATUSES.EQUIPMENT.join(','), 'statuses', 'Equipment status options', new Date()],
    ['STALE_PROJECT_DAYS', '14', 'notifications', 'Days before project considered stale', new Date()],
    ['ARCHIVE_COMPLETED_DAYS', '90', 'config', 'Days before auto-archiving completed tasks', new Date()]
  ];

  const sheet = getSheet(SHEETS.CONFIG);
  if (sheet.getLastRow() === 1) { // Only headers
    appendRows(SHEETS.CONFIG, configData);
    Logger.log('Default config added');
  }
}

/**
 * Setup default admin users with username and password
 */
function setupDefaultUsers() {
  const ui = SpreadsheetApp.getUi();

  // Get email
  const emailResponse = ui.prompt(
    'Add Admin User',
    'Enter admin email address:',
    ui.ButtonSet.OK_CANCEL
  );

  if (emailResponse.getSelectedButton() !== ui.Button.OK) {
    return;
  }

  const email = emailResponse.getResponseText().trim();

  if (!validateEmail(email)) {
    ui.alert('Invalid email address');
    return;
  }

  // Get name
  const nameResponse = ui.prompt(
    'Add Admin User',
    'Enter admin name:',
    ui.ButtonSet.OK_CANCEL
  );

  if (nameResponse.getSelectedButton() !== ui.Button.OK) {
    return;
  }

  const name = nameResponse.getResponseText().trim();

  // Get username
  const usernameResponse = ui.prompt(
    'Add Admin User',
    'Enter username (for login):',
    ui.ButtonSet.OK_CANCEL
  );

  if (usernameResponse.getSelectedButton() !== ui.Button.OK) {
    return;
  }

  const username = usernameResponse.getResponseText().trim();

  if (!username) {
    ui.alert('Username cannot be empty');
    return;
  }

  // Get password
  const passwordResponse = ui.prompt(
    'Add Admin User',
    'Enter password (will be hashed):',
    ui.ButtonSet.OK_CANCEL
  );

  if (passwordResponse.getSelectedButton() !== ui.Button.OK) {
    return;
  }

  const password = passwordResponse.getResponseText().trim();

  if (!password || password.length < 6) {
    ui.alert('Password must be at least 6 characters long');
    return;
  }

  // Hash password
  const passwordHash = hashPassword(password);

  const userData = [
    generateUUID(),
    email,
    username,
    name,
    ROLES.PI,
    true,
    passwordHash,
    '',
    JSON.stringify({ daily: true, weekly: true, mentions: true }),
    new Date(),
    ''
  ];

  appendRows(SHEETS.USERS, [userData]);

  // Update admin emails in config
  const currentAdmins = getConfig(CONFIG_KEYS.ADMIN_EMAILS) || '';
  const adminList = currentAdmins ? currentAdmins.split(',') : [];
  if (!adminList.includes(email)) {
    adminList.push(email);
    setConfig(CONFIG_KEYS.ADMIN_EMAILS, adminList.join(','));
  }

  ui.alert(`Admin user added successfully!\n\nName: ${name}\nUsername: ${username}\nEmail: ${email}\n\nYou can now log in with the username and password.`);
  Logger.log(`Admin user added: ${username} (${email})`);
}

/**
 * Create sample data for testing (optional)
 */
function createSampleData() {
  const currentUser = getCurrentUser();
  if (!currentUser.userID) {
    SpreadsheetApp.getUi().alert('Please add yourself as a user first using setupDefaultUsers()');
    return;
  }

  // Sample Project
  const projectID = generateUUID();
  const projectData = [
    projectID,
    'VR Usability Study Q1 2026',
    'Testing VR interface with participants to evaluate usability and comfort',
    'Active',
    currentUser.userID,
    new Date('2026-01-01'),
    new Date('2026-03-31'),
    '',
    'High',
    'Low',
    '',
    'IRB Approval',
    new Date(),
    'VR,Usability,Q1',
    '',
    new Date(),
    currentUser.userID,
    false
  ];
  appendRows(SHEETS.PROJECTS, [projectData]);

  // Add current user as project member
  const memberData = [
    generateUUID(),
    projectID,
    currentUser.userID,
    'Lead',
    true,
    currentUser.userID,
    new Date(),
    ''
  ];
  appendRows(SHEETS.PROJECT_MEMBERS, [memberData]);

  // Sample Tasks
  const task1Data = [
    generateUUID(),
    projectID,
    '',
    'Prepare IRB submission',
    'Draft protocol and consent forms for IRB review',
    'In Progress',
    'High',
    currentUser.userID,
    new Date('2026-01-15'),
    new Date(),
    '',
    8,
    4,
    'IRB,Documentation',
    '',
    '',
    JSON.stringify([
      { text: 'Draft protocol', done: true },
      { text: 'Draft consent form', done: true },
      { text: 'Get co-PI approval', done: false },
      { text: 'Submit to IRB portal', done: false }
    ]),
    '',
    1,
    new Date(),
    currentUser.userID,
    new Date(),
    false
  ];

  const task2Data = [
    generateUUID(),
    projectID,
    '',
    'Order VR equipment',
    'Purchase Meta Quest 3 headsets for study',
    'To Do',
    'Medium',
    currentUser.userID,
    new Date('2026-01-20'),
    '',
    '',
    2,
    0,
    'Equipment,Procurement',
    '',
    '',
    '[]',
    '',
    2,
    new Date(),
    currentUser.userID,
    '',
    false
  ];

  appendRows(SHEETS.TASKS, [task1Data, task2Data]);

  // Sample Equipment
  const equipData = [
    generateUUID(),
    'Meta Quest 3 #1',
    'Quest',
    'MQ3-001',
    'Available',
    'Lab Cabinet A',
    new Date('2025-12-01'),
    new Date('2026-12-01'),
    JSON.stringify({ frequency: 'monthly', lastService: new Date() }),
    'Primary research headset',
    new Date()
  ];
  appendRows(SHEETS.EQUIPMENT, [equipData]);

  SpreadsheetApp.getUi().alert('Sample data created!');
  Logger.log('Sample data created');
}

/**
 * Create menu in spreadsheet UI
 */
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('PIXL PM')
    .addItem('Initial Setup', 'setupSheets')
    .addItem('Add Admin User', 'setupDefaultUsers')
    .addSeparator()
    .addItem('Create Sample Data', 'createSampleData')
    .addSeparator()
    .addItem('Open Web App', 'openWebApp')
    .addToUi();
}

/**
 * Open deployed web app
 */
function openWebApp() {
  const url = ScriptApp.getService().getUrl();
  const html = `<script>window.open('${url}', '_blank'); google.script.host.close();</script>`;
  const userInterface = HtmlService.createHtmlOutput(html);
  SpreadsheetApp.getUi().showModalDialog(userInterface, 'Opening Web App...');
}
