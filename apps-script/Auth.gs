/**
 * Auth.gs
 * Custom username/password authorization and permission checking
 * for PIXL Lab Project Management System
 */

// Session token expiration (in seconds) - 24 hours
const SESSION_EXPIRATION = 86400;

/**
 * Hash a password using SHA-256
 * @param {string} password - Plain text password
 * @returns {string} Hashed password (hex string)
 */
function hashPassword(password) {
  const rawHash = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    password,
    Utilities.Charset.UTF_8
  );

  // Convert byte array to hex string
  return rawHash.map(function(byte) {
    const v = (byte < 0) ? 256 + byte : byte;
    return ("0" + v.toString(16)).slice(-2);
  }).join('');
}

/**
 * Generate a random session token
 * @returns {string}
 */
function generateSessionToken() {
  return 'session_' + generateUUID();
}

/**
 * Authenticate user with username and password
 * @param {string} username
 * @param {string} password
 * @returns {Object} {success: boolean, token: string, user: Object, message: string}
 */
function authenticateUser(username, password) {
  try {
    // Get user by username
    const user = UserService.getUserByUsername(username);

    if (!user) {
      return {
        success: false,
        token: null,
        user: null,
        message: 'Invalid username or password'
      };
    }

    // Check if account is active
    if (!user.Active) {
      return {
        success: false,
        token: null,
        user: user,
        message: 'Your account has been deactivated. Please contact the lab manager.'
      };
    }

    // Verify password
    const passwordHash = hashPassword(password);
    if (passwordHash !== user.PasswordHash) {
      return {
        success: false,
        token: null,
        user: null,
        message: 'Invalid username or password'
      };
    }

    // Create session
    const token = generateSessionToken();
    const expiresAt = new Date(Date.now() + (SESSION_EXPIRATION * 1000)).getTime();

    // Store session in PropertiesService
    const userProperties = PropertiesService.getUserProperties();
    userProperties.setProperty(token, JSON.stringify({
      userID: user.UserID,
      username: user.Username,
      email: user.Email,
      name: user.Name,
      role: user.Role,
      expiresAt: expiresAt
    }));

    // Update last login
    UserService.updateLastLogin(user.UserID);

    return {
      success: true,
      token: token,
      user: user,
      message: 'Login successful'
    };

  } catch (error) {
    Logger.log('Authentication error: ' + error.message);
    return {
      success: false,
      token: null,
      user: null,
      message: 'An error occurred during authentication'
    };
  }
}

/**
 * Validate session token and get user
 * @param {string} token
 * @returns {Object} {valid: boolean, user: Object}
 */
function validateSession(token) {
  if (!token) {
    return { valid: false, user: null };
  }

  try {
    const userProperties = PropertiesService.getUserProperties();
    const sessionData = userProperties.getProperty(token);

    if (!sessionData) {
      return { valid: false, user: null };
    }

    const session = JSON.parse(sessionData);

    // Check if session expired
    if (session.expiresAt < Date.now()) {
      // Remove expired session
      userProperties.deleteProperty(token);
      return { valid: false, user: null };
    }

    // Get fresh user data from sheet
    const user = UserService.getUserByID(session.userID);

    if (!user || !user.Active) {
      // User deleted or deactivated - invalidate session
      userProperties.deleteProperty(token);
      return { valid: false, user: null };
    }

    return { valid: true, user: user };

  } catch (error) {
    Logger.log('Session validation error: ' + error.message);
    return { valid: false, user: null };
  }
}

/**
 * Destroy session (logout)
 * @param {string} token
 * @returns {boolean}
 */
function destroySession(token) {
  if (!token) return false;

  try {
    const userProperties = PropertiesService.getUserProperties();
    userProperties.deleteProperty(token);
    return true;
  } catch (error) {
    Logger.log('Session destruction error: ' + error.message);
    return false;
  }
}

/**
 * Check if current request is authorized (for use in doGet/doPost)
 * @param {Object} e - Event object with parameter.token
 * @returns {Object} {authorized: boolean, user: Object, message: string}
 */
function checkAuth(token) {
  if (!token) {
    return {
      authorized: false,
      user: null,
      message: 'No session token provided. Please log in.'
    };
  }

  const validation = validateSession(token);

  if (!validation.valid) {
    return {
      authorized: false,
      user: null,
      message: 'Invalid or expired session. Please log in again.'
    };
  }

  return {
    authorized: true,
    user: validation.user,
    message: 'Authorized'
  };
}

/**
 * Get current user from session token
 * @param {string} token
 * @returns {Object|null}
 */
function getCurrentUser(token) {
  const validation = validateSession(token);
  return validation.valid ? validation.user : null;
}

/**
 * Get user role
 * @param {string} userID
 * @returns {string|null}
 */
function getUserRole(userID) {
  const user = UserService.getUserByID(userID);
  return user ? user.Role : null;
}

/**
 * Check if user has specific role
 * @param {string} userID
 * @param {string|Array} roles - Single role or array of roles
 * @returns {boolean}
 */
function hasRole(userID, roles) {
  const userRole = getUserRole(userID);
  if (!userRole) return false;

  if (Array.isArray(roles)) {
    return roles.includes(userRole);
  }

  return userRole === roles;
}

/**
 * Check if user is admin (PI or Lab Manager)
 * @param {string} userID
 * @returns {boolean}
 */
