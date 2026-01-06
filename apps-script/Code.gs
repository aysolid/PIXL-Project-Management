/**
 * Code.gs
 * Main entry point and API routing for PIXL Lab Project Management System
 * with custom username/password authentication
 */

/**
 * Web app entry point - serve HTML
 * Shows login page or main app based on authentication
 * @param {Object} e - Event object
 * @returns {HtmlOutput}
 */
function doGet(e) {
  const token = e.parameter.token || '';

  // Check if user is authenticated
  const auth = checkAuth(token);

  if (!auth.authorized) {
    // Show login page
    return HtmlService.createHtmlOutputFromFile('login')
      .setTitle('PIXL Lab Project Manager - Login')
      .setFaviconUrl('https://www.gstatic.com/images/branding/product/1x/apps_script_48dp.png')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }

  // User is authenticated - serve main application
  const template = HtmlService.createTemplateFromFile('index');
  template.user = auth.user;
  template.token = token;

  return template.evaluate()
    .setTitle('PIXL Lab Project Manager')
    .setFaviconUrl('https://www.gstatic.com/images/branding/product/1x/apps_script_48dp.png')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/**
 * Include HTML files (for modular HTML)
 * @param {string} filename
 * @returns {string}
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/**
 * Main API router - handles all client-side requests
 * @param {string} action
 * @param {Object} params
 * @returns {Object}
 */
function apiRoute(action, params) {
  try {
    // Authentication actions don't require auth
    if (action === 'login') {
      return authenticateUser(params.username, params.password);
    }

    if (action === 'logout') {
      return { success: destroySession(params.token) };
    }

    // All other actions require authentication
    const token = params.token || '';
    const auth = checkAuth(token);

    if (!auth.authorized) {
      throw new Error('Unauthorized - Please log in again');
    }

    const currentUser = auth.user;

    // Route to appropriate service
    switch (action) {
      // User operations
      case 'getUsers':
        requireRole(currentUser.UserID, [ROLES.PI, ROLES.LAB_MANAGER]);
        return UserService.getAllUsers();
      case 'getUser':
        return UserService.getUserByID(params.userID);
      case 'createUser':
        requireRole(currentUser.UserID, [ROLES.PI, ROLES.LAB_MANAGER]);
        return UserService.createUser(params);
      case 'updateUser':
        requireRole(currentUser.UserID, [ROLES.PI, ROLES.LAB_MANAGER]);
        return UserService.updateUser(params.userID, params.updates);
      case 'searchUsers':
        return UserService.searchUsers(params.query);
      case 'updatePassword':
        // Users can update their own password, admins can update any password
        if (currentUser.UserID !== params.userID) {
          requireRole(currentUser.UserID, [ROLES.PI, ROLES.LAB_MANAGER]);
        }
        return UserService.updatePassword(params.userID, params.newPassword);

      // Project operations
      case 'getProjects':
        return ProjectService.getAllProjects(params.filters);
      case 'getProject':
        return ProjectService.getProjectByID(params.projectID);
      case 'createProject':
        requireRole(currentUser.UserID, [ROLES.PI, ROLES.LAB_MANAGER, ROLES.PROJECT_LEAD]);
        return ProjectService.createProject(params);
      case 'updateProject':
        return ProjectService.updateProject(params.projectID, params.updates);
      case 'archiveProject':
        return ProjectService.archiveProject(params.projectID);
      case 'getProjectMembers':
        return ProjectService.getProjectMembers(params.projectID);
      case 'addProjectMember':
        requireProjectEdit(currentUser.UserID, params.projectID);
        return ProjectService.addProjectMember(params.projectID, params.userID, params.role, params.canEdit);
      case 'removeProjectMember':
        requireProjectEdit(currentUser.UserID, params.projectID);
        return ProjectService.removeProjectMember(params.projectID, params.userID);
      case 'getProjectStats':
        return ProjectService.getProjectStats(params.projectID);

      // Task operations
      case 'getTasksByProject':
        return TaskService.getTasksByProject(params.projectID, params.filters);
      case 'getTask':
        return TaskService.getTaskByID(params.taskID);
      case 'getTasksByUser':
        return TaskService.getTasksByUser(params.userID, params.filters);
      case 'createTask':
        return TaskService.createTask(params);
      case 'updateTask':
        return TaskService.updateTask(params.taskID, params.updates);
      case 'deleteTask':
        return TaskService.deleteTask(params.taskID);
      case 'updateTaskStatus':
        return TaskService.updateTaskStatus(params.taskID, params.status);
      case 'assignTask':
        return TaskService.assignTask(params.taskID, params.userID);
      case 'updateChecklist':
        return TaskService.updateChecklist(params.taskID, params.checklist);
      case 'getSubtasks':
        return TaskService.getSubtasks(params.taskID);
      case 'createSubtask':
        return TaskService.createSubtask(params.parentTaskID, params);

      // Comment operations
      case 'getComments':
        return CommentService.getComments(params.entityType, params.entityID);
      case 'createComment':
        return CommentService.createComment(params.entityType, params.entityID, params.content);
      case 'updateComment':
        return CommentService.updateComment(params.commentID, params.content);
      case 'deleteComment':
        return CommentService.deleteComment(params.commentID);

      // Milestone operations
      case 'getMilestones':
        return MilestoneService.getMilestonesByProject(params.projectID);
      case 'createMilestone':
        return MilestoneService.createMilestone(params);
      case 'updateMilestone':
        return MilestoneService.updateMilestone(params.milestoneID, params.updates);
      case 'deleteMilestone':
        return MilestoneService.deleteMilestone(params.milestoneID);

      // Deliverable operations
      case 'getDeliverables':
        return DeliverableService.getAllDeliverables(params.projectID);
      case 'createDeliverable':
        return DeliverableService.createDeliverable(params);
      case 'updateDeliverable':
        return DeliverableService.updateDeliverable(params.deliverableID, params.updates);
      case 'deleteDeliverable':
        return DeliverableService.deleteDeliverable(params.deliverableID);

      // Session operations
      case 'getSessionsByProject':
        return SessionService.getSessionsByProject(params.projectID);
      case 'getSession':
        return SessionService.getSessionByID(params.sessionID);
      case 'createSession':
        return SessionService.createSession(params);
      case 'updateSession':
        return SessionService.updateSession(params.sessionID, params.updates);
      case 'deleteSession':
        return SessionService.deleteSession(params.sessionID);

      // Equipment operations
      case 'getEquipment':
        return EquipmentService.getAllEquipment(params.filters);
      case 'createEquipment':
        return EquipmentService.createEquipment(params);
      case 'updateEquipment':
        return EquipmentService.updateEquipment(params.equipmentID, params.updates);
      case 'checkOutEquipment':
        return EquipmentService.checkOut(params.equipmentID, params);
      case 'returnEquipment':
        return EquipmentService.returnEquipment(params.checkoutID, params);
      case 'getActiveCheckouts':
        return EquipmentService.getActiveCheckouts();

      // Intake operations
      case 'getIntakes':
        return IntakeService.getAllIntakes(params.filters);
      case 'getIntake':
        return IntakeService.getIntakeByID(params.intakeID);
      case 'submitIntake':
        return IntakeService.submitIntake(params);
      case 'triageIntake':
        requireRole(currentUser.UserID, [ROLES.PI, ROLES.LAB_MANAGER, ROLES.PROJECT_LEAD]);
        return IntakeService.triageIntake(params.intakeID, params);
      case 'updateIntakeStatus':
        return IntakeService.updateIntakeStatus(params.intakeID, params.status);
      case 'convertIntakeToTask':
        return IntakeService.convertToTask(params.intakeID);

      // Wiki operations
      case 'getWikiPages':
        return WikiService.getWikiPages(params.projectID);
      case 'getWikiPage':
        return WikiService.getWikiPageByID(params.wikiID);
      case 'getWikiPageBySlug':
        return WikiService.getWikiPageBySlug(params.slug, params.projectID);
      case 'createWikiPage':
        return WikiService.createWikiPage(params);
      case 'updateWikiPage':
        return WikiService.updateWikiPage(params.wikiID, params.updates);
      case 'deleteWikiPage':
        return WikiService.deleteWikiPage(params.wikiID);

      // Dashboard operations
      case 'getMyWork':
        return DashboardView.getMyWork(currentUser.UserID);
      case 'getThisWeekInLab':
        return DashboardView.getThisWeekInLab();
      case 'getProjectHealth':
        requireRole(currentUser.UserID, [ROLES.PI, ROLES.LAB_MANAGER]);
        return DashboardView.getProjectHealth();
      case 'getOpsBoard':
        return DashboardView.getOpsBoard();
      case 'getDeliverablesTracker':
        return DashboardView.getDeliverablesTracker();

      // Activity/audit operations
      case 'getAuditLog':
        requireRole(currentUser.UserID, [ROLES.PI, ROLES.LAB_MANAGER]);
        return getAuditLog(params.entityType, params.entityID);
      case 'getProjectActivity':
        return formatActivityLog(getProjectActivity(params.projectID));
      case 'getRecentActivity':
        return formatActivityLog(getRecentActivity(params.limit || 20));

      // Auth/permissions
      case 'getCurrentUser':
        return currentUser;
      case 'getPermissions':
        return getPermissions(currentUser.UserID);

      // Config
      case 'getConfig':
        return {
          appName: getConfig(CONFIG_KEYS.APP_NAME),
          projectStatuses: (getConfig(CONFIG_KEYS.PROJECT_STATUSES) || '').split(','),
          taskStatuses: (getConfig(CONFIG_KEYS.TASK_STATUSES) || '').split(','),
          intakeStatuses: (getConfig(CONFIG_KEYS.INTAKE_STATUSES) || '').split(','),
          deliverableStatuses: (getConfig(CONFIG_KEYS.DELIVERABLE_STATUSES) || '').split(','),
          sessionStatuses: (getConfig(CONFIG_KEYS.SESSION_STATUSES) || '').split(','),
          equipmentStatuses: (getConfig(CONFIG_KEYS.EQUIPMENT_STATUSES) || '').split(','),
          priorities: PRIORITIES,
          riskLevels: RISK_LEVELS,
          roles: Object.values(ROLES),
          intakeFormTypes: INTAKE_FORM_TYPES,
          deliverableTypes: DELIVERABLE_TYPES
        };

      default:
        throw new Error(`Unknown action: ${action}`);
    }
  } catch (error) {
    Logger.log(`API Error [${action}]: ${error.message}`);
    return { error: error.message };
  }
}

/**
 * Get user info for template
 * @returns {Object}
 */
function getUserInfo() {
  // Not used in new auth system - keeping for compatibility
  return null;
}
