# PIXL Lab Project Management System - Complete Blueprint

## 1. DATA MODEL - Google Sheets Schema

### 1.1 Config Sheet
**Purpose:** System configuration and settings
**Columns:**
- `Key` (Text, Required) - Configuration key
- `Value` (Text, Required) - Configuration value
- `Category` (Text, Required) - config, roles, statuses, templates, notifications
- `Description` (Text) - Human-readable description
- `LastModified` (DateTime) - Last update timestamp

**Sample Data:**
```
APP_NAME | PIXL Lab Project Manager | config
ADMIN_EMAILS | pi@lab.edu,manager@lab.edu | config
NOTIFICATION_ENABLED | true | notifications
DAILY_DIGEST_TIME | 08:00 | notifications
PROJECT_STATUSES | Planning,Active,On Hold,Completed,Archived | statuses
TASK_STATUSES | To Do,In Progress,In Review,Done,Blocked | statuses
```

### 1.2 Users Sheet
**Purpose:** User profiles and role assignments
**Columns:**
- `UserID` (Text, Required) - UUID
- `Email` (Text, Required, Unique) - Google account email
- `Name` (Text, Required) - Full name
- `Role` (Text, Required) - PI, Lab Manager, Project Lead, RA, Guest
- `Active` (Boolean, Required) - true/false
- `AvatarURL` (Text) - Optional profile picture URL
- `NotificationPrefs` (Text) - JSON: {daily: true, weekly: true, mentions: true}
- `CreatedAt` (DateTime, Required)
- `LastLoginAt` (DateTime)

**Sample Data:**
```
user-001 | jane.doe@lab.edu | Dr. Jane Doe | PI | true | | {"daily":true} | 2026-01-01
user-002 | john.smith@lab.edu | John Smith | Lab Manager | true | | {"daily":true} | 2026-01-01
```

### 1.3 Projects Sheet
**Purpose:** Core project records
**Columns:**
- `ProjectID` (Text, Required) - UUID
- `Title` (Text, Required) - Project name
- `Description` (Text) - Project overview
- `Status` (Text, Required) - Planning, Active, On Hold, Completed, Archived
- `LeadUserID` (Text, Required) - Foreign key to Users
- `StartDate` (Date)
- `TargetEndDate` (Date)
- `ActualEndDate` (Date)
- `Priority` (Text) - Low, Medium, High, Critical
- `RiskLevel` (Text) - None, Low, Medium, High
- `RiskNotes` (Text)
- `NextMilestone` (Text) - Summary of next key milestone
- `LastUpdateDate` (DateTime) - Last activity timestamp
- `Tags` (Text) - Comma-separated tags
- `FolderURL` (Text) - Google Drive folder link
- `CreatedAt` (DateTime, Required)
- `CreatedBy` (Text, Required) - UserID
- `Archived` (Boolean) - Soft delete flag

**Sample Data:**
```
proj-001 | VR Usability Study Q1 | Testing VR interface... | Active | user-003 | 2026-01-01 | 2026-03-31 | | High | Low | | IRB Approval | 2026-01-05 | VR,Usability | https://... | 2026-01-01 | user-001 | false
```

### 1.4 Tasks Sheet
**Purpose:** Task/action items
**Columns:**
- `TaskID` (Text, Required) - UUID
- `ProjectID` (Text, Required) - Foreign key to Projects
- `ParentTaskID` (Text) - For subtasks
- `Title` (Text, Required) - Task name
- `Description` (Text) - Detailed description
- `Status` (Text, Required) - To Do, In Progress, In Review, Done, Blocked
- `Priority` (Text, Required) - Low, Medium, High, Critical
- `AssignedTo` (Text) - UserID
- `DueDate` (Date)
- `StartDate` (Date)
- `CompletedDate` (DateTime)
- `EstimatedHours` (Number)
- `ActualHours` (Number)
- `Tags` (Text) - Comma-separated
- `BlockedBy` (Text) - TaskID that blocks this
- `BlockedReason` (Text)
- `ChecklistJSON` (Text) - JSON array of checklist items
- `RecurringRule` (Text) - JSON: {frequency, interval, endDate}
- `Position` (Number) - For ordering in views
- `CreatedAt` (DateTime, Required)
- `CreatedBy` (Text, Required)
- `UpdatedAt` (DateTime)
- `Archived` (Boolean)

**Sample Data:**
```
task-001 | proj-001 | | Prepare IRB submission | Draft protocol and consent forms | In Progress | High | user-003 | 2026-01-15 | 2026-01-05 | | 8 | 4 | IRB | | | [{"text":"Draft protocol","done":true}] | | 1 | 2026-01-05 | user-001 | 2026-01-05 | false
```

