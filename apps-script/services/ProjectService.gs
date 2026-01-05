/**
 * services/ProjectService.gs
 * Project management CRUD service
 */

const ProjectService = {
  /**
   * Get all projects (filtered by access if not admin)
   * @param {Object} filters - Optional filters
   * @returns {Array}
   */
  getAllProjects: function(filters = {}) {
    const data = batchGetSheetData(SHEETS.PROJECTS);
    const projects = [];
    const currentUser = getCurrentUser();

    for (let i = 1; i < data.length; i++) {
      const [projectID, title, description, status, leadUserID, startDate, targetEndDate,
        actualEndDate, priority, riskLevel, riskNotes, nextMilestone, lastUpdateDate,
        tags, folderURL, createdAt, createdBy, archived] = data[i];

      if (archived) continue;

      const project = {
        ProjectID: projectID,
        Title: title,
        Description: description,
        Status: status,
        LeadUserID: leadUserID,
        StartDate: startDate,
        TargetEndDate: targetEndDate,
        ActualEndDate: actualEndDate,
        Priority: priority,
        RiskLevel: riskLevel,
        RiskNotes: riskNotes,
        NextMilestone: nextMilestone,
        LastUpdateDate: lastUpdateDate,
        Tags: tags,
        FolderURL: folderURL,
        CreatedAt: createdAt,
        CreatedBy: createdBy
      };

      projects.push(project);
    }

    // Filter by access
    let filtered = filterProjectsByAccess(projects, currentUser.email);

    // Apply additional filters
    if (filters.status) {
      filtered = filtered.filter(p => p.Status === filters.status);
    }
    if (filters.leadUserID) {
      filtered = filtered.filter(p => p.LeadUserID === filters.leadUserID);
    }
    if (filters.priority) {
      filtered = filtered.filter(p => p.Priority === filters.priority);
    }
    if (filters.riskLevel) {
      filtered = filtered.filter(p => p.RiskLevel === filters.riskLevel);
    }
    if (filters.tags) {
      const filterTags = filters.tags.split(',').map(t => t.trim().toLowerCase());
      filtered = filtered.filter(p => {
        const projectTags = (p.Tags || '').split(',').map(t => t.trim().toLowerCase());
        return filterTags.some(ft => projectTags.includes(ft));
      });
    }

    return filtered;
  },

  /**
   * Get project by ID
   * @param {string} projectID
   * @returns {Object|null}
   */
  getProjectByID: function(projectID) {
    requireProjectAccess(projectID);

    const data = batchGetSheetData(SHEETS.PROJECTS);

    for (let i = 1; i < data.length; i++) {
      const [id, title, description, status, leadUserID, startDate, targetEndDate,
        actualEndDate, priority, riskLevel, riskNotes, nextMilestone, lastUpdateDate,
        tags, folderURL, createdAt, createdBy, archived] = data[i];

      if (id === projectID) {
        return {
          ProjectID: id,
          Title: title,
          Description: description,
          Status: status,
          LeadUserID: leadUserID,
          StartDate: startDate,
          TargetEndDate: targetEndDate,
          ActualEndDate: actualEndDate,
          Priority: priority,
          RiskLevel: riskLevel,
          RiskNotes: riskNotes,
          NextMilestone: nextMilestone,
          LastUpdateDate: lastUpdateDate,
          Tags: tags,
          FolderURL: folderURL,
          CreatedAt: createdAt,
          CreatedBy: createdBy,
          Archived: archived
        };
      }
    }

    return null;
  },

  /**
   * Create new project
   * @param {Object} projectData
   * @returns {Object} Created project
   */
  createProject: function(projectData) {
    const currentUser = getCurrentUser();

    // Check permission
    if (!hasRole(currentUser.email, [ROLES.PI, ROLES.LAB_MANAGER, ROLES.PROJECT_LEAD])) {
      throw new Error('You do not have permission to create projects');
    }

    const projectID = generateUUID();
    const now = new Date();

    const row = [
      projectID,
      projectData.Title || 'Untitled Project',
      projectData.Description || '',
      projectData.Status || 'Planning',
      projectData.LeadUserID || currentUser.userID,
      parseDate(projectData.StartDate) || '',
      parseDate(projectData.TargetEndDate) || '',
      '',
      projectData.Priority || 'Medium',
      projectData.RiskLevel || 'None',
      projectData.RiskNotes || '',
      projectData.NextMilestone || '',
      now,
      projectData.Tags || '',
      projectData.FolderURL || '',
      now,
      currentUser.userID,
      false
    ];

    appendRows(SHEETS.PROJECTS, [row]);
    logAction(AUDIT_ACTIONS.CREATE, ENTITY_TYPES.PROJECT, projectID, '', '', projectData.Title);

    // Add creator as project member
    this.addProjectMember(projectID, currentUser.userID, 'Lead', true);

    // Add project lead as member if different from creator
    if (projectData.LeadUserID && projectData.LeadUserID !== currentUser.userID) {
      this.addProjectMember(projectID, projectData.LeadUserID, 'Lead', true);
    }

    return this.getProjectByID(projectID);
  },

  /**
   * Update project
   * @param {string} projectID
   * @param {Object} updates
   * @returns {Object} Updated project
   */
  updateProject: function(projectID, updates) {
    requireProjectEdit(projectID);

    const project = this.getProjectByID(projectID);
    if (!project) {
      throw new Error('Project not found');
    }

    const updateData = {
      LastUpdateDate: new Date()
    };

    if (updates.Title !== undefined) updateData.Title = updates.Title;
    if (updates.Description !== undefined) updateData.Description = updates.Description;
    if (updates.Status !== undefined) updateData.Status = updates.Status;
    if (updates.LeadUserID !== undefined) updateData.LeadUserID = updates.LeadUserID;
    if (updates.StartDate !== undefined) updateData.StartDate = parseDate(updates.StartDate) || '';
    if (updates.TargetEndDate !== undefined) updateData.TargetEndDate = parseDate(updates.TargetEndDate) || '';
    if (updates.ActualEndDate !== undefined) updateData.ActualEndDate = parseDate(updates.ActualEndDate) || '';
    if (updates.Priority !== undefined) updateData.Priority = updates.Priority;
    if (updates.RiskLevel !== undefined) updateData.RiskLevel = updates.RiskLevel;
    if (updates.RiskNotes !== undefined) updateData.RiskNotes = updates.RiskNotes;
    if (updates.NextMilestone !== undefined) updateData.NextMilestone = updates.NextMilestone;
    if (updates.Tags !== undefined) updateData.Tags = updates.Tags;
    if (updates.FolderURL !== undefined) updateData.FolderURL = updates.FolderURL;

    // Log changes
    for (const [field, newValue] of Object.entries(updateData)) {
      if (field !== 'LastUpdateDate') {
        logAction(AUDIT_ACTIONS.UPDATE, ENTITY_TYPES.PROJECT, projectID, field, project[field], newValue);
      }
    }

    updateRowByID(SHEETS.PROJECTS, projectID, updateData);

    return this.getProjectByID(projectID);
  },

  /**
   * Archive project (soft delete)
   * @param {string} projectID
   * @returns {boolean}
   */
  archiveProject: function(projectID) {
    requireProjectEdit(projectID);

    logAction(AUDIT_ACTIONS.UPDATE, ENTITY_TYPES.PROJECT, projectID, 'Archived', false, true);

    return updateRowByID(SHEETS.PROJECTS, projectID, {
      Archived: true,
      LastUpdateDate: new Date()
    });
  },

  /**
   * Get project members
   * @param {string} projectID
   * @returns {Array}
   */
  getProjectMembers: function(projectID) {
    requireProjectAccess(projectID);

    const data = batchGetSheetData(SHEETS.PROJECT_MEMBERS);
    const members = [];

    for (let i = 1; i < data.length; i++) {
      const [membershipID, projID, userID, role, canEdit, addedBy, addedAt, removedAt] = data[i];

      if (projID === projectID && !removedAt) {
        const user = UserService.getUserByID(userID);

        members.push({
          MembershipID: membershipID,
          ProjectID: projID,
          UserID: userID,
          User: user,
          Role: role,
          CanEdit: canEdit,
          AddedBy: addedBy,
          AddedAt: addedAt
        });
      }
    }

    return members;
  },

  /**
   * Get project membership for specific user
   * @param {string} projectID
   * @param {string} userID
   * @returns {Object|null}
   */
  getProjectMembership: function(projectID, userID) {
    const data = batchGetSheetData(SHEETS.PROJECT_MEMBERS);

    for (let i = 1; i < data.length; i++) {
      const [membershipID, projID, memberUserID, role, canEdit, addedBy, addedAt, removedAt] = data[i];

      if (projID === projectID && memberUserID === userID && !removedAt) {
        return {
          MembershipID: membershipID,
          ProjectID: projID,
          UserID: memberUserID,
          Role: role,
          CanEdit: canEdit,
          AddedBy: addedBy,
          AddedAt: addedAt
        };
      }
    }

    return null;
  },

  /**
   * Add project member
   * @param {string} projectID
   * @param {string} userID
   * @param {string} role
   * @param {boolean} canEdit
   * @returns {Object}
   */
  addProjectMember: function(projectID, userID, role = 'Member', canEdit = false) {
    requireProjectEdit(projectID);

    // Check if already a member
    const existing = this.getProjectMembership(projectID, userID);
    if (existing) {
      throw new Error('User is already a project member');
    }

    const currentUser = getCurrentUser();
    const membershipID = generateUUID();

    const row = [
      membershipID,
      projectID,
      userID,
      role,
      canEdit,
      currentUser.userID,
      new Date(),
      ''
    ];

    appendRows(SHEETS.PROJECT_MEMBERS, [row]);
    logAction(AUDIT_ACTIONS.CREATE, 'ProjectMember', membershipID, '', '', `${userID} added to project`);

    return this.getProjectMembership(projectID, userID);
  },

  /**
   * Remove project member
   * @param {string} projectID
   * @param {string} userID
   * @returns {boolean}
   */
  removeProjectMember: function(projectID, userID) {
    requireProjectEdit(projectID);

    const membership = this.getProjectMembership(projectID, userID);
    if (!membership) {
      throw new Error('User is not a project member');
    }

    logAction(AUDIT_ACTIONS.UPDATE, 'ProjectMember', membership.MembershipID, 'RemovedAt', '', new Date());

    return updateRowByID(SHEETS.PROJECT_MEMBERS, membership.MembershipID, {
      RemovedAt: new Date()
    }, 0); // MembershipID is first column
  },

  /**
   * Get project statistics
   * @param {string} projectID
   * @returns {Object}
   */
  getProjectStats: function(projectID) {
    requireProjectAccess(projectID);

    const tasks = TaskService.getTasksByProject(projectID);
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.Status === 'Done').length;
    const overdueTasks = tasks.filter(t => t.Status !== 'Done' && isOverdue(t.DueDate)).length;
    const blockedTasks = tasks.filter(t => t.Status === 'Blocked').length;

    const milestones = MilestoneService.getMilestonesByProject(projectID);
    const completedMilestones = milestones.filter(m => m.Status === 'Complete').length;

    return {
      totalTasks,
      completedTasks,
      overdueTasks,
      blockedTasks,
      completionPercentage: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
      totalMilestones: milestones.length,
      completedMilestones
    };
  }
};
