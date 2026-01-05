/**
 * services/TaskService.gs
 * Task management CRUD service
 */

const TaskService = {
  /**
   * Get tasks by project
   * @param {string} projectID
   * @param {Object} filters - Optional filters
   * @returns {Array}
   */
  getTasksByProject: function(projectID, filters = {}) {
    requireProjectAccess(projectID);

    const data = batchGetSheetData(SHEETS.TASKS);
    const tasks = [];

    for (let i = 1; i < data.length; i++) {
      const [taskID, projID, parentTaskID, title, description, status, priority,
        assignedTo, dueDate, startDate, completedDate, estimatedHours, actualHours,
        tags, blockedBy, blockedReason, checklistJSON, recurringRule, position,
        createdAt, createdBy, updatedAt, archived] = data[i];

      if (projID === projectID && !archived) {
        const task = {
          TaskID: taskID,
          ProjectID: projID,
          ParentTaskID: parentTaskID,
          Title: title,
          Description: description,
          Status: status,
          Priority: priority,
          AssignedTo: assignedTo,
          DueDate: dueDate,
          StartDate: startDate,
          CompletedDate: completedDate,
          EstimatedHours: estimatedHours,
          ActualHours: actualHours,
          Tags: tags,
          BlockedBy: blockedBy,
          BlockedReason: blockedReason,
          ChecklistJSON: checklistJSON,
          RecurringRule: recurringRule,
          Position: position,
          CreatedAt: createdAt,
          CreatedBy: createdBy,
          UpdatedAt: updatedAt
        };

        tasks.push(task);
      }
    }

    // Apply filters
    let filtered = tasks;

    if (filters.status) {
      filtered = filtered.filter(t => t.Status === filters.status);
    }
    if (filters.assignedTo) {
      filtered = filtered.filter(t => t.AssignedTo === filters.assignedTo);
    }
    if (filters.priority) {
      filtered = filtered.filter(t => t.Priority === filters.priority);
    }
    if (filters.parentTaskID !== undefined) {
      filtered = filtered.filter(t => t.ParentTaskID === filters.parentTaskID);
    }

    return filtered;
  },

  /**
   * Get task by ID
   * @param {string} taskID
   * @returns {Object|null}
   */
  getTaskByID: function(taskID) {
    const data = batchGetSheetData(SHEETS.TASKS);

    for (let i = 1; i < data.length; i++) {
      const [id, projectID, parentTaskID, title, description, status, priority,
        assignedTo, dueDate, startDate, completedDate, estimatedHours, actualHours,
        tags, blockedBy, blockedReason, checklistJSON, recurringRule, position,
        createdAt, createdBy, updatedAt, archived] = data[i];

      if (id === taskID) {
        // Check access to project
        requireProjectAccess(projectID);

        return {
          TaskID: id,
          ProjectID: projectID,
          ParentTaskID: parentTaskID,
          Title: title,
          Description: description,
          Status: status,
          Priority: priority,
          AssignedTo: assignedTo,
          DueDate: dueDate,
          StartDate: startDate,
          CompletedDate: completedDate,
          EstimatedHours: estimatedHours,
          ActualHours: actualHours,
          Tags: tags,
          BlockedBy: blockedBy,
          BlockedReason: blockedReason,
          ChecklistJSON: checklistJSON,
          RecurringRule: recurringRule,
          Position: position,
          CreatedAt: createdAt,
          CreatedBy: createdBy,
          UpdatedAt: updatedAt,
          Archived: archived
        };
      }
    }

    return null;
  },

  /**
   * Get tasks by user
   * @param {string} userID
   * @param {Object} filters
   * @returns {Array}
   */
  getTasksByUser: function(userID, filters = {}) {
    const currentUser = getCurrentUser();
    const accessibleProjects = getAccessibleProjects(currentUser.email);

    const data = batchGetSheetData(SHEETS.TASKS);
    const tasks = [];

    for (let i = 1; i < data.length; i++) {
      const [taskID, projectID, parentTaskID, title, description, status, priority,
        assignedTo, dueDate, startDate, completedDate, estimatedHours, actualHours,
        tags, blockedBy, blockedReason, checklistJSON, recurringRule, position,
        createdAt, createdBy, updatedAt, archived] = data[i];

      // Only include tasks from accessible projects
      if (assignedTo === userID && !archived && accessibleProjects.includes(projectID)) {
        const task = {
          TaskID: taskID,
          ProjectID: projectID,
          ParentTaskID: parentTaskID,
          Title: title,
          Description: description,
          Status: status,
          Priority: priority,
          AssignedTo: assignedTo,
          DueDate: dueDate,
          StartDate: startDate,
          CompletedDate: completedDate,
          EstimatedHours: estimatedHours,
          ActualHours: actualHours,
          Tags: tags,
          BlockedBy: blockedBy,
          BlockedReason: blockedReason,
          ChecklistJSON: checklistJSON,
          RecurringRule: recurringRule,
          Position: position,
          CreatedAt: createdAt,
          CreatedBy: createdBy,
          UpdatedAt: updatedAt
        };

        tasks.push(task);
      }
    }

    // Apply filters
    let filtered = tasks;

    if (filters.status) {
      filtered = filtered.filter(t => t.Status === filters.status);
    }
    if (filters.dueToday) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      filtered = filtered.filter(t => {
        if (!t.DueDate) return false;
        const due = new Date(t.DueDate);
        due.setHours(0, 0, 0, 0);
        return due.getTime() === today.getTime();
      });
    }
    if (filters.overdue) {
      filtered = filtered.filter(t => isOverdue(t.DueDate) && t.Status !== 'Done');
    }

    return filtered;
  },

  /**
   * Create new task
   * @param {Object} taskData
   * @returns {Object} Created task
   */
  createTask: function(taskData) {
    requireProjectEdit(taskData.ProjectID);

    const currentUser = getCurrentUser();
    const taskID = generateUUID();
    const now = new Date();

    const row = [
      taskID,
      taskData.ProjectID,
      taskData.ParentTaskID || '',
      taskData.Title || 'Untitled Task',
      taskData.Description || '',
      taskData.Status || 'To Do',
      taskData.Priority || 'Medium',
      taskData.AssignedTo || '',
      parseDate(taskData.DueDate) || '',
      parseDate(taskData.StartDate) || '',
      '',
      taskData.EstimatedHours || 0,
      0,
      taskData.Tags || '',
      taskData.BlockedBy || '',
      taskData.BlockedReason || '',
      taskData.ChecklistJSON || '[]',
      taskData.RecurringRule || '',
      taskData.Position || 0,
      now,
      currentUser.userID,
      now,
      false
    ];

    appendRows(SHEETS.TASKS, [row]);
    logAction(AUDIT_ACTIONS.CREATE, ENTITY_TYPES.TASK, taskID, '', '', taskData.Title);

    // Update project last update date
    updateRowByID(SHEETS.PROJECTS, taskData.ProjectID, { LastUpdateDate: now });

    // Notify assignee if assigned to someone else
    if (taskData.AssignedTo && taskData.AssignedTo !== currentUser.userID) {
      NotificationService.queueNotification(
        taskData.AssignedTo,
        NOTIFICATION_TYPES.TASK_ASSIGNED,
        'Task Assigned',
        `You have been assigned to: ${taskData.Title}`,
        ENTITY_TYPES.TASK,
        taskID
      );
    }

    return this.getTaskByID(taskID);
  },

  /**
   * Update task
   * @param {string} taskID
   * @param {Object} updates
   * @returns {Object} Updated task
   */
  updateTask: function(taskID, updates) {
    const task = this.getTaskByID(taskID);
    if (!task) {
      throw new Error('Task not found');
    }

    // Check permission
    if (!canEditTask(getCurrentUser().email, taskID)) {
      throw new Error('You do not have permission to edit this task');
    }

    const updateData = {
      UpdatedAt: new Date()
    };

    if (updates.Title !== undefined) updateData.Title = updates.Title;
    if (updates.Description !== undefined) updateData.Description = updates.Description;
    if (updates.Status !== undefined) {
      updateData.Status = updates.Status;
      if (updates.Status === 'Done') {
        updateData.CompletedDate = new Date();
      }
    }
    if (updates.Priority !== undefined) updateData.Priority = updates.Priority;
    if (updates.AssignedTo !== undefined) {
      updateData.AssignedTo = updates.AssignedTo;
      // Notify new assignee
      if (updates.AssignedTo && updates.AssignedTo !== task.AssignedTo) {
        NotificationService.queueNotification(
          updates.AssignedTo,
          NOTIFICATION_TYPES.TASK_ASSIGNED,
          'Task Assigned',
          `You have been assigned to: ${task.Title}`,
          ENTITY_TYPES.TASK,
          taskID
        );
      }
    }
    if (updates.DueDate !== undefined) updateData.DueDate = parseDate(updates.DueDate) || '';
    if (updates.StartDate !== undefined) updateData.StartDate = parseDate(updates.StartDate) || '';
    if (updates.EstimatedHours !== undefined) updateData.EstimatedHours = updates.EstimatedHours;
    if (updates.ActualHours !== undefined) updateData.ActualHours = updates.ActualHours;
    if (updates.Tags !== undefined) updateData.Tags = updates.Tags;
    if (updates.BlockedBy !== undefined) {
      updateData.BlockedBy = updates.BlockedBy;
      if (updates.BlockedBy) {
        updateData.Status = 'Blocked';
      }
    }
    if (updates.BlockedReason !== undefined) updateData.BlockedReason = updates.BlockedReason;
    if (updates.ChecklistJSON !== undefined) updateData.ChecklistJSON = updates.ChecklistJSON;
    if (updates.Position !== undefined) updateData.Position = updates.Position;

    // Log changes
    for (const [field, newValue] of Object.entries(updateData)) {
      if (field !== 'UpdatedAt') {
        logAction(AUDIT_ACTIONS.UPDATE, ENTITY_TYPES.TASK, taskID, field, task[field], newValue);
      }
    }

    updateRowByID(SHEETS.TASKS, taskID, updateData);

    // Update project last update date
    updateRowByID(SHEETS.PROJECTS, task.ProjectID, { LastUpdateDate: new Date() });

    return this.getTaskByID(taskID);
  },

  /**
   * Delete task
   * @param {string} taskID
   * @returns {boolean}
   */
  deleteTask: function(taskID) {
    const task = this.getTaskByID(taskID);
    if (!task) {
      throw new Error('Task not found');
    }

    requireProjectEdit(task.ProjectID);

    logAction(AUDIT_ACTIONS.DELETE, ENTITY_TYPES.TASK, taskID, 'Archived', false, true);

    return updateRowByID(SHEETS.TASKS, taskID, {
      Archived: true,
      UpdatedAt: new Date()
    });
  },

  /**
   * Update task status
   * @param {string} taskID
   * @param {string} newStatus
   * @returns {Object}
   */
  updateTaskStatus: function(taskID, newStatus) {
    return this.updateTask(taskID, { Status: newStatus });
  },

  /**
   * Assign task to user
   * @param {string} taskID
   * @param {string} userID
   * @returns {Object}
   */
  assignTask: function(taskID, userID) {
    return this.updateTask(taskID, { AssignedTo: userID });
  },

  /**
   * Update task checklist
   * @param {string} taskID
   * @param {Array} checklist
   * @returns {Object}
   */
  updateChecklist: function(taskID, checklist) {
    return this.updateTask(taskID, { ChecklistJSON: JSON.stringify(checklist) });
  },

  /**
   * Get blocked tasks
   * @returns {Array}
   */
  getBlockedTasks: function() {
    const currentUser = getCurrentUser();
    const accessibleProjects = getAccessibleProjects(currentUser.email);

    const data = batchGetSheetData(SHEETS.TASKS);
    const tasks = [];

    for (let i = 1; i < data.length; i++) {
      const [taskID, projectID, parentTaskID, title, description, status, priority,
        assignedTo, dueDate, startDate, completedDate, estimatedHours, actualHours,
        tags, blockedBy, blockedReason, checklistJSON, recurringRule, position,
        createdAt, createdBy, updatedAt, archived] = data[i];

      if (status === 'Blocked' && !archived && accessibleProjects.includes(projectID)) {
        tasks.push({
          TaskID: taskID,
          ProjectID: projectID,
          Title: title,
          Status: status,
          AssignedTo: assignedTo,
          BlockedBy: blockedBy,
          BlockedReason: blockedReason,
          DueDate: dueDate
        });
      }
    }

    return tasks;
  },

  /**
   * Get subtasks
   * @param {string} parentTaskID
   * @returns {Array}
   */
  getSubtasks: function(parentTaskID) {
    const parentTask = this.getTaskByID(parentTaskID);
    if (!parentTask) return [];

    return this.getTasksByProject(parentTask.ProjectID, { parentTaskID });
  },

  /**
   * Create subtask
   * @param {string} parentTaskID
   * @param {Object} subtaskData
   * @returns {Object}
   */
  createSubtask: function(parentTaskID, subtaskData) {
    const parentTask = this.getTaskByID(parentTaskID);
    if (!parentTask) {
      throw new Error('Parent task not found');
    }

    subtaskData.ProjectID = parentTask.ProjectID;
    subtaskData.ParentTaskID = parentTaskID;

    return this.createTask(subtaskData);
  }
};