### 1.5 Comments Sheet
**Purpose:** Comments and discussions on tasks/projects
**Columns:**
- `CommentID` (Text, Required) - UUID
- `EntityType` (Text, Required) - Task, Project, Intake, Session
- `EntityID` (Text, Required) - Foreign key to entity
- `UserID` (Text, Required) - Comment author
- `Content` (Text, Required) - Comment text
- `Mentions` (Text) - Comma-separated UserIDs mentioned
- `CreatedAt` (DateTime, Required)
- `UpdatedAt` (DateTime)
- `Deleted` (Boolean)

### 1.6 Attachments Sheet
**Purpose:** File/link attachments
**Columns:**
- `AttachmentID` (Text, Required) - UUID
- `EntityType` (Text, Required) - Task, Project, Wiki, Deliverable
- `EntityID` (Text, Required)
- `Name` (Text, Required) - Display name
- `URL` (Text, Required) - Google Drive URL or external link
- `Type` (Text) - Doc, Sheet, Slide, PDF, Image, Link
- `UploadedBy` (Text, Required) - UserID
- `UploadedAt` (DateTime, Required)

### 1.7 Milestones Sheet
**Purpose:** Project milestone tracking
**Columns:**
- `MilestoneID` (Text, Required) - UUID
- `ProjectID` (Text, Required)
- `Title` (Text, Required)
- `Description` (Text)
- `Type` (Text) - IRB Submission, IRB Approval, Recruitment Start, Data Collection Complete, Analysis Complete, Manuscript Submission, Other
- `TargetDate` (Date)
- `ActualDate` (Date)
- `Status` (Text) - Not Started, In Progress, Complete, Missed
- `OwnerUserID` (Text)
- `Position` (Number) - Order in timeline
- `CreatedAt` (DateTime, Required)

### 1.8 Deliverables Sheet
**Purpose:** Track grants, reports, posters, manuscripts
**Columns:**
- `DeliverableID` (Text, Required) - UUID
- `ProjectID` (Text, Required)
- `Title` (Text, Required)
- `Type` (Text, Required) - Grant, Report, Poster, Manuscript, Presentation, Other
- `Status` (Text, Required) - Not Started, In Progress, Review, Submitted, Complete
- `OwnerUserID` (Text, Required)
- `DueDate` (Date)
- `SubmittedDate` (Date)
- `ArtifactURL` (Text) - Link to document
- `Notes` (Text)
- `CreatedAt` (DateTime, Required)
- `UpdatedAt` (DateTime)

### 1.9 Sessions Sheet
**Purpose:** Study session scheduling (PIXL-specific)
**Columns:**
- `SessionID` (Text, Required) - UUID
- `ProjectID` (Text, Required)
- `Title` (Text, Required) - Session name
- `SessionDate` (DateTime, Required)
- `Duration` (Number) - Minutes
- `Location` (Text)
- `FacilitatorUserID` (Text, Required)
- `Status` (Text, Required) - Scheduled, Prep, In Progress, Complete, Cancelled
- `ParticipantInfo` (Text) - Encrypted or redacted info
- `EquipmentNeeded` (Text) - Comma-separated equipment IDs
- `ChecklistJSON` (Text) - JSON checklist: prep, run, upload, QC
- `Notes` (Text)
- `CreatedAt` (DateTime, Required)
- `UpdatedAt` (DateTime)

### 1.10 Equipment Sheet
**Purpose:** Lab equipment inventory
**Columns:**
- `EquipmentID` (Text, Required) - UUID
- `Name` (Text, Required) - Equipment name
- `Type` (Text) - Quest, Switch, Eye Tracker, Camera, etc.
- `SerialNumber` (Text)
- `Status` (Text, Required) - Available, Checked Out, Maintenance, Retired
- `Location` (Text) - Storage location
- `PurchaseDate` (Date)
- `WarrantyExpires` (Date)
- `MaintenanceSchedule` (Text) - JSON: {frequency, lastService}
- `Notes` (Text)
- `CreatedAt` (DateTime, Required)

### 1.11 Checkouts Sheet
**Purpose:** Equipment checkout log
**Columns:**
- `CheckoutID` (Text, Required) - UUID
- `EquipmentID` (Text, Required)
- `UserID` (Text, Required) - Who checked out
- `ProjectID` (Text) - Optional project link
- `SessionID` (Text) - Optional session link
- `CheckoutDate` (DateTime, Required)
- `ExpectedReturnDate` (DateTime)
- `ActualReturnDate` (DateTime)
- `CheckoutCondition` (Text) - Good, Fair, Damaged
- `ReturnCondition` (Text)
- `Notes` (Text)

