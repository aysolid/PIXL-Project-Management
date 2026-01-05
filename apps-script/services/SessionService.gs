/**
 * services/SessionService.gs
 * Study session scheduling CRUD service
 */

const SessionService = {
  /**
   * Get sessions by project
   * @param {string} projectID
   * @returns {Array}
   */
  getSessionsByProject: function(projectID) {
    requireProjectAccess(projectID);

    const data = batchGetSheetData(SHEETS.SESSIONS);
    const sessions = [];

    for (let i = 1; i < data.length; i++) {
      const [sessionID, projID, title, sessionDate, duration, location, facilitatorUserID,
        status, participantInfo, equipmentNeeded, checklistJSON, notes, createdAt, updatedAt] = data[i];

      if (projID === projectID) {
        sessions.push({
          SessionID: sessionID,
          ProjectID: projID,
          Title: title,
          SessionDate: sessionDate,
          Duration: duration,
          Location: location,
          FacilitatorUserID: facilitatorUserID,
          Status: status,
          ParticipantInfo: participantInfo,
          EquipmentNeeded: equipmentNeeded,
          ChecklistJSON: checklistJSON,
          Notes: notes,
          CreatedAt: createdAt,
          UpdatedAt: updatedAt
        });
      }
    }

    return sessions;
  },

  /**
   * Get session by ID
   * @param {string} sessionID
   * @returns {Object|null}
   */
  getSessionByID: function(sessionID) {
    const data = batchGetSheetData(SHEETS.SESSIONS);

    for (let i = 1; i < data.length; i++) {
      const [id, projectID, title, sessionDate, duration, location, facilitatorUserID,
        status, participantInfo, equipmentNeeded, checklistJSON, notes, createdAt, updatedAt] = data[i];

      if (id === sessionID) {
        requireProjectAccess(projectID);

        return {
          SessionID: id,
          ProjectID: projectID,
          Title: title,
          SessionDate: sessionDate,
          Duration: duration,
          Location: location,
          FacilitatorUserID: facilitatorUserID,
          Status: status,
          ParticipantInfo: participantInfo,
          EquipmentNeeded: equipmentNeeded,
          ChecklistJSON: checklistJSON,
          Notes: notes,
          CreatedAt: createdAt,
          UpdatedAt: updatedAt
        };
      }
    }

    return null;
  },

  /**
   * Create session
   * @param {Object} sessionData
   * @returns {Object}
   */
  createSession: function(sessionData) {
    requireProjectEdit(sessionData.ProjectID);

    const sessionID = generateUUID();
    const now = new Date();

    // Default checklist
    const defaultChecklist = [
      { phase: 'Prep', text: 'Prepare materials', done: false },
      { phase: 'Prep', text: 'Test equipment', done: false },
      { phase: 'Run', text: 'Welcome participant', done: false },
      { phase: 'Run', text: 'Conduct session', done: false },
      { phase: 'Upload', text: 'Upload data', done: false },
      { phase: 'QC', text: 'Quality check data', done: false }
    ];

    const row = [
      sessionID,
      sessionData.ProjectID,
      sessionData.Title || 'Untitled Session',
      parseDate(sessionData.SessionDate) || '',
      sessionData.Duration || 60,
      sessionData.Location || '',
      sessionData.FacilitatorUserID || getCurrentUser().userID,
      'Scheduled',
      sessionData.ParticipantInfo || '',
      sessionData.EquipmentNeeded || '',
      JSON.stringify(sessionData.ChecklistJSON || defaultChecklist),
      sessionData.Notes || '',
      now,
      now
    ];

    appendRows(SHEETS.SESSIONS, [row]);
    logAction(AUDIT_ACTIONS.CREATE, ENTITY_TYPES.SESSION, sessionID, '', '', sessionData.Title);

    // Auto-generate session tasks if requested
    if (sessionData.GenerateTasks) {
      this.generateSessionTasks(sessionID, sessionData.ProjectID, sessionData.Title);
    }

    return this.getSessionByID(sessionID);
  },

  /**
   * Update session
   * @param {string} sessionID
   * @param {Object} updates
   * @returns {Object}
   */
  updateSession: function(sessionID, updates) {
    const session = this.getSessionByID(sessionID);
    if (!session) {
      throw new Error('Session not found');
    }

    requireProjectEdit(session.ProjectID);

    const updateData = {
      UpdatedAt: new Date()
    };

    if (updates.Title !== undefined) updateData.Title = updates.Title;
    if (updates.SessionDate !== undefined) updateData.SessionDate = parseDate(updates.SessionDate) || '';
    if (updates.Duration !== undefined) updateData.Duration = updates.Duration;
    if (updates.Location !== undefined) updateData.Location = updates.Location;
    if (updates.FacilitatorUserID !== undefined) updateData.FacilitatorUserID = updates.FacilitatorUserID;
    if (updates.Status !== undefined) updateData.Status = updates.Status;
    if (updates.ParticipantInfo !== undefined) updateData.ParticipantInfo = updates.ParticipantInfo;
    if (updates.EquipmentNeeded !== undefined) updateData.EquipmentNeeded = updates.EquipmentNeeded;
    if (updates.ChecklistJSON !== undefined) updateData.ChecklistJSON = updates.ChecklistJSON;
    if (updates.Notes !== undefined) updateData.Notes = updates.Notes;

    // Log changes
    for (const [field, newValue] of Object.entries(updateData)) {
      if (field !== 'UpdatedAt') {
        logAction(AUDIT_ACTIONS.UPDATE, ENTITY_TYPES.SESSION, sessionID, field, session[field], newValue);
      }
    }

    updateRowByID(SHEETS.SESSIONS, sessionID, updateData);

    return this.getSessionByID(sessionID);
  },

  /**
   * Delete session
   * @param {string} sessionID
   * @returns {boolean}
   */
  deleteSession: function(sessionID) {
    const session = this.getSessionByID(sessionID);
    if (!session) {
      throw new Error('Session not found');
    }

    requireProjectEdit(session.ProjectID);

    const sheet = getSheet(SHEETS.SESSIONS);
    const rowIndex = findRowByID(SHEETS.SESSIONS, sessionID);

    if (rowIndex) {
      sheet.deleteRow(rowIndex);
      logAction(AUDIT_ACTIONS.DELETE, ENTITY_TYPES.SESSION, sessionID, '', '', session.Title);
      return true;
    }

    return false;
  },

  /**
   * Generate session prep tasks automatically
   * @param {string} sessionID
   * @param {string} projectID
   * @param {string} sessionTitle
   */
  generateSessionTasks: function(sessionID, projectID, sessionTitle) {
    const session = this.getSessionByID(sessionID);
    if (!session) return;

    const sessionDate = parseDate(session.SessionDate);
    if (!sessionDate) return;

    const prepDate = new Date(sessionDate);
    prepDate.setDate(prepDate.getDate() - 1);

    // Create prep task
    TaskService.createTask({
      ProjectID: projectID,
      Title: `Prep: ${sessionTitle}`,
      Description: 'Prepare materials and test equipment for session',
      Status: 'To Do',
      Priority: 'High',
      AssignedTo: session.FacilitatorUserID,
      DueDate: prepDate,
      Tags: 'Session,Prep'
    });

    // Create upload task
    const uploadDate = new Date(sessionDate);
    uploadDate.setDate(uploadDate.getDate() + 1);

    TaskService.createTask({
      ProjectID: projectID,
      Title: `Upload data: ${sessionTitle}`,
      Description: 'Upload and backup session data',
      Status: 'To Do',
      Priority: 'High',
      AssignedTo: session.FacilitatorUserID,
      DueDate: uploadDate,
      Tags: 'Session,Data'
    });

    // Create QC task
    const qcDate = new Date(sessionDate);
    qcDate.setDate(qcDate.getDate() + 2);

    TaskService.createTask({
      ProjectID: projectID,
      Title: `QC: ${sessionTitle}`,
      Description: 'Quality check session data',
      Status: 'To Do',
      Priority: 'Medium',
      AssignedTo: session.FacilitatorUserID,
      DueDate: qcDate,
      Tags: 'Session,QC'
    });
  }
};
