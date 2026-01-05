# PIXL Lab Project & Task Management System

A comprehensive project and task management web application built entirely with **Google Sheets + Google Apps Script**.

## 🎯 Overview

This is a production-ready internal tool designed for research labs to manage projects, tasks, study sessions, equipment, and team collaboration - all without any external databases or paid services.

### Key Features

✅ **Project Management** - Portfolio view, project health tracking, risk management
✅ **Task System** - Kanban boards, task dependencies, subtasks, checklists
✅ **Multiple Views** - List, Board, Calendar, Timeline/Gantt-light
✅ **Lab Wiki/SOPs** - Structured documentation and project playbooks
✅ **Intake Forms** - Standardized request forms with triage workflow
✅ **Study Sessions** - Session scheduling with auto-generated prep/upload/QC tasks
✅ **Equipment Management** - Inventory tracking and checkout system
✅ **Role-based Permissions** - PI, Lab Manager, Project Lead, RA, Guest roles
✅ **Smart Notifications** - Daily digests, weekly summaries, @mentions
✅ **Dashboards** - My Work, This Week in Lab, Project Health, Ops Board, Deliverables
✅ **Responsive Web UI** - Works on iOS, Android, Windows, and web browsers
✅ **Audit Logging** - Complete change tracking and activity feeds

## 🏗️ Architecture

**Backend:** Google Apps Script (JavaScript)
**Database:** Google Sheets (17 normalized tables)
**Frontend:** HTMLService (vanilla JS/CSS, no frameworks)
**Auth:** Google account-based with role permissions
**Hosting:** Apps Script Web App

### Why Google Sheets + Apps Script?

- ✅ Zero cost (free with Google Workspace)
- ✅ No external hosting or database needed
- ✅ Built-in auth via Google accounts
- ✅ Easy to backup (just download the spreadsheet)
- ✅ Familiar interface for admins
- ✅ Powerful scripting with Apps Script
- ✅ Automatic data persistence

## 📁 Project Structure

```
PIXL-Project-Management/
├── BLUEPRINT.md                    # Complete data model and architecture
├── DEPLOYMENT.md                   # Step-by-step deployment guide
├── ADMIN_GUIDE.md                  # Admin and user management guide
├── README.md                       # This file
└── apps-script/                    # All Apps Script code
    ├── Code.gs                     # Main entry point and API router
    ├── Config.gs                   # Configuration and constants
    ├── Utils.gs                    # Utility functions
    ├── Auth.gs                     # Authorization and permissions
    ├── AuditLog.gs                 # Audit logging service
    ├── Setup.gs                    # Installation and setup scripts
    ├── Triggers.gs                 # Time-based triggers
    ├── index.html                  # Frontend HTML/CSS/JS
    ├── services/                   # CRUD service modules
    │   ├── UserService.gs
    │   ├── ProjectService.gs
    │   ├── TaskService.gs
    │   ├── CommentService.gs
    │   ├── MilestoneService.gs
    │   ├── DeliverableService.gs
    │   ├── IntakeService.gs
    │   ├── SessionService.gs
    │   ├── EquipmentService.gs
    │   ├── WikiService.gs
    │   └── NotificationService.gs
    └── views/                      # Dashboard and report views
        └── DashboardView.gs
```

## 🚀 Quick Start

### Prerequisites

- Google account
- Admin/lab manager email

### Installation (5 minutes)