### 1.12 Intakes Sheet
**Purpose:** Intake form submissions and triage queue
**Columns:**
- `IntakeID` (Text, Required) - UUID
- `FormType` (Text, Required) - Task Request, Equipment Issue, Participant Scheduling, IRB Change, Analysis Request, Publication Support
- `Title` (Text, Required)
- `Description` (Text, Required)
- `SubmittedBy` (Text, Required) - UserID
- `Status` (Text, Required) - Submitted, Triaged, Scheduled, In Progress, Done, Rejected
- `Priority` (Text) - Low, Medium, High, Critical
- `AssignedTo` (Text) - UserID
- `ProjectID` (Text) - Optional project link
- `DueDate` (Date)
- `FormDataJSON` (Text) - Custom form fields as JSON
- `CreatedAt` (DateTime, Required)
- `UpdatedAt` (DateTime)
- `TriagedAt` (DateTime)
- `TriagedBy` (Text) - UserID
- `CompletedAt` (DateTime)

### 1.13 Templates Sheet
**Purpose:** Project and task templates
**Columns:**
- `TemplateID` (Text, Required) - UUID
- `Type` (Text, Required) - Project, TaskTree
- `Name` (Text, Required) - Template name
- `Description` (Text)
- `Category` (Text) - Usability Study, Interview Study, Game Camp, mHealth, Poster, Manuscript
- `TemplateJSON` (Text, Required) - Full template structure as JSON
- `CreatedBy` (Text, Required)
- `CreatedAt` (DateTime, Required)
- `Active` (Boolean)

### 1.14 Wiki Sheet
**Purpose:** Project playbooks, SOPs, documentation
**Columns:**
- `WikiID` (Text, Required) - UUID
- `ProjectID` (Text) - NULL for global wiki pages
- `Title` (Text, Required)
- `Slug` (Text, Required) - URL-friendly identifier
- `Content` (Text, Required) - Markdown or HTML content
- `Type` (Text) - Overview, SOP, Meeting Notes, Artifacts
- `ParentWikiID` (Text) - For hierarchical structure
- `Position` (Number) - Order in menu
- `CreatedBy` (Text, Required)
- `CreatedAt` (DateTime, Required)
- `UpdatedBy` (Text)
- `UpdatedAt` (DateTime)
- `Archived` (Boolean)

### 1.15 Notifications Sheet
**Purpose:** Notification queue and history
**Columns:**
- `NotificationID` (Text, Required) - UUID
- `UserID` (Text, Required) - Recipient
- `Type` (Text, Required) - TaskDue, Mention, ProjectUpdate, DigestDaily, DigestWeekly
- `Title` (Text, Required)
- `Message` (Text, Required)
- `EntityType` (Text) - Task, Project, Comment
- `EntityID` (Text)
- `Sent` (Boolean, Required)
- `SentAt` (DateTime)
- `Read` (Boolean)
- `ReadAt` (DateTime)
- `CreatedAt` (DateTime, Required)

### 1.16 AuditLog Sheet
**Purpose:** Change tracking and audit trail
**Columns:**
- `LogID` (Text, Required) - UUID
- `Timestamp` (DateTime, Required)
- `UserID` (Text, Required) - Who made the change
- `Action` (Text, Required) - CREATE, UPDATE, DELETE
- `EntityType` (Text, Required) - Project, Task, etc.
- `EntityID` (Text, Required)
- `FieldName` (Text) - Field that changed
- `OldValue` (Text)
- `NewValue` (Text)
- `IPAddress` (Text)

### 1.17 ProjectMembers Sheet
**Purpose:** Project team membership and access control
**Columns:**
- `MembershipID` (Text, Required) - UUID
- `ProjectID` (Text, Required)
- `UserID` (Text, Required)
- `Role` (Text) - Lead, Member, Observer
- `CanEdit` (Boolean, Required)
- `AddedBy` (Text, Required) - UserID
- `AddedAt` (DateTime, Required)
- `RemovedAt` (DateTime)

---

## 2. RELATIONSHIPS & PRIMARY KEYS

**Primary Keys:**
All tables use UUID-based primary keys (first column, ends with ID)

**Foreign Key Relationships:**
```
Projects
  ↓ (ProjectID)
  ├─ Tasks
  ├─ Milestones
  ├─ Deliverables
  ├─ Sessions
  ├─ Wiki
  ├─ ProjectMembers
  └─ Intakes (optional)

Users
  ↓ (UserID)
  ├─ Projects (LeadUserID)
  ├─ Tasks (AssignedTo, CreatedBy)
  ├─ Comments (UserID)
  ├─ ProjectMembers (UserID)
  └─ Checkouts (UserID)

Equipment
  ↓ (EquipmentID)
  └─ Checkouts

Tasks
  ↓ (TaskID)
  ├─ Comments (EntityID where EntityType='Task')
  ├─ Attachments
  └─ Tasks (ParentTaskID for subtasks)
```

---

## 3. STATUS ENUMERATIONS

