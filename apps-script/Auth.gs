/**
 * Auth.gs
 * Authorization and permission checking for PIXL Lab Project Management System
 */

/**
 * Check if current user is authorized to use the app
 * @returns {Object} {authorized: boolean, user: Object, message: string}
 */
function checkAuth() {
  const email = Session.getActiveUser().getEmail();

  if (!email) {
    return {
      authorized: false,
      user: null,
      message: 'No user email found. Please sign in with a Google account.'
    };
  }

  // Check if user exists and is active
  const user = UserService.getUserByEmail(email);

  if (!user) {
    return {
      authorized: false,
      user: null,
      message: 'You are not authorized to access this application. Please contact the lab manager.'
    };
  }

  if (!user.Active) {
    return {
      authorized: false,
      user: user,
      message: 'Your account has been deactivated. Please contact the lab manager.'
    };
  }

  // Update last login
  UserService.updateLastLogin(user.UserID);

  return {
    authorized: true,
    user: user,
    message: 'Authorized'
  };
}

/**
 * Get user role
 * @param {string} email
 * @returns {string|null}
 */
function getUserRole(email) {
  const user = UserService.getUserByEmail(email);
  return user ? user.Role : null;
}

/**
 * Check if user has specific role
 * @param {string} email
 * @param {string|Array} roles - Single role or array of roles
 * @returns {boolean}
 */
function hasRole(email, roles) {
  const userRole = getUserRole(email);
  if (!userRole) return false;

  if (Array.isArray(roles)) {
    return roles.includes(userRole);
  }

  return userRole === roles;
}

/**
 * Check if user is admin (PI or Lab Manager)
 * @param {string} email
 * @returns {boolean}
 */
function isAdmin(email) {
  return hasRole(email, [ROLES.PI, ROLES.LAB_MANAGER]);
}

/**
 * Check if user can access a project
 * @param {string} email
 * @param {string} projectID
 * @returns {boolean}
 */
function canAccessProject(email, projectID) {
  // Admins can access all projects
  if (isAdmin(email)) {
    return true;
  }

  // Check if user is a project member
  const user = UserService.getUserByEmail(email);
  if (!user) return false;

  const membership = ProjectService.getProjectMembership(projectID, user.UserID);
  return membership !== null;
}

/**
 * Check if user can edit a project
 * @param {string} email
 * @param {string} projectID
 * @returns {boolean}
 */
function canEditProject(email, projectID) {
  // Admins can edit all projects
  if (isAdmin(email)) {
    return true;
  }

  const user = UserService.getUserByEmail(email);
  if (!user) return false;

  // Check if user is project lead
  const project = ProjectService.getProjectByID(projectID);
  if (project && project.LeadUserID === user.UserID) {
    return true;
  }

  // Check if user has edit permission as member
  const membership = ProjectService.getProjectMembership(projectID, user.UserID);
  return membership && membership.CanEdit;
}

/**
 * Check if user can edit a task
 * @param {string} email
 * @param {string} taskID
 * @returns {boolean}
 */
function canEditTask(email, taskID) {
  const task = TaskService.getTaskByID(taskID);
  if (!task) return false;

  // Check project edit permission
  if (canEditProject(email, task.ProjectID)) {
    return true;
  }

  // Task assignee can edit their own task
  const user = UserService.getUserByEmail(email);
  if (user && task.AssignedTo === user.UserID) {
    return true;
  }

  return false;
}

/**
 * Check if user can triage intakes
 * @param {string} email
 * @returns {boolean}
 */
function canTriageIntakes(email) {
  return hasRole(email, [ROLES.PI, ROLES.LAB_MANAGER, ROLES.PROJECT_LEAD]);
}

/**
 * Check if user can manage users
 * @param {string} email
 * @returns {boolean}
 */
function canManageUsers(email) {
  return hasRole(email, [ROLES.PI, ROLES.LAB_MANAGER]);
}

/**
 * Check if user can access sensitive data (participant info, etc.)
 * @param {string} email
 * @param {string} sessionID
 * @returns {boolean}
 */
function canAccessSensitiveData(email, sessionID = null) {
  // Only PI and Lab Manager can access sensitive data
  if (isAdmin(email)) {
    return true;
  }

  // Session facilitator can access their session data
  if (sessionID) {
    const session = SessionService.getSessionByID(sessionID);
    const user = UserService.getUserByEmail(email);
    if (session && user && session.FacilitatorUserID === user.UserID) {
      return true;
    }
  }

  return false;
}

/**
 * Require specific role (throws error if not authorized)
 * @param {string|Array} roles
 * @throws {Error}
 */
function requireRole(roles) {
  const email = Session.getActiveUser().getEmail();

  if (!hasRole(email, roles)) {
    const roleList = Array.isArray(roles) ? roles.join(', ') : roles;
    throw new Error(`Unauthorized. Required role: ${roleList}`);
  }
}

/**
 * Require project access (throws error if not authorized)
 * @param {string} projectID
 * @throws {Error}
 */
function requireProjectAccess(projectID) {
  const email = Session.getActiveUser().getEmail();

  if (!canAccessProject(email, projectID)) {
    throw new Error('You do not have access to this project');
  }
}

/**
 * Require project edit permission (throws error if not authorized)
 * @param {string} projectID
 * @throws {Error}
 */
function requireProjectEdit(projectID) {
  const email = Session.getActiveUser().getEmail();

  if (!canEditProject(email, projectID)) {
    throw new Error('You do not have permission to edit this project');
  }
}

/**
 * Get user's accessible projects
 * @param {string} email
 * @returns {Array} Array of ProjectIDs
 */
function getAccessibleProjects(email) {
  // Admins can see all projects
  if (isAdmin(email)) {
    return ProjectService.getAllProjects().map(p => p.ProjectID);
  }

  const user = UserService.getUserByEmail(email);
  if (!user) return [];

  // Get projects where user is a member
  const data = batchGetSheetData(SHEETS.PROJECT_MEMBERS);
  const projectIDs = [];

  for (let i = 1; i < data.length; i++) {
    const [membershipID, projectID, userID, role, canEdit, addedBy, addedAt, removedAt] = data[i];

    if (userID === user.UserID && !removedAt) {
      projectIDs.push(projectID);
    }
  }

  return projectIDs;
}

/**
 * Filter projects by user access
 * @param {Array} projects - Array of project objects
 * @param {string} email
 * @returns {Array} Filtered projects
 */
function filterProjectsByAccess(projects, email) {
  if (isAdmin(email)) {
    return projects;
  }

  const accessibleIDs = getAccessibleProjects(email);
  return projects.filter(p => accessibleIDs.includes(p.ProjectID));
}

/**
 * Get permission summary for user
 * @param {string} email
 * @returns {Object}
 */
function getPermissions(email) {
  const user = UserService.getUserByEmail(email);

  if (!user) {
    return {
      isAdmin: false,
      canCreateProjects: false,
      canManageUsers: false,
      canTriageIntakes: false,
      role: null
    };
  }

  return {
    isAdmin: isAdmin(email),
    canCreateProjects: hasRole(email, [ROLES.PI, ROLES.LAB_MANAGER, ROLES.PROJECT_LEAD]),
    canManageUsers: canManageUsers(email),
    canTriageIntakes: canTriageIntakes(email),
    role: user.Role,
    userID: user.UserID,
    email: user.Email,
    name: user.Name
  };
}
