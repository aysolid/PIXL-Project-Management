/**
 * services/UserService.gs
 * User management CRUD service
 */

const UserService = {
  /**
   * Get all active users
   * @returns {Array}
   */
  getAllUsers: function() {
    const data = batchGetSheetData(SHEETS.USERS);
    const users = [];

    for (let i = 1; i < data.length; i++) {
      const [userID, email, username, name, role, active, passwordHash, avatarURL, notificationPrefs, createdAt, lastLoginAt] = data[i];

      if (active) {
        users.push({
          UserID: userID,
          Email: email,
          Username: username,
          Name: name,
          Role: role,
          Active: active,
          PasswordHash: passwordHash,
          AvatarURL: avatarURL,
          NotificationPrefs: parseJSON(notificationPrefs, { daily: true, weekly: true, mentions: true }),
          CreatedAt: createdAt,
          LastLoginAt: lastLoginAt
        });
      }
    }

    return users;
  },

  /**
   * Get user by ID
   * @param {string} userID
   * @returns {Object|null}
   */
  getUserByID: function(userID) {
    const data = batchGetSheetData(SHEETS.USERS);

    for (let i = 1; i < data.length; i++) {
      const [id, email, username, name, role, active, passwordHash, avatarURL, notificationPrefs, createdAt, lastLoginAt] = data[i];

      if (id === userID) {
        return {
          UserID: id,
          Email: email,
          Username: username,
          Name: name,
          Role: role,
          Active: active,
          PasswordHash: passwordHash,
          AvatarURL: avatarURL,
          NotificationPrefs: parseJSON(notificationPrefs, {}),
          CreatedAt: createdAt,
          LastLoginAt: lastLoginAt
        };
      }
    }

    return null;
  },

  /**
   * Get user by email
   * @param {string} email
   * @returns {Object|null}
   */
  getUserByEmail: function(email) {
    const data = batchGetSheetData(SHEETS.USERS);

    for (let i = 1; i < data.length; i++) {
      const [userID, userEmail, username, name, role, active, passwordHash, avatarURL, notificationPrefs, createdAt, lastLoginAt] = data[i];

      if (userEmail.toLowerCase() === email.toLowerCase()) {
        return {
          UserID: userID,
          Email: userEmail,
          Username: username,
          Name: name,
          Role: role,
          Active: active,
          PasswordHash: passwordHash,
          AvatarURL: avatarURL,
          NotificationPrefs: parseJSON(notificationPrefs, {}),
          CreatedAt: createdAt,
          LastLoginAt: lastLoginAt
        };
      }
    }

    return null;
  },

  /**
   * Get user by username
   * @param {string} username
   * @returns {Object|null}
   */
  getUserByUsername: function(username) {
    const data = batchGetSheetData(SHEETS.USERS);

    for (let i = 1; i < data.length; i++) {
      const [userID, email, userName, name, role, active, passwordHash, avatarURL, notificationPrefs, createdAt, lastLoginAt] = data[i];

      if (userName && userName.toLowerCase() === username.toLowerCase()) {
        return {
          UserID: userID,
          Email: email,
          Username: userName,
          Name: name,
          Role: role,
          Active: active,
          PasswordHash: passwordHash,
          AvatarURL: avatarURL,
          NotificationPrefs: parseJSON(notificationPrefs, {}),
          CreatedAt: createdAt,
          LastLoginAt: lastLoginAt
        };
      }
    }

    return null;
  },

  /**
   * Create new user
   * @param {Object} userData - Must include Username, Password, Email, Name, Role
   * @returns {Object} Created user
   */
  createUser: function(userData) {
    // Only admins can create users
    // Note: This check is handled at API level since we need session context

    if (!userData.Username) {
      throw new Error('Username is required');
    }

    if (!userData.Password) {
      throw new Error('Password is required');
    }

    if (!validateEmail(userData.Email)) {
      throw new Error('Invalid email address');
    }

    // Check if username already exists
    if (this.getUserByUsername(userData.Username)) {
      throw new Error('Username already exists');
    }

    // Check if email already exists
    if (this.getUserByEmail(userData.Email)) {
      throw new Error('User with this email already exists');
    }

    const userID = generateUUID();
    const now = new Date();
    const passwordHash = hashPassword(userData.Password);

    const row = [
      userID,
      userData.Email,
      userData.Username,
      userData.Name || userData.Email,
      userData.Role || ROLES.RA,
      true, // Active
      passwordHash,
      userData.AvatarURL || '',
      JSON.stringify(userData.NotificationPrefs || { daily: true, weekly: true, mentions: true }),
      now,
      ''
    ];

    appendRows(SHEETS.USERS, [row]);
    logAction(AUDIT_ACTIONS.CREATE, ENTITY_TYPES.USER, userID, '', '', userData.Username);

    return this.getUserByID(userID);
  },

  /**
   * Update user password
   * @param {string} userID
   * @param {string} newPassword
   * @returns {boolean}
   */
  updatePassword: function(userID, newPassword) {
    const user = this.getUserByID(userID);
    if (!user) {
      throw new Error('User not found');
    }

    const passwordHash = hashPassword(newPassword);
    updateRowByID(SHEETS.USERS, userID, { PasswordHash: passwordHash });
    logAction(AUDIT_ACTIONS.UPDATE, ENTITY_TYPES.USER, userID, 'Password', '***', '***');

    return true;
  },

  /**
   * Update user
   * @param {string} userID
   * @param {Object} updates
   * @returns {Object} Updated user
   */
  updateUser: function(userID, updates) {
    requireRole([ROLES.PI, ROLES.LAB_MANAGER]);

    const user = this.getUserByID(userID);
    if (!user) {
      throw new Error('User not found');
    }

    const updateData = {};

    if (updates.Name !== undefined) updateData.Name = updates.Name;
    if (updates.Role !== undefined) updateData.Role = updates.Role;
    if (updates.Active !== undefined) updateData.Active = updates.Active;
    if (updates.AvatarURL !== undefined) updateData.AvatarURL = updates.AvatarURL;
    if (updates.NotificationPrefs !== undefined) {
      updateData.NotificationPrefs = JSON.stringify(updates.NotificationPrefs);
    }

    // Log changes
    for (const [field, newValue] of Object.entries(updateData)) {
      logAction(AUDIT_ACTIONS.UPDATE, ENTITY_TYPES.PROJECT, userID, field, user[field], newValue);
    }

    updateRowByID(SHEETS.USERS, userID, updateData);

    return this.getUserByID(userID);
  },

  /**
   * Update last login timestamp
   * @param {string} userID
   */
  updateLastLogin: function(userID) {
    updateRowByID(SHEETS.USERS, userID, { LastLoginAt: new Date() });
  },

  /**
   * Deactivate user
   * @param {string} userID
   * @returns {boolean}
   */
  deactivateUser: function(userID) {
    requireRole([ROLES.PI, ROLES.LAB_MANAGER]);

    const user = this.getUserByID(userID);
    if (!user) {
      throw new Error('User not found');
    }

    logAction(AUDIT_ACTIONS.UPDATE, ENTITY_TYPES.PROJECT, userID, 'Active', true, false);

    return updateRowByID(SHEETS.USERS, userID, { Active: false });
  },

  /**
   * Get users by role
   * @param {string} role
   * @returns {Array}
   */
  getUsersByRole: function(role) {
    return this.getAllUsers().filter(u => u.Role === role);
  },

  /**
   * Search users by name or email
   * @param {string} query
   * @returns {Array}
   */
  searchUsers: function(query) {
    const lowerQuery = query.toLowerCase();
    return this.getAllUsers().filter(u =>
      u.Name.toLowerCase().includes(lowerQuery) ||
      u.Email.toLowerCase().includes(lowerQuery)
    );
  }
};