1. **Create Google Spreadsheet**
   - Go to [Google Sheets](https://sheets.google.com)
   - Create new blank spreadsheet
   - Name it "PIXL Lab Project Manager"

2. **Open Apps Script**
   - Extensions > Apps Script
   - Copy all `.gs` files from `apps-script/` directory
   - Copy `index.html` file

3. **Run Setup**
   ```
   Select function: setupSheets
   Click Run
   Authorize the script
   ```

4. **Add Admin User**
   ```
   Select function: setupDefaultUsers
   Click Run
   Enter your email and name
   ```

5. **Install Triggers**
   ```
   Select function: installTriggers
   Click Run
   ```

6. **Deploy Web App**
   - Deploy > New deployment > Web app
   - Execute as: Me
   - Who has access: Anyone with Google account
   - Copy the Web App URL

7. **Done!** Open the URL and start using the app.

📚 **Full deployment guide:** See [DEPLOYMENT.md](DEPLOYMENT.md)

## 📊 Data Model

The system uses 17 Google Sheets tabs as normalized tables:

- **Config** - System configuration and settings
- **Users** - User profiles and role assignments
- **Projects** - Core project records
- **Tasks** - Task/action items
- **Comments** - Comments on tasks/projects
- **Attachments** - File/link attachments
- **Milestones** - Project milestone tracking
- **Deliverables** - Grants, reports, posters, manuscripts
- **Sessions** - Study session scheduling (PIXL-specific)
- **Equipment** - Lab equipment inventory
- **Checkouts** - Equipment checkout log
- **Intakes** - Intake form submissions
- **Templates** - Project and task templates
- **Wiki** - Documentation and SOPs
- **Notifications** - Notification queue
- **AuditLog** - Change tracking
- **ProjectMembers** - Project team membership

📚 **Full schema:** See [BLUEPRINT.md](BLUEPRINT.md)

## 👥 User Roles & Permissions

| Role | Access Level |
|------|-------------|
| **PI** | Full access to all projects, manage users, triage intakes |
| **Lab Manager** | Full access to all projects, manage users and equipment |
| **Project Lead** | Full access to assigned projects, can triage intakes |
| **RA/Student** | Access to assigned projects, edit assigned tasks |
| **Guest** | Read-only access to assigned projects |

## 🎨 Features in Detail

### Dashboards

- **My Work** - Personal task list, overdue alerts, today's tasks
- **This Week in Lab** - Lab-wide summary, upcoming deadlines, sessions
- **Project Health** - At-risk projects, stale projects, on-track projects
- **Ops Board** - Equipment issues, admin tasks, procurement
- **Deliverables Tracker** - All grants/reports/posters/manuscripts

### Task Management

- **Quick Task** creation (title + due date + assignee)
- **Full Task** creation (all fields)
- **Subtasks** and nested hierarchies
- **Checklists** within tasks
- **Dependencies** (blocked by)
- **Attachments** (Drive links)
- **Comments** with @mentions
- **Recurring tasks** (via templates)

### Views

- **List View** - Sortable, filterable table
- **Kanban Board** - Drag-and-drop status changes (To Do → Doing → Review → Done)
- **Calendar View** - Tasks by due date, sessions by date
- **Timeline/Gantt** - Milestones and dependencies (simplified)

### Intake Forms

Standardized request workflows:
- Task/Project Request
- Equipment Issue/Repair
- Participant Scheduling
- IRB Change Request
- Analysis Request
- Poster/Manuscript Support

### PIXL-Specific Features

- **Study Sessions** - Schedule sessions with facilitator, location, equipment
- **Auto-generated tasks** - Prep → Run → Upload → QC
- **Equipment Checkout** - Link to sessions/projects, track condition
- **Research Templates** - One-click workflows for usability studies, interviews, game camps, etc.

### Notifications

- **Daily Digest** (8 AM) - Tasks due today, overdue tasks, upcoming tasks
- **Weekly Summary** (Sunday 6 PM) - Week recap, next week preview
- **Task Assigned** - When assigned to a task
- **@Mentions** - When mentioned in comments
- **Session Reminders** - Day-of session notifications
- **Stale Project Alerts** - Projects with no activity (admin only)

## 🔧 Customization

### Customize Statuses

Edit the **Config** tab in Google Sheets:
- `PROJECT_STATUSES`
- `TASK_STATUSES`
- `INTAKE_STATUSES`
- etc.

### Create Templates

Add rows to **Templates** tab with JSON structure:

```json
{
  "project": { "Title": "...", "Priority": "High" },
  "tasks": [
    { "Title": "...", "EstimatedHours": 8 }
  ],
  "milestones": [
    { "Title": "...", "Type": "IRB Approval" }
  ]
}
```

### Modify UI

Edit `index.html` to customize:
- Colors and branding
- Page layouts
- Navigation structure
- Additional features

## 📱 Responsive Design

The web app is fully responsive and works on:
- ✅ Desktop browsers (Chrome, Firefox, Safari, Edge)
- ✅ iOS (iPhone, iPad)
- ✅ Android (phone, tablet)
- ✅ Windows tablets

## 🔐 Security

- **Authentication:** Google account required
- **Authorization:** Role-based access control
- **Project-level permissions:** Users only see projects they're members of
- **Sensitive data protection:** Participant info restricted to PI/Lab Manager/Facilitator
- **Audit logging:** All changes tracked (who, what, when)
- **LockService:** Prevents race conditions in concurrent edits

## 📈 Performance

- **CacheService:** Speeds up config and user lookups
- **Batch operations:** All CRUD uses batch read/write (not per-cell)
- **Auto-archiving:** Completed tasks archived after 90 days
- **Optimized queries:** Dashboard views use filters to reduce data load

**Scales to:**
- ~50 active users
- ~100 active projects
- ~1,000 active tasks
- ~10,000 total records

For larger datasets, consider splitting data by year into separate sheets.

## 🧪 Testing Checklist

After deployment, test:

- ✅ User can log in (or sees "Unauthorized" if not in Users tab)
- ✅ Create project
- ✅ Add team member to project
- ✅ Create task
- ✅ Add comment with @mention
- ✅ Submit intake form
- ✅ Triage intake
- ✅ Create session
- ✅ Check out equipment
- ✅ View all dashboards
- ✅ Receive daily digest email (next morning)

## 🐛 Troubleshooting

**Users can't log in:**
- Check they're in Users tab with Active=TRUE
- Email must match exactly (case-sensitive)

**Triggers not running:**
- Apps Script editor > Triggers panel
- Re-run `installTriggers()` if needed
- Check execution logs for errors

**Data not saving:**
- Check Apps Script execution logs
- Verify spreadsheet permissions (Editor access)
- Look for LockService timeout errors

**Emails not sending:**
- `NOTIFICATION_ENABLED` must be `true` in Config
- Check user NotificationPrefs
- Gmail daily quota: 100 emails/day (free accounts)

📚 **Full troubleshooting guide:** See [ADMIN_GUIDE.md](ADMIN_GUIDE.md)

## 📚 Documentation

- **[BLUEPRINT.md](BLUEPRINT.md)** - Complete technical architecture and data model
- **[DEPLOYMENT.md](DEPLOYMENT.md)** - Step-by-step installation and deployment guide
- **[ADMIN_GUIDE.md](ADMIN_GUIDE.md)** - User management, customization, and best practices

## 🤝 Contributing

This is an internal tool for PIXL Lab. For questions or improvements:

1. Test changes in a copy of the spreadsheet first
2. Document all customizations
3. Share enhancements with the team

## 📄 License

Internal use for PIXL Lab. All rights reserved.

## 🙏 Credits

Built with ❤️ for PIXL Lab using Google Apps Script and Google Sheets.

---

## Quick Command Reference

### Apps Script Functions to Run Manually

```javascript
setupSheets()           // Initial setup - creates all tabs
setupDefaultUsers()     // Add admin users
installTriggers()       // Install time-based triggers
createSampleData()      // Create sample data for testing
```

### Useful Spreadsheet Views

- **Users tab** - Manage user access
- **Config tab** - Customize app settings
- **AuditLog tab** - View all changes
- **Projects tab** - Raw project data
- **Tasks tab** - Raw task data

---

**Questions?** See [ADMIN_GUIDE.md](ADMIN_GUIDE.md) or contact your lab IT support.
