/**
 * Database.gs
 * Consolidated data operations for PIXL Project Management
 * Simple, clean, and focused on core functionality
 */

// Configuration
const SPREADSHEET_ID = SpreadsheetApp.getActiveSpreadsheet().getId();

const SHEETS = {
  USERS: 'Users',
  PROJECTS: 'Projects',
  TASKS: 'Tasks'
};

const ROLES = {
  ADMIN: 'Admin',
  PROJECT_LEAD: 'Project Lead',
  MEMBER: 'Member'
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

function getSpreadsheet() {
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

function getSheet(sheetName) {
  return getSpreadsheet().getSheetByName(sheetName);
}

function generateID() {
  return Utilities.getUuid();
}

function now() {
  return new Date();
}

// ============================================================================
// SETUP FUNCTIONS
// ============================================================================

function setupDatabase() {
  const ss = getSpreadsheet();

  // Create Users sheet
  createSheetIfNotExists(ss, SHEETS.USERS, [
    'UserID', 'Username', 'PasswordHash', 'Name', 'Email', 'Role',
    'Active', 'CreatedAt'
  ]);

  // Create Projects sheet
  createSheetIfNotExists(ss, SHEETS.PROJECTS, [
    'ProjectID', 'Name', 'Description', 'Status', 'Owner',
    'Members', 'CreatedAt', 'UpdatedAt'
  ]);

  // Create Tasks sheet
  createSheetIfNotExists(ss, SHEETS.TASKS, [
    'TaskID', 'ProjectID', 'Title', 'Description', 'Status',
    'AssignedTo', 'Priority', 'DueDate', 'CreatedBy', 'CreatedAt', 'CompletedAt'
  ]);

  SpreadsheetApp.getUi().alert('Database setup complete!');
}

function createSheetIfNotExists(ss, sheetName, headers) {
  let sheet = ss.getSheetByName(sheetName);

  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
}

function setupAdminUser() {
  const ui = SpreadsheetApp.getUi();

  // Get username
  const usernameResponse = ui.prompt('Create Admin Account', 'Enter admin username:', ui.ButtonSet.OK_CANCEL);
  if (usernameResponse.getSelectedButton() !== ui.Button.OK) return;
  const username = usernameResponse.getResponseText().trim();

  // Get password
  const passwordResponse = ui.prompt('Create Admin Account', 'Enter admin password:', ui.ButtonSet.OK_CANCEL);
  if (passwordResponse.getSelectedButton() !== ui.Button.OK) return;
  const password = passwordResponse.getResponseText().trim();

  // Get name
  const nameResponse = ui.prompt('Create Admin Account', 'Enter admin name:', ui.ButtonSet.OK_CANCEL);
  if (nameResponse.getSelectedButton() !== ui.Button.OK) return;
  const name = nameResponse.getResponseText().trim();

  // Get email
  const emailResponse = ui.prompt('Create Admin Account', 'Enter admin email:', ui.ButtonSet.OK_CANCEL);
  if (emailResponse.getSelectedButton() !== ui.Button.OK) return;
  const email = emailResponse.getResponseText().trim();

  // Create admin user
  const sheet = getSheet(SHEETS.USERS);
  const passwordHash = hashPassword(password);

  sheet.appendRow([
    generateID(),
    username,
    passwordHash,
    name,
    email,
    ROLES.ADMIN,
    true,
    now()
  ]);

  ui.alert('Success!', `Admin user created: ${username}`, ui.ButtonSet.OK);
}

// ============================================================================
// USER OPERATIONS
// ============================================================================

const Users = {

  getAll: function() {
    const sheet = getSheet(SHEETS.USERS);
    const data = sheet.getDataRange().getValues();
    const users = [];

    for (let i = 1; i < data.length; i++) {
      const [userID, username, passwordHash, name, email, role, active, createdAt] = data[i];

      if (active) {
        users.push({
          UserID: userID,
          Username: username,
          Name: name,
          Email: email,
          Role: role,
          Active: active,
          CreatedAt: createdAt
        });
      }
    }

    return users;
  },

  getByUsername: function(username) {
    const sheet = getSheet(SHEETS.USERS);
    const data = sheet.getDataRange().getValues();

    for (let i = 1; i < data.length; i++) {
      const [userID, uname, passwordHash, name, email, role, active, createdAt] = data[i];

      if (uname && uname.toLowerCase() === username.toLowerCase()) {
        return {
          UserID: userID,
          Username: uname,
          PasswordHash: passwordHash,
          Name: name,
          Email: email,
          Role: role,
          Active: active,
          CreatedAt: createdAt
        };
      }
    }

    return null;
  },

  getByID: function(userID) {
    const sheet = getSheet(SHEETS.USERS);
    const data = sheet.getDataRange().getValues();

    for (let i = 1; i < data.length; i++) {
      const [uid, username, passwordHash, name, email, role, active, createdAt] = data[i];

      if (uid === userID) {
        return {
          UserID: uid,
          Username: username,
          Name: name,
          Email: email,
          Role: role,
          Active: active,
          CreatedAt: createdAt
        };
      }
    }

    return null;
  },

  create: function(username, password, name, email, role) {
    // Check if username exists
    if (this.getByUsername(username)) {
      throw new Error('Username already exists');
    }

    const sheet = getSheet(SHEETS.USERS);
    const userID = generateID();
    const passwordHash = hashPassword(password);

    sheet.appendRow([
      userID,
      username,
      passwordHash,
      name,
      email,
      role || ROLES.MEMBER,
      true,
      now()
    ]);

    return this.getByID(userID);
  },

  update: function(userID, updates) {
    const sheet = getSheet(SHEETS.USERS);
    const data = sheet.getDataRange().getValues();

    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === userID) {
        if (updates.Name !== undefined) data[i][3] = updates.Name;
        if (updates.Email !== undefined) data[i][4] = updates.Email;
        if (updates.Role !== undefined) data[i][5] = updates.Role;
        if (updates.Active !== undefined) data[i][6] = updates.Active;

        sheet.getRange(i + 1, 1, 1, data[i].length).setValues([data[i]]);
        return true;
      }
    }

    return false;
  }
};

