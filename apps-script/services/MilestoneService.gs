/**
 * services/MilestoneService.gs
 * Milestone management CRUD service
 */

const MilestoneService = {
  /**
   * Get milestones by project
   * @param {string} projectID
   * @returns {Array}
   */
  getMilestonesByProject: function(projectID) {
    requireProjectAccess(projectID);

    const data = batchGetSheetData(SHEETS.MILESTONES);
    const milestones = [];

    for (let i = 1; i < data.length; i++) {
      const [milestoneID, projID, title, description, type, targetDate, actualDate,
        status, ownerUserID, position, createdAt] = data[i];

      if (projID === projectID) {
        milestones.push({
          MilestoneID: milestoneID,
          ProjectID: projID,
          Title: title,
          Description: description,
          Type: type,
          TargetDate: targetDate,
          ActualDate: actualDate,
          Status: status,
          OwnerUserID: ownerUserID,
          Position: position,
          CreatedAt: createdAt
        });
      }
    }

    // Sort by position
    milestones.sort((a, b) => a.Position - b.Position);

    return milestones;
  },

  /**
   * Get milestone by ID
   * @param {string} milestoneID
   * @returns {Object|null}
   */
  getMilestoneByID: function(milestoneID) {
    const data = batchGetSheetData(SHEETS.MILESTONES);

    for (let i = 1; i < data.length; i++) {
      const [id, projectID, title, description, type, targetDate, actualDate,
        status, ownerUserID, position, createdAt] = data[i];

      if (id === milestoneID) {
        requireProjectAccess(projectID);

        return {
          MilestoneID: id,
          ProjectID: projectID,
          Title: title,
          Description: description,
          Type: type,
          TargetDate: targetDate,
          ActualDate: actualDate,
          Status: status,
          OwnerUserID: ownerUserID,
          Position: position,
          CreatedAt: createdAt
        };
      }
    }

    return null;
  },

  /**
   * Create milestone
   * @param {Object} milestoneData
   * @returns {Object}
   */
  createMilestone: function(milestoneData) {
    requireProjectEdit(milestoneData.ProjectID);

    const milestoneID = generateUUID();
    const now = new Date();

    const row = [
      milestoneID,
      milestoneData.ProjectID,
      milestoneData.Title || 'Untitled Milestone',
      milestoneData.Description || '',
      milestoneData.Type || 'Other',
      parseDate(milestoneData.TargetDate) || '',
      '',
      milestoneData.Status || 'Not Started',
      milestoneData.OwnerUserID || '',
      milestoneData.Position || 0,
      now
    ];

    appendRows(SHEETS.MILESTONES, [row]);
    logAction(AUDIT_ACTIONS.CREATE, 'Milestone', milestoneID, '', '', milestoneData.Title);

    return this.getMilestoneByID(milestoneID);
  },

  /**
   * Update milestone
   * @param {string} milestoneID
   * @param {Object} updates
   * @returns {Object}
   */
  updateMilestone: function(milestoneID, updates) {
    const milestone = this.getMilestoneByID(milestoneID);
    if (!milestone) {
      throw new Error('Milestone not found');
    }

    requireProjectEdit(milestone.ProjectID);

    const updateData = {};

    if (updates.Title !== undefined) updateData.Title = updates.Title;
    if (updates.Description !== undefined) updateData.Description = updates.Description;
    if (updates.Type !== undefined) updateData.Type = updates.Type;
    if (updates.TargetDate !== undefined) updateData.TargetDate = parseDate(updates.TargetDate) || '';
    if (updates.ActualDate !== undefined) updateData.ActualDate = parseDate(updates.ActualDate) || '';
    if (updates.Status !== undefined) {
      updateData.Status = updates.Status;
      if (updates.Status === 'Complete' && !updateData.ActualDate) {
        updateData.ActualDate = new Date();
      }
    }
    if (updates.OwnerUserID !== undefined) updateData.OwnerUserID = updates.OwnerUserID;
    if (updates.Position !== undefined) updateData.Position = updates.Position;

    // Log changes
    for (const [field, newValue] of Object.entries(updateData)) {
      logAction(AUDIT_ACTIONS.UPDATE, 'Milestone', milestoneID, field, milestone[field], newValue);
    }

    updateRowByID(SHEETS.MILESTONES, milestoneID, updateData);

    return this.getMilestoneByID(milestoneID);
  },

  /**
   * Delete milestone
   * @param {string} milestoneID
   * @returns {boolean}
   */
  deleteMilestone: function(milestoneID) {
    const milestone = this.getMilestoneByID(milestoneID);
    if (!milestone) {
      throw new Error('Milestone not found');
    }

    requireProjectEdit(milestone.ProjectID);

    const sheet = getSheet(SHEETS.MILESTONES);
    const rowIndex = findRowByID(SHEETS.MILESTONES, milestoneID);

    if (rowIndex) {
      sheet.deleteRow(rowIndex);
      logAction(AUDIT_ACTIONS.DELETE, 'Milestone', milestoneID, '', '', milestone.Title);
      return true;
    }

    return false;
  }
};