function isAdmin(userID) {
  return hasRole(userID, [ROLES.PI, ROLES.LAB_MANAGER]);
}

/**
 * Check if user can access a project
 * @param {string} userID
 * @param {string} projectID
 * @returns {boolean}
 */
function canAccessProject(userID, projectID) {
  // Admins can access all projects
  if (isAdmin(userID)) {
    return true;
  }

  // Check if user is a project member
  const user = UserService.getUserByID(userID);
  if (!user) return false;

  const membership = ProjectService.getProjectMembership(projectID, user.UserID);
  return membership !== null;
}

/**
 * Check if user can edit a project
 * @param {string} userID
 * @param {string} projectID
 * @returns {boolean}
 */
function canEditProject(userID, projectID) {
  // Admins can edit all projects
  if (isAdmin(userID)) {
    return true;
  }

  const user = UserService.getUserByID(userID);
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
 * @param {string} userID
 * @param {string} taskID
 * @returns {boolean}
 */
function canEditTask(userID, taskID) {
  const task = TaskService.getTaskByID(taskID);
  if (!task) return false;

  // Check project edit permission
  if (canEditProject(userID, task.ProjectID)) {
    return true;
  }

  // Task assignee can edit their own task
  const user = UserService.getUserByID(userID);
  if (user && task.AssignedTo === user.UserID) {
    return true;
  }

  return false;
}

/**
 * Check if user can triage intakes
 * @param {string} userID
 * @returns {boolean}
 */
function canTriageIntakes(userID) {
  return hasRole(userID, [ROLES.PI, ROLES.LAB_MANAGER, ROLES.PROJECT_LEAD]);
}

/**
 * Check if user can manage users
 * @param {string} userID
 * @returns {boolean}
 */
function canManageUsers(userID) {
  return hasRole(userID, [ROLES.PI, ROLES.LAB_MANAGER]);
}

/**
 * Check if user can access sensitive data (participant info, etc.)
 * @param {string} userID
 * @param {string} sessionID
 * @returns {boolean}
 */
function canAccessSensitiveData(userID, sessionID = null) {
  // Only PI and Lab Manager can access sensitive data
  if (isAdmin(userID)) {
    return true;
  }

  // Session facilitator can access their session data
  if (sessionID) {
    const session = SessionService.getSessionByID(sessionID);
    const user = UserService.getUserByID(userID);
    if (session && user && session.FacilitatorUserID === user.UserID) {
      return true;
    }
  }

  return false;
}

/**
 * Require specific role (throws error if not authorized)
 * @param {string} userID
 * @param {string|Array} roles
 * @throws {Error}
 */
function requireRole(userID, roles) {
  if (!hasRole(userID, roles)) {
    const roleList = Array.isArray(roles) ? roles.join(', ') : roles;
    throw new Error(`Unauthorized. Required role: ${roleList}`);
  }
}

/**
 * Require project access (throws error if not authorized)
 * @param {string} userID
 * @param {string} projectID
 * @throws {Error}
 */
function requireProjectAccess(userID, projectID) {
  if (!canAccessProject(userID, projectID)) {
    throw new Error('You do not have access to this project');
  }
}

/**
 * Require project edit permission (throws error if not authorized)
 * @param {string} userID
 * @param {string} projectID
 * @throws {Error}
 */
function requireProjectEdit(userID, projectID) {
  if (!canEditProject(userID, projectID)) {
    throw new Error('You do not have permission to edit this project');
  }
}

/**
 * Get user's accessible projects
 * @param {string} userID
 * @returns {Array} Array of ProjectIDs
 */
function getAccessibleProjects(userID) {
  // Admins can see all projects
  if (isAdmin(userID)) {
    return ProjectService.getAllProjects().map(p => p.ProjectID);
  }

  const user = UserService.getUserByID(userID);
  if (!user) return [];

  // Get projects where user is a member
  const data = batchGetSheetData(SHEETS.PROJECT_MEMBERS);
  const projectIDs = [];

  for (let i = 1; i < data.length; i++) {
    const [membershipID, projectID, userIDCol, role, canEdit, addedBy, addedAt, removedAt] = data[i];

    if (userIDCol === user.UserID && !removedAt) {
      projectIDs.push(projectID);
    }
  }

  return projectIDs;
}

/**
 * Filter projects by user access
 * @param {Array} projects - Array of project objects
 * @param {string} userID
 * @returns {Array} Filtered projects
 */
function filterProjectsByAccess(projects, userID) {
  if (isAdmin(userID)) {
    return projects;
  }

  const accessibleIDs = getAccessibleProjects(userID);
  return projects.filter(p => accessibleIDs.includes(p.ProjectID));
}

/**
 * Get permission summary for user
 * @param {string} userID
 * @returns {Object}
 */
function getPermissions(userID) {
  const user = UserService.getUserByID(userID);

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
    isAdmin: isAdmin(userID),
    canCreateProjects: hasRole(userID, [ROLES.PI, ROLES.LAB_MANAGER, ROLES.PROJECT_LEAD]),
    canManageUsers: canManageUsers(userID),
    canTriageIntakes: canTriageIntakes(userID),
    role: user.Role,
    userID: user.UserID,
    email: user.Email,
    name: user.Name
  };
}