### Project Statuses
- **Planning** - Initial phase, not yet active
- **Active** - Currently in progress
- **On Hold** - Temporarily paused
- **Completed** - Finished successfully
- **Archived** - Completed and archived

### Task Statuses
- **To Do** - Not started
- **In Progress** - Actively being worked on
- **In Review** - Awaiting review/approval
- **Done** - Completed
- **Blocked** - Cannot proceed due to dependency

### Intake Statuses
- **Submitted** - New request received
- **Triaged** - Reviewed and prioritized
- **Scheduled** - Assigned and scheduled
- **In Progress** - Work started
- **Done** - Request fulfilled
- **Rejected** - Request denied

### Deliverable Statuses
- **Not Started** - Not begun
- **In Progress** - Work in progress
- **Review** - Under review
- **Submitted** - Submitted to external party
- **Complete** - Finished

### Session Statuses
- **Scheduled** - Scheduled but not started
- **Prep** - Preparation phase
- **In Progress** - Session running
- **Complete** - Session finished
- **Cancelled** - Session cancelled

### Equipment Statuses
- **Available** - Ready for checkout
- **Checked Out** - Currently in use
- **Maintenance** - Under repair/maintenance
- **Retired** - No longer in service

---

## 4. ROLE PERMISSIONS MATRIX

| Role | Global Access | Project Access | Can Create Projects | Can Manage Users | Can View All Data | Can Edit Tasks | Can Triage Intakes |
|------|--------------|----------------|-------------------|-----------------|------------------|---------------|-------------------|
| **PI** | Full | All Projects | Yes | Yes | Yes | Yes | Yes |
| **Lab Manager** | Full | All Projects | Yes | Yes | Yes | Yes | Yes |
| **Project Lead** | Limited | Assigned Projects Only | Request Only | No | Project Only | Yes (own projects) | Yes (own projects) |
| **RA/Student** | Limited | Assigned Projects Only | No | No | Project Only | Yes (assigned tasks) | No |
| **Guest/Partner** | Minimal | Assigned Projects Only | No | No | Project Only | No (read-only) | No |

**Permission Rules:**
- Project-level permissions stored in ProjectMembers table
- Users can only see projects they are members of (unless PI/Lab Manager)
- Audit log captures all sensitive operations
- Equipment checkout requires active project membership
- Session data (participant info) only visible to session facilitator + PI/Lab Manager

---

## 5. UI STRUCTURE & SITEMAP

### 5.1 Main Navigation
```
┌─────────────────────────────────────────┐
│  PIXL Lab PM  [Dashboard ▼] [@User ▼]  │
└─────────────────────────────────────────┘
│
├─ Dashboard (dropdown)
│  ├─ My Work
│  ├─ This Week in Lab
│  ├─ Project Health
│  ├─ Ops Board
│  └─ Deliverables Tracker
│
├─ Projects
│  ├─ All Projects (list/grid)
│  └─ [+ New Project]
│
├─ Tasks
│  ├─ My Tasks
│  ├─ All Tasks
│  └─ [+ Quick Task]
│
├─ Intakes
│  ├─ Queue (Triage view)
│  └─ [+ New Request] → Form type selector
│
├─ Lab Ops
│  ├─ Sessions
│  ├─ Equipment
│  └─ Wiki
│
├─ Admin (PI/Lab Manager only)
│  ├─ Users
│  ├─ Templates
│  └─ Settings
│
└─ User Menu (@User)
   ├─ My Profile
   ├─ Notifications
   └─ Sign Out
```

### 5.2 Key Pages & Components

#### Page: Dashboard - My Work
- **Components:**
  - Tasks Due Today (list)
  - Tasks Overdue (highlighted)
  - My Projects (cards with status)
  - Recent Activity (timeline)
  - Quick Actions (+ Task, + Request)

#### Page: Dashboard - This Week in Lab
- **Components:**
  - Week Summary (tasks completed, milestones hit)
  - Upcoming Deadlines (all projects)
  - Scheduled Sessions (calendar mini-view)
  - Equipment Out (checkout list)

#### Page: Dashboard - Project Health
- **Components:**
  - Projects at Risk (red flag cards)
  - Projects Needing Attention (yellow flag)
  - Projects on Track (green)
  - Milestone Timeline (Gantt-light)

#### Page: Dashboard - Ops Board
- **Components:**
  - Equipment Issues (Kanban)
  - Admin Tasks (To Do/Doing/Done)
  - Onboarding Checklist
  - Purchases/Procurement

#### Page: Dashboard - Deliverables Tracker
- **Components:**
  - Deliverables by Type (tabs: Grant, Report, Poster, Manuscript)
  - Timeline view
  - Status filters
  - Overdue alerts

#### Page: Projects Hub
- **Views:**
  - Grid (project cards)
  - List (table)