// ============================================================================
// PROJECT OPERATIONS
// ============================================================================

const Projects = {

  getAll: function() {
    const sheet = getSheet(SHEETS.PROJECTS);
    const data = sheet.getDataRange().getValues();
    const projects = [];

    for (let i = 1; i < data.length; i++) {
      const [projectID, name, description, status, owner, members, createdAt, updatedAt] = data[i];

      projects.push({
        ProjectID: projectID,
        Name: name,
        Description: description,
        Status: status,
        Owner: owner,
        Members: members ? JSON.parse(members) : [],
        CreatedAt: createdAt,
        UpdatedAt: updatedAt
      });
    }

    return projects;
  },

  getByID: function(projectID) {
    const sheet = getSheet(SHEETS.PROJECTS);
    const data = sheet.getDataRange().getValues();

    for (let i = 1; i < data.length; i++) {
      const [pid, name, description, status, owner, members, createdAt, updatedAt] = data[i];

      if (pid === projectID) {
        return {
          ProjectID: pid,
          Name: name,
          Description: description,
          Status: status,
          Owner: owner,
          Members: members ? JSON.parse(members) : [],
          CreatedAt: createdAt,
          UpdatedAt: updatedAt
        };
      }
    }

    return null;
  },

  getByUser: function(userID) {
    const allProjects = this.getAll();
    return allProjects.filter(p => {
      return p.Owner === userID || (p.Members && p.Members.includes(userID));
    });
  },

  create: function(name, description, ownerID) {
    const sheet = getSheet(SHEETS.PROJECTS);
    const projectID = generateID();

    sheet.appendRow([
      projectID,
      name,
      description,
      'Active',
      ownerID,
      JSON.stringify([ownerID]), // Owner is also a member
      now(),
      now()
    ]);

    return this.getByID(projectID);
  },

  update: function(projectID, updates) {
    const sheet = getSheet(SHEETS.PROJECTS);
    const data = sheet.getDataRange().getValues();

    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === projectID) {
        if (updates.Name !== undefined) data[i][1] = updates.Name;
        if (updates.Description !== undefined) data[i][2] = updates.Description;
        if (updates.Status !== undefined) data[i][3] = updates.Status;
        if (updates.Members !== undefined) data[i][5] = JSON.stringify(updates.Members);
        data[i][7] = now(); // UpdatedAt

        sheet.getRange(i + 1, 1, 1, data[i].length).setValues([data[i]]);
        return true;
      }
    }

    return false;
  },

  addMember: function(projectID, userID) {
    const project = this.getByID(projectID);
    if (!project) return false;

    const members = project.Members || [];
    if (!members.includes(userID)) {
      members.push(userID);
      return this.update(projectID, { Members: members });
    }

    return true;
  },

  removeMember: function(projectID, userID) {
    const project = this.getByID(projectID);
    if (!project) return false;

    const members = (project.Members || []).filter(id => id !== userID);
    return this.update(projectID, { Members: members });
  }
};

