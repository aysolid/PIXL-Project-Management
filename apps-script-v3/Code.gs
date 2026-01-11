/**
 * Code.gs
 * Main entry point and API routing
 */

/**
 * Web app entry point
 */
function doGet(e) {
  const token = e.parameter.token || '';

  // Check authentication
  const session = validateSession(token);

  if (!session.valid) {
    // Show login page
    return HtmlService.createHtmlOutputFromFile('login')
      .setTitle('PIXL Project Manager - Login')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }

  // Show main app
  const template = HtmlService.createTemplateFromFile('app');
  template.user = session.user;
  template.token = token;

  return template.evaluate()
    .setTitle('PIXL Project Manager')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/**
 * Main API router
 */
function api(action, params) {
  try {
    // Login doesn't require auth
    if (action === 'login') {
      return authenticateUser(params.username, params.password);
    }

    // Logout
    if (action === 'logout') {
      return { success: logout(params.token) };
    }

    // All other actions require authentication
    const session = validateSession(params.token);
    if (!session.valid) {
      throw new Error('Unauthorized - Please log in');
    }

    const user = session.user;

    // Route to appropriate handler
    switch (action) {
      // User operations
      case 'getUsers':
        if (!isAdmin(user)) throw new Error('Admin only');
        return Users.getAll();

      case 'createUser':
        if (!isAdmin(user)) throw new Error('Admin only');
        return Users.create(
          params.username,
          params.password,
          params.name,
          params.email,
          params.role
        );

      case 'updateUser':
        if (!isAdmin(user)) throw new Error('Admin only');
        return Users.update(params.userID, params.updates);

      // Project operations
      case 'getMyProjects':
        return Projects.getByUser(user.UserID);

      case 'getAllProjects':
        if (!isAdmin(user)) throw new Error('Admin only');
        return Projects.getAll();

      case 'getProject':
        const project = Projects.getByID(params.projectID);
        if (!canAccessProject(user, params.projectID)) {
          throw new Error('Access denied');
        }
        return project;

      case 'createProject':
        return Projects.create(params.name, params.description, user.UserID);

      case 'updateProject':
        if (!canAccessProject(user, params.projectID)) {
          throw new Error('Access denied');
        }
        return Projects.update(params.projectID, params.updates);

      case 'addProjectMember':
        const proj = Projects.getByID(params.projectID);
        if (proj.Owner !== user.UserID && !isAdmin(user)) {
          throw new Error('Only project owner or admin can add members');
        }
        return Projects.addMember(params.projectID, params.userID);

      case 'removeProjectMember':
        const p = Projects.getByID(params.projectID);
        if (p.Owner !== user.UserID && !isAdmin(user)) {
          throw new Error('Only project owner or admin can remove members');
        }
        return Projects.removeMember(params.projectID, params.userID);

      // Task operations
      case 'getMyTasks':
        return Tasks.getByUser(user.UserID);

      case 'getProjectTasks':
        if (!canAccessProject(user, params.projectID)) {
          throw new Error('Access denied');
        }
        return Tasks.getByProject(params.projectID);

      case 'getTask':
        return Tasks.getByID(params.taskID);

      case 'createTask':
        if (!canAccessProject(user, params.projectID)) {
          throw new Error('Access denied');
        }
        return Tasks.create(
          params.projectID,
          params.title,
          params.description,
          params.assignedTo,
          user.UserID,
          params.priority,
          params.dueDate
        );

      case 'updateTask':
        return Tasks.update(params.taskID, params.updates);

      case 'deleteTask':
        return Tasks.delete(params.taskID);

      // Dashboard data
      case 'getDashboard':
        const myProjects = Projects.getByUser(user.UserID);
        const myTasks = Tasks.getByUser(user.UserID);

        return {
          user: user,
          projects: myProjects,
          tasks: myTasks,
          stats: {
            totalProjects: myProjects.length,
            activeTasks: myTasks.filter(t => t.Status !== 'Done').length,
            completedTasks: myTasks.filter(t => t.Status === 'Done').length
          }
        };

      default:
        throw new Error('Unknown action: ' + action);
    }

  } catch (error) {
    Logger.log(`API Error [${action}]: ${error.message}`);
    return { error: error.message };
  }
}