- **Filters:**
  - Status, Lead, Tags, Risk Level
- **Cards show:**
  - Title, Status badge, Lead name, Next milestone, Last update, Risk flag

#### Page: Project Detail
- **Header:** Title, Status, Lead, Dates, Risk, Actions (Edit, Archive)
- **Tabs:**
  - Overview (description, team, stats)
  - Tasks (board/list/calendar toggle)
  - Milestones (timeline)
  - Deliverables
  - Sessions (if applicable)
  - Wiki (project docs)
  - Activity (audit log)
- **Sidebar:**
  - Team members
  - Quick stats
  - Recent comments

#### Page: Task Board (Kanban)
- **Columns:** To Do | In Progress | In Review | Done
- **Cards:** Title, assignee avatar, due date, priority badge, tags
- **Drag-and-drop** to change status
- **Quick actions:** Edit, Comment, Assign

#### Page: Task List
- **Table columns:** Title, Status, Assignee, Due Date, Priority, Project, Tags
- **Sortable/Filterable**
- **Bulk actions:** Assign, Change Status, Delete
- **Inline quick edit**

#### Page: Task Calendar
- **Month/Week/Day views**
- **Events:** Tasks (by due date), Sessions, Milestones
- **Color-coded** by project
- **Click to view/edit**

#### Page: Task Detail (Modal/Slide-in)
- **Fields:** Title, Description, Status, Priority, Assignee, Dates, Tags, Blocked By
- **Checklist** (editable)
- **Attachments** (Drive links)
- **Comments** (with @mentions)
- **Activity log**
- **Subtasks** (nested list)

#### Page: Intake Queue
- **Kanban:** Submitted | Triaged | Scheduled | In Progress | Done
- **Cards:** Title, Type badge, Submitted by, Priority, Date
- **Triage actions:** Assign, Set Priority, Create Project/Task, Reject

#### Page: Intake Form (Modal)
- **Dynamic form** based on FormType
- **Common fields:** Title, Description, Priority, Project (optional), Due Date
- **Type-specific fields:**
  - Equipment Issue: Equipment selector, Issue type
  - Participant Scheduling: Date/Time, Study info
  - IRB Change: Change type, Urgency
  - Analysis Request: Dataset, Analysis type
  - Publication Support: Type (Poster/Manuscript), Conference/Journal

#### Page: Sessions
- **Calendar view** + **List view** toggle
- **Filters:** Project, Facilitator, Status
- **Session card:** Title, Date/Time, Location, Facilitator, Equipment, Status
- **Quick actions:** Prep checklist, Mark complete, Cancel

#### Page: Equipment
- **Inventory list**
- **Filters:** Type, Status, Location
- **Actions:** Check Out, Return, Maintenance Request
- **Checkout modal:** Select Project/Session, Expected return date, Condition check

#### Page: Wiki
- **Sidebar:** Page tree (hierarchical)
- **Main:** Content area (Markdown rendered)
- **Toolbar:** Edit, Add Page, Delete
- **Global wiki** (lab-wide SOPs) + **Project wiki** (project-specific)

#### Page: Admin - Users
- **User list** (table)
- **Actions:** Add User, Edit Role, Deactivate
- **Fields:** Email, Name, Role, Active status

#### Page: Admin - Templates
- **Template library**
- **Types:** Project templates, Task tree templates
- **Actions:** Create, Edit, Activate/Deactivate, Preview

#### Page: Admin - Settings
- **Sections:**
  - General (App name, Logo)
  - Statuses (customize status lists)
  - Notifications (timing, enabled types)
  - Integrations (Drive folder auto-create)
  - Security (allowlist emails)

### 5.3 UI Components Library
- **Navbar** (top navigation)
- **Sidebar** (contextual left sidebar)
- **Card** (project card, task card)
- **Table** (sortable, filterable)
- **Modal** (overlay dialogs)
- **Toast** (success/error notifications)
- **Loader** (loading spinner)
- **Button** (primary, secondary, danger)
- **Form** (input, textarea, select, datepicker, checkbox)
- **Badge** (status, priority, tag)
- **Avatar** (user picture/initials)
- **Tabs** (horizontal tabs)
- **Kanban** (drag-drop board)
- **Timeline** (milestone timeline)
- **Calendar** (month/week view)
- **Comment Thread** (nested comments with mentions)

---

## 6. APPS SCRIPT ARCHITECTURE