// ============================================================================
// TASK OPERATIONS
// ============================================================================

const Tasks = {

  getAll: function() {
    const sheet = getSheet(SHEETS.TASKS);
    const data = sheet.getDataRange().getValues();
    const tasks = [];

    for (let i = 1; i < data.length; i++) {
      const [taskID, projectID, title, description, status, assignedTo, priority, dueDate, createdBy, createdAt, completedAt] = data[i];

      tasks.push({
        TaskID: taskID,
        ProjectID: projectID,
        Title: title,
        Description: description,
        Status: status,
        AssignedTo: assignedTo,
        Priority: priority,
        DueDate: dueDate,
        CreatedBy: createdBy,
        CreatedAt: createdAt,
        CompletedAt: completedAt
      });
    }

    return tasks;
  },

  getByProject: function(projectID) {
    return this.getAll().filter(t => t.ProjectID === projectID);
  },

  getByUser: function(userID) {
    return this.getAll().filter(t => t.AssignedTo === userID);
  },

  getByID: function(taskID) {
    const sheet = getSheet(SHEETS.TASKS);
    const data = sheet.getDataRange().getValues();

    for (let i = 1; i < data.length; i++) {
      const [tid, projectID, title, description, status, assignedTo, priority, dueDate, createdBy, createdAt, completedAt] = data[i];

      if (tid === taskID) {
        return {
          TaskID: tid,
          ProjectID: projectID,
          Title: title,
          Description: description,
          Status: status,
          AssignedTo: assignedTo,
          Priority: priority,
          DueDate: dueDate,
          CreatedBy: createdBy,
          CreatedAt: createdAt,
          CompletedAt: completedAt
        };
      }
    }

    return null;
  },

  create: function(projectID, title, description, assignedTo, createdBy, priority, dueDate) {
    const sheet = getSheet(SHEETS.TASKS);
    const taskID = generateID();

    sheet.appendRow([
      taskID,
      projectID,
      title,
      description || '',
      'To Do',
      assignedTo || '',
      priority || 'Medium',
      dueDate || '',
      createdBy,
      now(),
      ''
    ]);

    return this.getByID(taskID);
  },

  update: function(taskID, updates) {
    const sheet = getSheet(SHEETS.TASKS);
    const data = sheet.getDataRange().getValues();

    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === taskID) {
        if (updates.Title !== undefined) data[i][2] = updates.Title;
        if (updates.Description !== undefined) data[i][3] = updates.Description;
        if (updates.Status !== undefined) {
          data[i][4] = updates.Status;
          if (updates.Status === 'Done') {
            data[i][10] = now(); // CompletedAt
          }
        }
        if (updates.AssignedTo !== undefined) data[i][5] = updates.AssignedTo;
        if (updates.Priority !== undefined) data[i][6] = updates.Priority;
        if (updates.DueDate !== undefined) data[i][7] = updates.DueDate;

        sheet.getRange(i + 1, 1, 1, data[i].length).setValues([data[i]]);
        return true;
      }
    }

    return false;
  },

  delete: function(taskID) {
    const sheet = getSheet(SHEETS.TASKS);
    const data = sheet.getDataRange().getValues();

    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === taskID) {
        sheet.deleteRow(i + 1);
        return true;
      }
    }

    return false;
  }
};
