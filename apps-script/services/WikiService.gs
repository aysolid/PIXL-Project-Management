/**
 * services/WikiService.gs
 * Wiki/documentation CRUD service
 */

const WikiService = {
  /**
   * Get wiki pages (optionally filtered by project)
   * @param {string} projectID - null for global wiki
   * @returns {Array}
   */
  getWikiPages: function(projectID = null) {
    if (projectID) {
      requireProjectAccess(projectID);
    }

    const data = batchGetSheetData(SHEETS.WIKI);
    const pages = [];

    for (let i = 1; i < data.length; i++) {
      const [wikiID, projID, title, slug, content, type, parentWikiID, position,
        createdBy, createdAt, updatedBy, updatedAt, archived] = data[i];

      // Filter by project (null = global wiki)
      if (projectID !== null && projID !== projectID) continue;
      if (projectID === null && projID !== '') continue;

      if (!archived) {
        pages.push({
          WikiID: wikiID,
          ProjectID: projID,
          Title: title,
          Slug: slug,
          Content: content,
          Type: type,
          ParentWikiID: parentWikiID,
          Position: position,
          CreatedBy: createdBy,
          CreatedAt: createdAt,
          UpdatedBy: updatedBy,
          UpdatedAt: updatedAt
        });
      }
    }

    // Sort by position
    pages.sort((a, b) => a.Position - b.Position);

    return pages;
  },

  /**
   * Get wiki page by ID
   * @param {string} wikiID
   * @returns {Object|null}
   */
  getWikiPageByID: function(wikiID) {
    const data = batchGetSheetData(SHEETS.WIKI);

    for (let i = 1; i < data.length; i++) {
      const [id, projectID, title, slug, content, type, parentWikiID, position,
        createdBy, createdAt, updatedBy, updatedAt, archived] = data[i];

      if (id === wikiID) {
        if (projectID) {
          requireProjectAccess(projectID);
        }

        return {
          WikiID: id,
          ProjectID: projectID,
          Title: title,
          Slug: slug,
          Content: content,
          Type: type,
          ParentWikiID: parentWikiID,
          Position: position,
          CreatedBy: createdBy,
          CreatedAt: createdAt,
          UpdatedBy: updatedBy,
          UpdatedAt: updatedAt,
          Archived: archived
        };
      }
    }

    return null;
  },

  /**
   * Get wiki page by slug
   * @param {string} slug
   * @param {string} projectID
   * @returns {Object|null}
   */
  getWikiPageBySlug: function(slug, projectID = null) {
    if (projectID) {
      requireProjectAccess(projectID);
    }

    const data = batchGetSheetData(SHEETS.WIKI);

    for (let i = 1; i < data.length; i++) {
      const [wikiID, projID, title, pageSlug, content, type, parentWikiID, position,
        createdBy, createdAt, updatedBy, updatedAt, archived] = data[i];

      const projectMatches = (projectID === null && projID === '') || (projID === projectID);

      if (pageSlug === slug && projectMatches && !archived) {
        return {
          WikiID: wikiID,
          ProjectID: projID,
          Title: title,
          Slug: pageSlug,
          Content: content,
          Type: type,
          ParentWikiID: parentWikiID,
          Position: position,
          CreatedBy: createdBy,
          CreatedAt: createdAt,
          UpdatedBy: updatedBy,
          UpdatedAt: updatedAt
        };
      }
    }

    return null;
  },

  /**
   * Create wiki page
   * @param {Object} pageData
   * @returns {Object}
   */
  createWikiPage: function(pageData) {
    if (pageData.ProjectID) {
      requireProjectEdit(pageData.ProjectID);
    } else {
      // Global wiki requires admin
      if (!isAdmin(getCurrentUser().email)) {
        throw new Error('Only admins can create global wiki pages');
      }
    }

    const currentUser = getCurrentUser();
    const wikiID = generateUUID();
    const now = new Date();

    // Generate slug from title
    const slug = pageData.Slug || this.generateSlug(pageData.Title);

    // Check slug uniqueness
    if (this.getWikiPageBySlug(slug, pageData.ProjectID || null)) {
      throw new Error('A page with this slug already exists');
    }

    const row = [
      wikiID,
      pageData.ProjectID || '',
      pageData.Title || 'Untitled Page',
      slug,
      pageData.Content || '',
      pageData.Type || 'Overview',
      pageData.ParentWikiID || '',
      pageData.Position || 0,
      currentUser.userID,
      now,
      '',
      '',
      false
    ];

    appendRows(SHEETS.WIKI, [row]);
    logAction(AUDIT_ACTIONS.CREATE, ENTITY_TYPES.WIKI, wikiID, '', '', pageData.Title);

    return this.getWikiPageByID(wikiID);
  },

  /**
   * Update wiki page
   * @param {string} wikiID
   * @param {Object} updates
   * @returns {Object}
   */
  updateWikiPage: function(wikiID, updates) {
    const page = this.getWikiPageByID(wikiID);
    if (!page) {
      throw new Error('Wiki page not found');
    }

    if (page.ProjectID) {
      requireProjectEdit(page.ProjectID);
    } else {
      if (!isAdmin(getCurrentUser().email)) {
        throw new Error('Only admins can edit global wiki pages');
      }
    }

    const currentUser = getCurrentUser();
    const updateData = {
      UpdatedBy: currentUser.userID,
      UpdatedAt: new Date()
    };

    if (updates.Title !== undefined) updateData.Title = updates.Title;
    if (updates.Slug !== undefined) updateData.Slug = updates.Slug;
    if (updates.Content !== undefined) updateData.Content = updates.Content;
    if (updates.Type !== undefined) updateData.Type = updates.Type;
    if (updates.ParentWikiID !== undefined) updateData.ParentWikiID = updates.ParentWikiID;
    if (updates.Position !== undefined) updateData.Position = updates.Position;

    // Log changes
    for (const [field, newValue] of Object.entries(updateData)) {
      if (field !== 'UpdatedBy' && field !== 'UpdatedAt') {
        logAction(AUDIT_ACTIONS.UPDATE, ENTITY_TYPES.WIKI, wikiID, field, page[field], newValue);
      }
    }

    updateRowByID(SHEETS.WIKI, wikiID, updateData);

    return this.getWikiPageByID(wikiID);
  },

  /**
   * Delete wiki page
   * @param {string} wikiID
   * @returns {boolean}
   */
  deleteWikiPage: function(wikiID) {
    const page = this.getWikiPageByID(wikiID);
    if (!page) {
      throw new Error('Wiki page not found');
    }

    if (page.ProjectID) {
      requireProjectEdit(page.ProjectID);
    } else {
      if (!isAdmin(getCurrentUser().email)) {
        throw new Error('Only admins can delete global wiki pages');
      }
    }

    logAction(AUDIT_ACTIONS.DELETE, ENTITY_TYPES.WIKI, wikiID, 'Archived', false, true);

    return updateRowByID(SHEETS.WIKI, wikiID, { Archived: true });
  },

  /**
   * Generate URL-friendly slug from title
   * @param {string} title
   * @returns {string}
   */
  generateSlug: function(title) {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
};