### 6.1 File/Module Structure
```
Code.gs                 // Main entry point, doGet(), routing
Config.gs               // Configuration constants, sheet names
Setup.gs                // Installation script, create sheets, headers
Utils.gs                // UUID, date parsing, validation, batch I/O
Auth.gs                 // Authorization middleware, role checking
AuditLog.gs             // Audit logging service
Services/
  ├─ ProjectService.gs  // CRUD for Projects
  ├─ TaskService.gs     // CRUD for Tasks
  ├─ CommentService.gs  // CRUD for Comments
  ├─ UserService.gs     // CRUD for Users
  ├─ IntakeService.gs   // CRUD for Intakes
  ├─ SessionService.gs  // CRUD for Sessions
  ├─ EquipmentService.gs// CRUD for Equipment
  ├─ DeliverableService.gs // CRUD for Deliverables
  ├─ MilestoneService.gs// CRUD for Milestones
  ├─ WikiService.gs     // CRUD for Wiki
  └─ NotificationService.gs // Notification queue
Views/
  ├─ DashboardView.gs   // Dashboard data aggregation
  ├─ CalendarView.gs    // Calendar event formatting
  └─ ReportView.gs      // Report generation
Triggers.gs             // Time-based triggers (daily digest, weekly summary)
EmailTemplates.gs       // Email formatting
Client/
  ├─ index.html         // Main HTML
  ├─ styles.html        // CSS styles
  └─ app.html           // JavaScript app
```

### 6.2 Key Functions by Module

#### Code.gs
- `doGet(e)` - Web app entry point, serve HTML
- `include(filename)` - HTML template include helper
- `apiRoute(action, params)` - API router for client calls

#### Setup.gs
- `setupSheets()` - Create all sheet tabs with headers
- `setupDefaultConfig()` - Insert default config values
- `setupDefaultUsers()` - Add admin users
- `setupSampleData()` - Optional sample projects/tasks

#### Utils.gs
- `generateUUID()` - Create unique IDs
- `getCurrentUser()` - Get active user email/info
- `parseDate(dateString)` - Date parsing
- `formatDate(date, format)` - Date formatting
- `validateEmail(email)` - Email validation
- `batchGetSheetData(sheetName, range)` - Batch read
- `batchUpdateSheet(sheetName, values)` - Batch write
- `getLock(lockName, timeout)` - LockService wrapper

#### Auth.gs
- `checkAuth()` - Verify user in allowlist
- `getUserRole(email)` - Get user role
- `canAccessProject(email, projectID)` - Project permission check
- `requireRole(role)` - Role requirement middleware
- `requireProjectAccess(projectID)` - Project access middleware

#### AuditLog.gs
- `logAction(action, entityType, entityID, fieldName, oldValue, newValue)` - Log change
- `getAuditLog(entityType, entityID)` - Retrieve entity history

#### ProjectService.gs
- `getAllProjects(filters)` - List projects with filters
- `getProjectByID(projectID)` - Get single project
- `createProject(projectData)` - Create new project
- `updateProject(projectID, updates)` - Update project
- `deleteProject(projectID)` - Soft delete (archive)
- `getProjectMembers(projectID)` - Get team members
- `addProjectMember(projectID, userID, role, canEdit)` - Add member
- `removeProjectMember(projectID, userID)` - Remove member
- `getProjectStats(projectID)` - Calculate project statistics

#### TaskService.gs
- `getTasksByProject(projectID, filters)` - List project tasks
- `getTaskByID(taskID)` - Get single task
- `createTask(taskData)` - Create new task
- `updateTask(taskID, updates)` - Update task
- `deleteTask(taskID)` - Delete task
- `getTasksByUser(userID, filters)` - User's tasks
- `updateTaskStatus(taskID, newStatus)` - Change status
- `assignTask(taskID, userID)` - Assign to user
- `addSubtask(parentTaskID, subtaskData)` - Create subtask
- `updateChecklist(taskID, checklistJSON)` - Update checklist
- `getBlockedTasks()` - Find blocked tasks

#### CommentService.gs
- `getComments(entityType, entityID)` - Get all comments for entity
- `createComment(entityType, entityID, content, mentions)` - Add comment
- `updateComment(commentID, content)` - Edit comment
- `deleteComment(commentID)` - Soft delete comment

#### NotificationService.gs
- `queueNotification(userID, type, title, message, entityType, entityID)` - Add to queue
- `sendNotifications()` - Process queue (send emails)
- `generateDailyDigest(userID)` - Create daily digest
- `generateWeeklyDigest(userID)` - Create weekly summary
- `notifyMentions(commentID)` - Notify mentioned users

### 6.3 API Routing Pattern
Client calls: `google.script.run.withSuccessHandler(...).withFailureHandler(...).apiRoute(action, params)`

Server routes requests:
```javascript
function apiRoute(action, params) {
  checkAuth();

  switch(action) {
    case 'getProjects':
      return ProjectService.getAllProjects(params);
    case 'createTask':
      return TaskService.createTask(params);
    // ... etc
  }
}
```

---

## 7. TRIGGER PLAN

### Time-based Triggers (installed via Setup)

