/**
 * Triggers.gs
 * Time-based trigger functions for PIXL Lab Project Management System
 */

/**
 * Run daily tasks (set trigger for 8:00 AM)
 */
function runDailyTasks() {
  Logger.log('Starting daily tasks...');

  try {
    // Generate daily digests for all active users
    const users = UserService.getAllUsers();
    let digestCount = 0;

    users.forEach(user => {
      if (NotificationService.generateDailyDigest(user.UserID)) {
        digestCount++;
      }
    });

    Logger.log(`Generated ${digestCount} daily digests`);

    // Send queued notifications
    const sentCount = NotificationService.sendNotifications();
    Logger.log(`Sent ${sentCount} notifications`);

    // Check for tasks due today and send reminders
    checkTasksDueToday();

    // Check for sessions scheduled today
    checkSessionsToday();

  } catch (error) {
    Logger.log(`Error in daily tasks: ${error.message}`);
  }

  Logger.log('Daily tasks complete');
}

/**
 * Run weekly tasks (set trigger for Sunday 6:00 PM)
 */
function runWeeklyTasks() {
  Logger.log('Starting weekly tasks...');

  try {
    // Generate weekly summaries for all active users
    const users = UserService.getAllUsers();
    let summaryCount = 0;

    users.forEach(user => {
      if (NotificationService.generateWeeklyDigest(user.UserID)) {
        summaryCount++;
      }
    });

    Logger.log(`Generated ${summaryCount} weekly summaries`);

    // Send queued notifications
    NotificationService.sendNotifications();

    // Check for stale projects
    checkStaleProjects();

    // Check for overdue equipment checkouts
    checkOverdueCheckouts();

    // Archive old completed tasks
    archiveOldTasks();

  } catch (error) {
    Logger.log(`Error in weekly tasks: ${error.message}`);
  }

  Logger.log('Weekly tasks complete');
}

/**
 * Run hourly tasks (set trigger for every hour)
 */
function runHourlyTasks() {
  try {
    // Process notification queue
    NotificationService.sendNotifications();

    // Check for newly blocked tasks
    const blockedTasks = TaskService.getBlockedTasks();
    if (blockedTasks.length > 0) {
      Logger.log(`Found ${blockedTasks.length} blocked tasks`);
    }

  } catch (error) {
    Logger.log(`Error in hourly tasks: ${error.message}`);
  }
}

/**
 * Check for tasks due today and send reminders
 */
function checkTasksDueToday() {
  const users = UserService.getAllUsers();

  users.forEach(user => {
    const tasks = TaskService.getTasksByUser(user.UserID, { dueToday: true });

    if (tasks.length > 0) {
      let message = `You have ${tasks.length} task(s) due today:\n\n`;

      tasks.forEach(task => {
        message += `- ${task.Title}\n`;
      });

      NotificationService.queueNotification(
        user.UserID,
        NOTIFICATION_TYPES.TASK_DUE,
        'Tasks Due Today',
        message,
        '',
        ''
      );
    }
  });
}

/**
 * Check for sessions scheduled today
 */
function checkSessionsToday() {
  const projects = ProjectService.getAllProjects();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  projects.forEach(project => {
    const sessions = SessionService.getSessionsByProject(project.ProjectID);

    sessions.forEach(session => {
      const sessionDate = new Date(session.SessionDate);
      sessionDate.setHours(0, 0, 0, 0);

      if (sessionDate.getTime() === today.getTime() && session.Status === 'Scheduled') {
        // Notify facilitator
        NotificationService.queueNotification(
          session.FacilitatorUserID,
          NOTIFICATION_TYPES.SESSION_REMINDER,
          'Session Today',
          `Session scheduled today: ${session.Title} at ${session.Location}`,
          ENTITY_TYPES.SESSION,
          session.SessionID
        );
      }
    });
  });
}

/**
 * Check for stale projects (no activity in X days)
 */
