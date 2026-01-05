/**
 * services/NotificationService.gs
 * Notification queue and email delivery service
 */

const NotificationService = {
  /**
   * Queue a notification
   * @param {string} userID
   * @param {string} type
   * @param {string} title
   * @param {string} message
   * @param {string} entityType
   * @param {string} entityID
   * @returns {Object}
   */
  queueNotification: function(userID, type, title, message, entityType = '', entityID = '') {
    const user = UserService.getUserByID(userID);
    if (!user) return null;

    // Check user notification preferences
    const prefs = user.NotificationPrefs || {};

    // Skip if user has disabled this type
    if (type === NOTIFICATION_TYPES.DIGEST_DAILY && !prefs.daily) return null;
    if (type === NOTIFICATION_TYPES.DIGEST_WEEKLY && !prefs.weekly) return null;
    if (type === NOTIFICATION_TYPES.MENTION && !prefs.mentions) return null;

    const notificationID = generateUUID();
    const now = new Date();

    const row = [
      notificationID,
      userID,
      type,
      title,
      message,
      entityType,
      entityID,
      false,
      '',
      false,
      '',
      now
    ];

    appendRows(SHEETS.NOTIFICATIONS, [row]);

    return {
      NotificationID: notificationID,
      UserID: userID,
      Type: type,
      Title: title,
      Message: message,
      EntityType: entityType,
      EntityID: entityID
    };
  },

  /**
   * Process notification queue (send unsent notifications)
   * @returns {number} Number of notifications sent
   */
  sendNotifications: function() {
    const config = getConfig(CONFIG_KEYS.NOTIFICATION_ENABLED);
    if (config !== 'true') {
      Logger.log('Notifications disabled');
      return 0;
    }

    const data = batchGetSheetData(SHEETS.NOTIFICATIONS);
    let sentCount = 0;

    for (let i = 1; i < data.length; i++) {
      const [notificationID, userID, type, title, message, entityType, entityID,
        sent, sentAt, read, readAt, createdAt] = data[i];

      if (!sent) {
        try {
          const user = UserService.getUserByID(userID);
          if (user && user.Email) {
            this.sendEmail(user.Email, title, message, entityType, entityID);

            // Mark as sent
            updateRowByID(SHEETS.NOTIFICATIONS, notificationID, {
              Sent: true,
              SentAt: new Date()
            });

            sentCount++;
          }
        } catch (error) {
          Logger.log(`Error sending notification ${notificationID}: ${error.message}`);
        }
      }
    }

    Logger.log(`Sent ${sentCount} notifications`);
    return sentCount;
  },

  /**
   * Send email
   * @param {string} email
   * @param {string} subject
   * @param {string} body
   * @param {string} entityType
   * @param {string} entityID
   */
  sendEmail: function(email, subject, body, entityType = '', entityID = '') {
    const appURL = ScriptApp.getService().getUrl();
    let fullBody = body;

    // Add link if entity provided
    if (entityType && entityID) {
      fullBody += `\n\nView in app: ${appURL}#/${entityType.toLowerCase()}/${entityID}`;
    } else {
      fullBody += `\n\nView app: ${appURL}`;
    }

    fullBody += '\n\n---\nPIXL Lab Project Manager';

    try {
      MailApp.sendEmail({
        to: email,
        subject: `[PIXL PM] ${subject}`,
        body: fullBody
      });
    } catch (error) {
      Logger.log(`Error sending email to ${email}: ${error.message}`);
      throw error;
    }
  },

  /**
   * Generate daily digest for user
   * @param {string} userID
   * @returns {boolean}
   */
  generateDailyDigest: function(userID) {
    const user = UserService.getUserByID(userID);
    if (!user) return false;

    const prefs = user.NotificationPrefs || {};
    if (!prefs.daily) return false;

    // Get user's tasks
    const tasks = TaskService.getTasksByUser(userID);

    const dueToday = tasks.filter(t => {
      if (!t.DueDate) return false;
      const due = new Date(t.DueDate);
      const today = new Date();
      due.setHours(0, 0, 0, 0);
      today.setHours(0, 0, 0, 0);
      return due.getTime() === today.getTime() && t.Status !== 'Done';
    });

    const overdue = tasks.filter(t => isOverdue(t.DueDate) && t.Status !== 'Done');

    const dueSoon = tasks.filter(t => isDueSoon(t.DueDate, 3) && t.Status !== 'Done');

    if (dueToday.length === 0 && overdue.length === 0 && dueSoon.length === 0) {
      return false; // Nothing to report
    }

    let message = `Good morning, ${user.Name}!\n\nHere's your task summary:\n\n`;

    if (overdue.length > 0) {
      message += `⚠️ OVERDUE (${overdue.length}):\n`;
      overdue.forEach(t => {
        message += `  - ${t.Title} (due ${formatDate(t.DueDate)})\n`;
      });
      message += '\n';
    }

    if (dueToday.length > 0) {
      message += `📅 DUE TODAY (${dueToday.length}):\n`;
      dueToday.forEach(t => {
        message += `  - ${t.Title}\n`;
      });
      message += '\n';
    }

    if (dueSoon.length > 0) {
      message += `📌 DUE SOON (${dueSoon.length}):\n`;
      dueSoon.forEach(t => {
        message += `  - ${t.Title} (due ${formatDate(t.DueDate)})\n`;
      });
    }

    this.queueNotification(
      userID,
      NOTIFICATION_TYPES.DIGEST_DAILY,
      'Your Daily Task Digest',
      message,
      '',
      ''
    );

    return true;
  },

  /**
   * Generate weekly summary for user
   * @param {string} userID
   * @returns {boolean}
   */
  generateWeeklyDigest: function(userID) {
    const user = UserService.getUserByID(userID);
    if (!user) return false;

    const prefs = user.NotificationPrefs || {};
    if (!prefs.weekly) return false;

    // Get user's accessible projects
    const projects = ProjectService.getAllProjects();

    let message = `Weekly Summary for ${user.Name}\n\n`;

    // Projects summary
    const activeProjects = projects.filter(p => p.Status === 'Active');
    message += `📊 Active Projects: ${activeProjects.length}\n\n`;

    // Tasks completed this week
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);

    const allTasks = TaskService.getTasksByUser(userID);
    const completedThisWeek = allTasks.filter(t =>
      t.CompletedDate && new Date(t.CompletedDate) >= weekAgo
    );

    message += `✅ Tasks Completed This Week: ${completedThisWeek.length}\n\n`;

    // Upcoming deadlines
    const upcomingTasks = allTasks.filter(t =>
      isDueSoon(t.DueDate, 7) && t.Status !== 'Done'
    );

    if (upcomingTasks.length > 0) {
      message += `📅 Upcoming This Week (${upcomingTasks.length}):\n`;
      upcomingTasks.slice(0, 5).forEach(t => {
        message += `  - ${t.Title} (due ${formatDate(t.DueDate)})\n`;
      });
    }

    this.queueNotification(
      userID,
      NOTIFICATION_TYPES.DIGEST_WEEKLY,
      'Your Weekly Summary',
      message,
      '',
      ''
    );

    return true;
  }
};