#### Daily Trigger (runs at 8:00 AM)
- **Function:** `runDailyTasks()`
- **Actions:**
  - Generate daily digest emails for all active users
  - Check for overdue tasks and send alerts
  - Check for tasks due today and send reminders
  - Check for sessions scheduled today and send prep reminders
  - Update "last login" timestamps for dashboard
  - Clean up old notification records (>90 days)

#### Weekly Trigger (runs Sunday 6:00 PM)
- **Function:** `runWeeklyTasks()`
- **Actions:**
  - Generate weekly summary emails
  - Check for stale projects (no activity in 14 days)
  - Check for equipment overdue for return
  - Generate "This Week in Lab" report
  - Archive completed tasks older than 90 days

#### Hourly Trigger (runs every hour)
- **Function:** `runHourlyTasks()`
- **Actions:**
  - Process notification queue
  - Check for newly blocked tasks
  - Update cache for dashboard metrics

---

## 8. EMAIL TEMPLATES OUTLINE

### Template: Daily Digest
**Subject:** Your PIXL Lab tasks for [Date]
**Sections:**
- Due Today (list)
- Overdue (highlighted list)
- Starting Soon (next 3 days)
- Blocked Tasks (if any)
- Upcoming Sessions (if facilitator)
- Quick Action Links (View Dashboard, Add Task)

### Template: Weekly Summary
**Subject:** PIXL Lab weekly summary - [Date Range]
**Sections:**
- Tasks Completed This Week (by project)
- Upcoming Milestones (next 2 weeks)
- Projects Needing Attention (stale, at risk)
- Deliverables Due Soon
- Lab Stats (tasks completed, sessions run, equipment usage)

### Template: Task Due Soon
**Subject:** Task due [When]: [Task Title]
**Body:**
- Task details (title, project, due date)
- Description snippet
- Link to task

### Template: Mention Notification
**Subject:** [User] mentioned you in [Entity Type]
**Body:**
- Context (task/project/comment)
- Comment text with mention highlighted
- Link to entity

### Template: Blocked Task Alert
**Subject:** Task blocked: [Task Title]
**Body:**
- Task details
- Blocked by (dependency info)
- Suggested actions

### Template: Stale Project Alert (to PI/Lab Manager)
**Subject:** Project inactive: [Project Title]
**Body:**
- Last activity date
- Project lead
- Suggested action: check in with lead

---

## 9. DESIGN DECISIONS & RATIONALE

### Decision 1: Use UUIDs instead of auto-increment IDs
**Rationale:** Google Sheets doesn't have auto-increment. UUIDs prevent collisions in concurrent writes and are stable across sheet row operations.

### Decision 2: Store JSON in text columns for flexible data
**Rationale:** Checklist items, form data, and notification preferences vary. JSON allows flexibility without adding dozens of sparse columns.

### Decision 3: Soft deletes (Archived/Deleted flags) instead of hard deletes
**Rationale:** Audit trail and data recovery. Archived items don't show in views but remain queryable.

### Decision 4: Separate ProjectMembers table instead of embedding in Projects
**Rationale:** Many-to-many relationship. Users can be on multiple projects; projects have multiple members. Supports per-project role assignment.

### Decision 5: Comments use generic EntityType/EntityID pattern
**Rationale:** Comments apply to Tasks, Projects, Intakes, Sessions. One table with polymorphic foreign key reduces duplication.

### Decision 6: Use LockService for all writes
**Rationale:** Prevents race conditions when multiple users edit simultaneously. Critical for task status updates and checkout operations.

### Decision 7: Batch read/write operations
**Rationale:** Apps Script has quota limits. Reading/writing entire ranges is faster and uses fewer quota units than per-cell operations.

### Decision 8: Store Drive URLs not file IDs
**Rationale:** URLs are user-friendly and clickable. File IDs require Drive API calls to resolve, adding complexity and quota usage.

### Decision 9: Notification queue table instead of immediate send
**Rationale:** Allows batching, retry logic, and user notification preferences. Decouples notification generation from delivery.

### Decision 10: Separate service modules per entity
**Rationale:** Maintainability and clarity. Each service encapsulates CRUD for one entity type. Easy to test and debug.

### Decision 11: Single HTML file with client-side routing
**Rationale:** Apps Script Web App serves one HTML endpoint. Client-side routing (hash-based) provides SPA feel without server round-trips.

### Decision 12: Minimal dependencies (no frameworks)
**Rationale:** Vanilla JS/CSS keeps bundle small, loads fast, and avoids CDN dependency issues. Full control over code.

---

## 10. DEPLOYMENT CHECKLIST

