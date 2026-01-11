/**
 * Auth.gs
 * Simple authentication system
 */

// Session expiration: 24 hours
const SESSION_EXPIRATION = 86400;

/**
 * Hash password using SHA-256
 */
function hashPassword(password) {
  const rawHash = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    password,
    Utilities.Charset.UTF_8
  );

  return rawHash.map(function(byte) {
    const v = (byte < 0) ? 256 + byte : byte;
    return ("0" + v.toString(16)).slice(-2);
  }).join('');
}

/**
 * Generate session token
 */
function generateToken() {
  return 'session_' + generateID();
}

/**
 * Authenticate user
 */
function authenticateUser(username, password) {
  try {
    const user = Users.getByUsername(username);

    if (!user) {
      return { success: false, message: 'Invalid username or password' };
    }

    if (!user.Active) {
      return { success: false, message: 'Account is inactive' };
    }

    const passwordHash = hashPassword(password);
    if (passwordHash !== user.PasswordHash) {
      return { success: false, message: 'Invalid username or password' };
    }

    // Create session
    const token = generateToken();
    const expiresAt = new Date(Date.now() + (SESSION_EXPIRATION * 1000)).getTime();

    const userProperties = PropertiesService.getUserProperties();
    userProperties.setProperty(token, JSON.stringify({
      userID: user.UserID,
      username: user.Username,
      name: user.Name,
      role: user.Role,
      expiresAt: expiresAt
    }));

    // Return success with token and user info (without password hash)
    return {
      success: true,
      token: token,
      user: {
        UserID: user.UserID,
        Username: user.Username,
        Name: user.Name,
        Email: user.Email,
        Role: user.Role
      }
    };

  } catch (error) {
    Logger.log('Auth error: ' + error.message);
    return { success: false, message: 'Authentication failed' };
  }
}

/**
 * Validate session token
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

    // Check expiration
    if (session.expiresAt < Date.now()) {
      userProperties.deleteProperty(token);
      return { valid: false, user: null };
    }

    // Get fresh user data
    const user = Users.getByID(session.userID);

    if (!user || !user.Active) {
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
 * Logout - destroy session
 */
function logout(token) {
  if (!token) return false;

  try {
    const userProperties = PropertiesService.getUserProperties();
    userProperties.deleteProperty(token);
    return true;
  } catch (error) {
    Logger.log('Logout error: ' + error.message);
    return false;
  }
}

/**
 * Check if user is admin
 */
function isAdmin(user) {
  return user && user.Role === ROLES.ADMIN;
}

/**
 * Check if user can access project
 */
function canAccessProject(user, projectID) {
  if (isAdmin(user)) return true;

  const project = Projects.getByID(projectID);
  if (!project) return false;

  return project.Owner === user.UserID ||
         (project.Members && project.Members.includes(user.UserID));
}
