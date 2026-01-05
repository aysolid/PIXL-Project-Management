/**
 * services/IntakeService.gs
 * Intake form and triage queue CRUD service
 */

const IntakeService = {
  /**
   * Get all intakes (filtered by access)
   * @param {Object} filters
   * @returns {Array}
   */
  getAllIntakes: function(filters = {}) {
    const currentUser = getCurrentUser();
    const data = batchGetSheetData(SHEETS.INTAKES);
    const intakes = [];

    for (let i = 1; i < data.length; i++) {
      const [intakeID, formType, title, description, submittedBy, status, priority,
        assignedTo, projectID, dueDate, formDataJSON, createdAt, updatedAt,
        triagedAt, triagedBy, completedAt] = data[i];

      const intake = {
        IntakeID: intakeID,
        FormType: formType,
        Title: title,
        Description: description,
        SubmittedBy: submittedBy,
        Status: status,
        Priority: priority,
        AssignedTo: assignedTo,
        ProjectID: projectID,
        DueDate: dueDate,
        FormDataJSON: formDataJSON,
        CreatedAt: createdAt,
        UpdatedAt: updatedAt,
        TriagedAt: triagedAt,
        TriagedBy: triagedBy,
        CompletedAt: completedAt
      };

      intakes.push(intake);
    }

    // Apply filters
    let filtered = intakes;

    if (filters.status) {
      filtered = filtered.filter(i => i.Status === filters.status);
    }
    if (filters.formType) {
      filtered = filtered.filter(i => i.FormType === filters.formType);
    }
    if (filters.assignedTo) {
      filtered = filtered.filter(i => i.AssignedTo === filters.assignedTo);
    }
    if (filters.submittedBy) {
      filtered = filtered.filter(i => i.SubmittedBy === filters.submittedBy);
    }

    return filtered;
  },

  /**
   * Get intake by ID
   * @param {string} intakeID
   * @returns {Object|null}
   */
  getIntakeByID: function(intakeID) {
    const data = batchGetSheetData(SHEETS.INTAKES);

    for (let i = 1; i < data.length; i++) {
      const [id, formType, title, description, submittedBy, status, priority,
        assignedTo, projectID, dueDate, formDataJSON, createdAt, updatedAt,
        triagedAt, triagedBy, completedAt] = data[i];

      if (id === intakeID) {
        return {
          IntakeID: id,
          FormType: formType,
          Title: title,
          Description: description,
          SubmittedBy: submittedBy,
          Status: status,
          Priority: priority,
          AssignedTo: assignedTo,
          ProjectID: projectID,
          DueDate: dueDate,
          FormDataJSON: formDataJSON,
          CreatedAt: createdAt,
          UpdatedAt: updatedAt,
          TriagedAt: triagedAt,
          TriagedBy: triagedBy,
          CompletedAt: completedAt
        };
      }
    }

    return null;
  },

  /**
   * Submit intake request
   * @param {Object} intakeData
   * @returns {Object}
   */
  submitIntake: function(intakeData) {
    const currentUser = getCurrentUser();
    const intakeID = generateUUID();
    const now = new Date();

    const row = [
      intakeID,
      intakeData.FormType || 'Task Request',
      intakeData.Title || 'Untitled Request',
      intakeData.Description || '',
      currentUser.userID,
      'Submitted',
      intakeData.Priority || 'Medium',
      '',
      intakeData.ProjectID || '',
      parseDate(intakeData.DueDate) || '',
      intakeData.FormDataJSON || '{}',
      now,
      now,
      '',
      '',
      ''
    ];

    appendRows(SHEETS.INTAKES, [row]);
    logAction(AUDIT_ACTIONS.CREATE, ENTITY_TYPES.INTAKE, intakeID, '', '', intakeData.Title);

    // Notify admins/triagers
    this.notifyTriagers(intakeID, intakeData.Title, intakeData.FormType);

    return this.getIntakeByID(intakeID);
  },

  /**
   * Triage intake
   * @param {string} intakeID
   * @param {Object} triageData
   * @returns {Object}
   */
  triageIntake: function(intakeID, triageData) {
    if (!canTriageIntakes(getCurrentUser().email)) {
      throw new Error('You do not have permission to triage intakes');
    }

    const intake = this.getIntakeByID(intakeID);
    if (!intake) {
      throw new Error('Intake not found');
    }

    const currentUser = getCurrentUser();
    const updateData = {
      Status: 'Triaged',
      TriagedAt: new Date(),
      TriagedBy: currentUser.userID,
      UpdatedAt: new Date()
    };

    if (triageData.AssignedTo) updateData.AssignedTo = triageData.AssignedTo;
    if (triageData.Priority) updateData.Priority = triageData.Priority;
    if (triageData.ProjectID) updateData.ProjectID = triageData.ProjectID;
    if (triageData.DueDate) updateData.DueDate = parseDate(triageData.DueDate) || '';

    logAction(AUDIT_ACTIONS.UPDATE, ENTITY_TYPES.INTAKE, intakeID, 'Status', intake.Status, 'Triaged');

    updateRowByID(SHEETS.INTAKES, intakeID, updateData);

    // Notify assignee
    if (triageData.AssignedTo) {
      NotificationService.queueNotification(
        triageData.AssignedTo,
        'IntakeAssigned',
        'Intake Assigned',
        `You have been assigned intake: ${intake.Title}`,
        ENTITY_TYPES.INTAKE,
        intakeID
      );
    }

    return this.getIntakeByID(intakeID);
  },

  /**
   * Update intake status
   * @param {string} intakeID
   * @param {string} newStatus
   * @returns {Object}
   */
  updateIntakeStatus: function(intakeID, newStatus) {
    const intake = this.getIntakeByID(intakeID);
    if (!intake) {
      throw new Error('Intake not found');
    }

    const updateData = {
      Status: newStatus,
      UpdatedAt: new Date()
    };

    if (newStatus === 'Done') {
      updateData.CompletedAt = new Date();
    }

    logAction(AUDIT_ACTIONS.UPDATE, ENTITY_TYPES.INTAKE, intakeID, 'Status', intake.Status, newStatus);

    updateRowByID(SHEETS.INTAKES, intakeID, updateData);

    return this.getIntakeByID(intakeID);
  },

  /**
   * Convert intake to task
   * @param {string} intakeID
   * @returns {Object} Created task
   */
  convertToTask: function(intakeID) {
    const intake = this.getIntakeByID(intakeID);
    if (!intake) {
      throw new Error('Intake not found');
    }

    if (!intake.ProjectID) {
      throw new Error('Intake must be assigned to a project first');
    }

    const taskData = {
      ProjectID: intake.ProjectID,
      Title: intake.Title,
      Description: intake.Description,
      Priority: intake.Priority,
      AssignedTo: intake.AssignedTo,
      DueDate: intake.DueDate
    };

    const task = TaskService.createTask(taskData);

    // Update intake status
    this.updateIntakeStatus(intakeID, 'Done');

    return task;
  },

  /**
   * Notify triagers of new intake
   * @param {string} intakeID
   * @param {string} title
   * @param {string} formType
   */
  notifyTriagers: function(intakeID, title, formType) {
    const triagers = UserService.getAllUsers().filter(u =>
      [ROLES.PI, ROLES.LAB_MANAGER, ROLES.PROJECT_LEAD].includes(u.Role)
    );

    triagers.forEach(user => {
      NotificationService.queueNotification(
        user.UserID,
        'NewIntake',
        'New Intake Request',
        `New ${formType}: ${title}`,
        ENTITY_TYPES.INTAKE,
        intakeID
      );
    });
  }
};
