/**
 * views/DashboardView.gs
 * Dashboard data aggregation and views
 */

const DashboardView = {
  /**
   * Get "My Work" dashboard data
   * @returns {Object}
   */
  getMyWork: function() {
    const currentUser = getCurrentUser();

    const tasks = TaskService.getTasksByUser(currentUser.userID);
    const projects = ProjectService.getAllProjects();

    const dueToday = tasks.filter(t => {
      if (!t.DueDate) return false;
      const due = new Date(t.DueDate);
      const today = new Date();
      due.setHours(0, 0, 0, 0);
      today.setHours(0, 0, 0, 0);
      return due.getTime() === today.getTime() && t.Status !== 'Done';
    });

    const overdue = tasks.filter(t => isOverdue(t.DueDate) && t.Status !== 'Done');
    const inProgress = tasks.filter(t => t.Status === 'In Progress');
    const blocked = tasks.filter(t => t.Status === 'Blocked');

    // Recent activity
    const activity = formatActivityLog(getUserActivity(currentUser.userID, 10));

    return {
      user: currentUser,
      stats: {
        totalTasks: tasks.length,
        dueToday: dueToday.length,
        overdue: overdue.length,
        inProgress: inProgress.length,
        blocked: blocked.length,
        myProjects: projects.length
      },
      tasks: {
        dueToday,
        overdue,
        inProgress,
        blocked
      },
      projects,
      activity
    };
  },

  /**
   * Get "This Week in Lab" dashboard data
   * @returns {Object}
   */
  getThisWeekInLab: function() {
    const allProjects = ProjectService.getAllProjects();

    // Get all tasks from accessible projects
    let allTasks = [];
    allProjects.forEach(project => {
      const tasks = TaskService.getTasksByProject(project.ProjectID);
      allTasks = allTasks.concat(tasks);
    });

    // This week's date range
    const now = new Date();
    const weekAgo = new Date();
    weekAgo.setDate(now.getDate() - 7);
    const weekAhead = new Date();
    weekAhead.setDate(now.getDate() + 7);

    const completedThisWeek = allTasks.filter(t =>
      t.CompletedDate && new Date(t.CompletedDate) >= weekAgo
    );

    const dueThisWeek = allTasks.filter(t => {
      if (!t.DueDate || t.Status === 'Done') return false;
      const due = new Date(t.DueDate);
      return due >= now && due <= weekAhead;
    });

    // Get upcoming sessions
    let sessions = [];
    allProjects.forEach(project => {
      const projectSessions = SessionService.getSessionsByProject(project.ProjectID);
      sessions = sessions.concat(projectSessions.filter(s => {
        const sessionDate = new Date(s.SessionDate);
        return sessionDate >= now && sessionDate <= weekAhead;
      }));
    });

    // Active checkouts
    const checkouts = EquipmentService.getActiveCheckouts();

    return {
      stats: {
        activeProjects: allProjects.filter(p => p.Status === 'Active').length,
        completedThisWeek: completedThisWeek.length,
        dueThisWeek: dueThisWeek.length,
        sessionsScheduled: sessions.length,
        equipmentOut: checkouts.length
      },
      upcomingDeadlines: dueThisWeek.slice(0, 10),
      upcomingSessions: sessions,
      activeCheckouts: checkouts
    };
  },

  /**
   * Get "Project Health" dashboard data
   * @returns {Object}
   */
  getProjectHealth: function() {
    const projects = ProjectService.getAllProjects();

    const staleThreshold = parseInt(getConfig('STALE_PROJECT_DAYS') || '14');
    const now = new Date();
    const staleDate = new Date();
    staleDate.setDate(now.getDate() - staleThreshold);

    const atRisk = [];
    const needsAttention = [];
    const onTrack = [];

    projects.forEach(project => {
      if (project.Status !== 'Active') return;

      const stats = ProjectService.getProjectStats(project.ProjectID);
      const lastUpdate = new Date(project.LastUpdateDate);
      const isStale = lastUpdate < staleDate;

      const item = {
        ...project,
        stats,
        isStale
      };

      if (project.RiskLevel === 'High' || stats.blockedTasks > 0 || stats.overdueTasks > 3) {
        atRisk.push(item);
      } else if (project.RiskLevel === 'Medium' || isStale || stats.overdueTasks > 0) {
        needsAttention.push(item);
      } else {
        onTrack.push(item);
      }
    });

    return {
      atRisk,
      needsAttention,
      onTrack,
      summary: {
        total: projects.filter(p => p.Status === 'Active').length,
        atRisk: atRisk.length,
        needsAttention: needsAttention.length,
        onTrack: onTrack.length
      }
    };
  },

  /**
   * Get "Ops Board" dashboard data
   * @returns {Object}
   */
  getOpsBoard: function() {
    const equipmentIssues = IntakeService.getAllIntakes({
      formType: 'Equipment Issue',
      status: 'Submitted'
    });

    const overdueCheckouts = EquipmentService.getOverdueCheckouts();
    const maintenanceEquipment = EquipmentService.getAllEquipment({ status: 'Maintenance' });

    const pendingIntakes = IntakeService.getAllIntakes({ status: 'Submitted' });

    return {
      equipmentIssues,
      overdueCheckouts,
      maintenanceEquipment,
      pendingIntakes,
      stats: {
        equipmentIssues: equipmentIssues.length,
        overdueCheckouts: overdueCheckouts.length,
        inMaintenance: maintenanceEquipment.length,
        pendingRequests: pendingIntakes.length
      }
    };
  },

  /**
   * Get "Deliverables Tracker" dashboard data
   * @returns {Object}
   */
  getDeliverablesTracker: function() {
    const deliverables = DeliverableService.getAllDeliverables();

    const byType = {};
    DELIVERABLE_TYPES.forEach(type => {
      byType[type] = deliverables.filter(d => d.Type === type);
    });

    const upcoming = deliverables.filter(d => isDueSoon(d.DueDate, 30) && d.Status !== 'Complete');
    const overdue = deliverables.filter(d => isOverdue(d.DueDate) && d.Status !== 'Complete');

    return {
      byType,
      upcoming,
      overdue,
      stats: {
        total: deliverables.length,
        upcoming: upcoming.length,
        overdue: overdue.length,
        complete: deliverables.filter(d => d.Status === 'Complete').length
      }
    };
  }
};