1. ☐ Create new Apps Script project (standalone or bound to Sheet)
2. ☐ Copy all .gs files into Apps Script editor
3. ☐ Copy all .html files into Apps Script editor
4. ☐ Run `setupSheets()` function to create sheet structure
5. ☐ Run `setupDefaultConfig()` to populate config
6. ☐ Add admin users via `setupDefaultUsers()` or manually in Users sheet
7. ☐ Set up time-based triggers (Edit > Current project's triggers)
   - Daily: `runDailyTasks` at 8:00 AM
   - Weekly: `runWeeklyTasks` on Sunday at 6:00 PM
   - Hourly: `runHourlyTasks` every hour
8. ☐ Deploy as Web App (Deploy > New deployment)
   - Type: Web app
   - Execute as: User accessing the web app
   - Who has access: Anyone with Google account (then auth checks in code)
9. ☐ Copy Web App URL and distribute to team
10. ☐ Test core workflows: Create project, add task, comment, check permissions
11. ☐ Configure notification preferences in Config sheet
12. ☐ Create initial project templates
13. ☐ Add all team members to Users sheet with appropriate roles

---

## 11. TESTING CHECKLIST

### Authentication & Authorization
- ☐ User not in allowlist is blocked
- ☐ User can only see projects they are a member of (unless PI/Lab Manager)
- ☐ RA cannot edit tasks not assigned to them on projects where they are observers
- ☐ Guest role is read-only

### Projects
- ☐ Create new project
- ☐ Edit project details
- ☐ Add/remove team members
- ☐ Archive project (soft delete)
- ☐ Filter projects by status, lead, tags
- ☐ View project stats (task counts, completion %)

### Tasks
- ☐ Quick task creation (title, assignee, due date)
- ☐ Full task creation with all fields
- ☐ Update task status (drag in Kanban)
- ☐ Assign/reassign task
- ☐ Add subtask
- ☐ Update checklist
- ☐ Add attachment (Drive link)
- ☐ Block task with dependency
- ☐ View blocked tasks report

### Comments & Mentions
- ☐ Add comment to task
- ☐ @mention user in comment
- ☐ Mentioned user receives notification
- ☐ Edit/delete comment

### Intakes
- ☐ Submit intake form (each form type)
- ☐ Triage intake (assign, prioritize)
- ☐ Convert intake to project or task
- ☐ Reject intake

### Sessions & Equipment
- ☐ Schedule session
- ☐ Assign equipment to session
- ☐ Complete session checklist
- ☐ Check out equipment
- ☐ Return equipment
- ☐ Create maintenance request

### Dashboards
- ☐ My Work shows user's tasks
- ☐ This Week in Lab shows lab-wide summary
- ☐ Project Health shows at-risk projects
- ☐ Ops Board shows admin tasks
- ☐ Deliverables Tracker shows all deliverables

### Notifications
- ☐ Daily digest email sent to active users
- ☐ Weekly summary email sent
- ☐ Task due reminder sent
- ☐ Mention notification sent
- ☐ Blocked task alert sent

### Views
- ☐ List view sorts and filters correctly
- ☐ Kanban drag-drop updates task status
- ☐ Calendar view shows tasks by due date
- ☐ Timeline view shows milestones in order

### Audit & Logging
- ☐ All CRUD operations logged to AuditLog
- ☐ Audit log shows who, what, when
- ☐ Activity feed shows recent changes

### Mobile Responsiveness
- ☐ UI works on iPhone
- ☐ UI works on Android phone
- ☐ UI works on iPad/tablet
- ☐ UI works on desktop browser

---

## 12. ADMIN GUIDE OUTLINE

### Adding Users
1. Open spreadsheet
2. Go to "Users" tab
3. Add row: UserID (generate UUID), Email, Name, Role, Active=TRUE
4. User can now log in to Web App

### Creating Projects
1. Log in as PI or Lab Manager
2. Click "Projects" > "+ New Project"
3. Fill in details: Title, Description, Lead, Dates
4. Add team members with roles
5. Save

### Using Templates
1. Go to Admin > Templates
2. Browse template library
3. Click "Use Template" on desired template
4. Fill in project-specific details
5. Template creates project + task tree automatically

### Managing Permissions
- Edit user role in Users sheet
- Add/remove project members in project detail page
- PI and Lab Manager have global access
- Project Leads have full access to their projects
- RAs and Guests have limited access

### Configuring Notifications
1. Go to Admin > Settings > Notifications
2. Set DAILY_DIGEST_TIME (e.g., "08:00")
3. Enable/disable notification types
4. Set thresholds (e.g., "stale project after 14 days")

### Troubleshooting
- **User can't log in:** Check if email is in Users sheet and Active=TRUE
- **Tasks not showing:** Check ProjectMembers - user must be added to project
- **Emails not sending:** Check trigger is installed and running
- **Data not saving:** Check Apps Script execution logs for errors

---

**END OF BLUEPRINT**
