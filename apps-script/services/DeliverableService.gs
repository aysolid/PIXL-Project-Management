/**
 * services/DeliverableService.gs
 * Deliverable tracking CRUD service
 */

const DeliverableService = {
  /**
   * Get all deliverables (optionally filtered by project)
   * @param {string} projectID - Optional project filter
   * @returns {Array}
   */
  getAllDeliverables: function(projectID = null) {
    const currentUser = getCurrentUser();
    const accessibleProjects = getAccessibleProjects(currentUser.email);

    const data = batchGetSheetData(SHEETS.DELIVERABLES);
    const deliverables = [];

    for (let i = 1; i < data.length; i++) {
      const [deliverableID, projID, title, type, status, ownerUserID, dueDate,
        submittedDate, artifactURL, notes, createdAt, updatedAt] = data[i];

      // Filter by project if specified
      if (projectID && projID !== projectID) continue;

      // Filter by access
      if (!accessibleProjects.includes(projID)) continue;

      deliverables.push({
        DeliverableID: deliverableID,
        ProjectID: projID,
        Title: title,
        Type: type,
        Status: status,
        OwnerUserID: ownerUserID,
        DueDate: dueDate,
        SubmittedDate: submittedDate,
        ArtifactURL: artifactURL,
        Notes: notes,
        CreatedAt: createdAt,
        UpdatedAt: updatedAt
      });
    }

    return deliverables;
  },

  /**
   * Get deliverable by ID
   * @param {string} deliverableID
   * @returns {Object|null}
   */
  getDeliverableByID: function(deliverableID) {
    const data = batchGetSheetData(SHEETS.DELIVERABLES);

    for (let i = 1; i < data.length; i++) {
      const [id, projectID, title, type, status, ownerUserID, dueDate,
        submittedDate, artifactURL, notes, createdAt, updatedAt] = data[i];

      if (id === deliverableID) {
        requireProjectAccess(projectID);

        return {
          DeliverableID: id,
          ProjectID: projectID,
          Title: title,
          Type: type,
          Status: status,
          OwnerUserID: ownerUserID,
          DueDate: dueDate,
          SubmittedDate: submittedDate,
          ArtifactURL: artifactURL,
          Notes: notes,
          CreatedAt: createdAt,
          UpdatedAt: updatedAt
        };
      }
    }

    return null;
  },

  /**
   * Create deliverable
   * @param {Object} deliverableData
   * @returns {Object}
   */
  createDeliverable: function(deliverableData) {
    requireProjectEdit(deliverableData.ProjectID);

    const deliverableID = generateUUID();
    const now = new Date();

    const row = [
      deliverableID,
      deliverableData.ProjectID,
      deliverableData.Title || 'Untitled Deliverable',
      deliverableData.Type || 'Other',
      deliverableData.Status || 'Not Started',
      deliverableData.OwnerUserID || '',
      parseDate(deliverableData.DueDate) || '',
      '',
      deliverableData.ArtifactURL || '',
      deliverableData.Notes || '',
      now,
      now
    ];

    appendRows(SHEETS.DELIVERABLES, [row]);
    logAction(AUDIT_ACTIONS.CREATE, ENTITY_TYPES.DELIVERABLE, deliverableID, '', '', deliverableData.Title);

    return this.getDeliverableByID(deliverableID);
  },

  /**
   * Update deliverable
   * @param {string} deliverableID
   * @param {Object} updates
   * @returns {Object}
   */
  updateDeliverable: function(deliverableID, updates) {
    const deliverable = this.getDeliverableByID(deliverableID);
    if (!deliverable) {
      throw new Error('Deliverable not found');
    }

    requireProjectEdit(deliverable.ProjectID);

    const updateData = {
      UpdatedAt: new Date()
    };

    if (updates.Title !== undefined) updateData.Title = updates.Title;
    if (updates.Type !== undefined) updateData.Type = updates.Type;
    if (updates.Status !== undefined) {
      updateData.Status = updates.Status;
      if (updates.Status === 'Submitted' && !updates.SubmittedDate) {
        updateData.SubmittedDate = new Date();
      }
    }
    if (updates.OwnerUserID !== undefined) updateData.OwnerUserID = updates.OwnerUserID;
    if (updates.DueDate !== undefined) updateData.DueDate = parseDate(updates.DueDate) || '';
    if (updates.SubmittedDate !== undefined) updateData.SubmittedDate = parseDate(updates.SubmittedDate) || '';
    if (updates.ArtifactURL !== undefined) updateData.ArtifactURL = updates.ArtifactURL;
    if (updates.Notes !== undefined) updateData.Notes = updates.Notes;

    // Log changes
    for (const [field, newValue] of Object.entries(updateData)) {
      if (field !== 'UpdatedAt') {
        logAction(AUDIT_ACTIONS.UPDATE, ENTITY_TYPES.DELIVERABLE, deliverableID, field, deliverable[field], newValue);
      }
    }

    updateRowByID(SHEETS.DELIVERABLES, deliverableID, updateData);

    return this.getDeliverableByID(deliverableID);
  },

  /**
   * Delete deliverable
   * @param {string} deliverableID
   * @returns {boolean}
   */
  deleteDeliverable: function(deliverableID) {
    const deliverable = this.getDeliverableByID(deliverableID);
    if (!deliverable) {
      throw new Error('Deliverable not found');
    }

    requireProjectEdit(deliverable.ProjectID);

    const sheet = getSheet(SHEETS.DELIVERABLES);
    const rowIndex = findRowByID(SHEETS.DELIVERABLES, deliverableID);

    if (rowIndex) {
      sheet.deleteRow(rowIndex);
      logAction(AUDIT_ACTIONS.DELETE, ENTITY_TYPES.DELIVERABLE, deliverableID, '', '', deliverable.Title);
      return true;
    }

    return false;
  }
};