function checkStaleProjects() {
  const staleThreshold = parseInt(getConfig('STALE_PROJECT_DAYS') || '14');
  const projects = ProjectService.getAllProjects({ status: 'Active' });

  const now = new Date();
  const staleDate = new Date();
  staleDate.setDate(now.getDate() - staleThreshold);

  const staleProjects = projects.filter(p => {
    const lastUpdate = new Date(p.LastUpdateDate);
    return lastUpdate < staleDate;
  });

  if (staleProjects.length > 0) {
    // Notify admins
    const admins = UserService.getAllUsers().filter(u =>
      [ROLES.PI, ROLES.LAB_MANAGER].includes(u.Role)
    );

    admins.forEach(admin => {
      let message = `${staleProjects.length} project(s) have had no activity in ${staleThreshold}+ days:\n\n`;

      staleProjects.forEach(p => {
        message += `- ${p.Title} (last update: ${formatDate(p.LastUpdateDate)})\n`;
      });

      NotificationService.queueNotification(
        admin.UserID,
        NOTIFICATION_TYPES.PROJECT_UPDATE,
        'Stale Projects Alert',
        message,
        '',
        ''
      );
    });
  }
}

/**
 * Check for overdue equipment checkouts
 */
function checkOverdueCheckouts() {
  const overdueCheckouts = EquipmentService.getOverdueCheckouts();

  if (overdueCheckouts.length > 0) {
    // Notify lab managers
    const managers = UserService.getUsersByRole(ROLES.LAB_MANAGER);

    managers.forEach(manager => {
      let message = `${overdueCheckouts.length} equipment checkout(s) are overdue:\n\n`;

      overdueCheckouts.forEach(checkout => {
        const equipment = EquipmentService.getEquipmentByID(checkout.EquipmentID);
        const user = UserService.getUserByID(checkout.UserID);
        message += `- ${equipment.Name} (checked out by ${user.Name}, due ${formatDate(checkout.ExpectedReturnDate)})\n`;
      });

      NotificationService.queueNotification(
        manager.UserID,
        'EquipmentOverdue',
        'Overdue Equipment Checkouts',
        message,
        '',
        ''
      );
    });
  }
}

/**
 * Archive old completed tasks
 */
function archiveOldTasks() {
  const archiveThreshold = parseInt(getConfig('ARCHIVE_COMPLETED_DAYS') || '90');
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - archiveThreshold);

  const data = batchGetSheetData(SHEETS.TASKS);
  let archivedCount = 0;

  for (let i = 1; i < data.length; i++) {
    const [taskID, projectID, parentTaskID, title, description, status, priority,
      assignedTo, dueDate, startDate, completedDate, estimatedHours, actualHours,
      tags, blockedBy, blockedReason, checklistJSON, recurringRule, position,
      createdAt, createdBy, updatedAt, archived] = data[i];

    if (status === 'Done' && completedDate && new Date(completedDate) < cutoffDate && !archived) {
      updateRowByID(SHEETS.TASKS, taskID, { Archived: true });
      archivedCount++;
    }
  }

  if (archivedCount > 0) {
    Logger.log(`Archived ${archivedCount} old completed tasks`);
  }
}

/**
 * Install triggers (run this once manually)
 */
function installTriggers() {
  // Delete existing triggers
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(trigger => ScriptApp.deleteTrigger(trigger));

  // Daily trigger (8:00 AM)
  ScriptApp.newTrigger('runDailyTasks')
    .timeBased()
    .atHour(8)
    .everyDays(1)
    .create();

  // Weekly trigger (Sunday 6:00 PM)
  ScriptApp.newTrigger('runWeeklyTasks')
    .timeBased()
    .onWeekDay(ScriptApp.WeekDay.SUNDAY)
    .atHour(18)
    .create();

  // Hourly trigger
  ScriptApp.newTrigger('runHourlyTasks')
    .timeBased()
    .everyHours(1)
    .create();

  Logger.log('Triggers installed successfully');
  SpreadsheetApp.getUi().alert('Triggers installed! Daily, weekly, and hourly tasks are now scheduled.');
}
