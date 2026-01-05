# PIXL Lab Project Management System - Admin Guide

## Table of Contents

1. [Managing Users](#managing-users)
2. [Managing Projects](#managing-projects)
3. [Customizing Statuses and Settings](#customizing-statuses-and-settings)
4. [Creating Templates](#creating-templates)
5. [Managing Equipment](#managing-equipment)
6. [Triage Queue Management](#triage-queue-management)
7. [Reports and Analytics](#reports-and-analytics)
8. [Notifications](#notifications)
9. [Troubleshooting](#troubleshooting)

---

## Managing Users

### Adding New Users

**Method 1: Using the spreadsheet (recommended)**

1. Open the **Users** tab
2. Add a new row with the following information:

| Column | Value | Example |
|--------|-------|---------|
| UserID | Generate a UUID | `user-12345-abc-...` |
| Email | User's Google account email | `researcher@lab.edu` |
| Name | Full name | `Dr. Sarah Johnson` |
| Role | One of: PI, Lab Manager, Project Lead, RA, Guest | `RA` |
| Active | TRUE or FALSE | `TRUE` |
| AvatarURL | (Optional) Profile picture URL | (leave empty) |
| NotificationPrefs | JSON preferences | `{"daily":true,"weekly":true,"mentions":true}` |
| CreatedAt | Today's date | `2026-01-05` |
| LastLoginAt | (Leave empty initially) | |

3. Save the spreadsheet

**Method 2: Using the script**

1. Open Apps Script editor
2. Run function `setupDefaultUsers()`
3. Follow the prompts

**Generate UUID:**
- Use [uuidgenerator.net](https://www.uuidgenerator.net/)
- Or use format: `user-[random string]`

### User Roles and Permissions

| Role | Permissions |
|------|-------------|
| **PI** | Full access to all projects, can manage users, triage intakes, create projects |
| **Lab Manager** | Full access to all projects, can manage users, triage intakes, manage equipment |
| **Project Lead** | Full access to assigned projects only, can create projects (with approval), triage intakes for own projects |
| **RA/Student** | Access to assigned projects only, can edit assigned tasks, read-only for other tasks |
| **Guest/Partner** | Read-only access to assigned projects |

### Deactivating Users

1. Go to **Users** tab
2. Find the user's row
3. Change **Active** column to `FALSE`
4. User will no longer be able to access the system

### Updating User Information

Simply edit the user's row in the **Users** tab. Changes take effect immediately.

---

## Managing Projects

### Creating Projects

**From Web App:**
1. Click "Projects" in navigation
2. Click "+ New Project" button
3. Fill in project details:
   - Title (required)
   - Description
   - Project Lead
   - Start/End dates
   - Priority
   - Risk level
   - Tags (comma-separated)
4. Click "Create Project"

**From Spreadsheet:**
1. Go to **Projects** tab
2. Add a new row with required fields
3. Important: Also add an entry to **ProjectMembers** tab to give users access

### Project Team Management

1. Open project in web app
2. Click "Team" tab
3. Click "+ Add Member"
4. Select user, role (Lead/Member/Observer), and edit permissions
5. Click "Add"

**Roles within a project:**
- **Lead**: Full project edit permissions
- **Member**: Can edit tasks, add comments
- **Observer**: Read-only access

### Archiving Projects

**From Web App:**
1. Open project
2. Click "..." menu
3. Select "Archive Project"

**From Spreadsheet:**
1. Go to **Projects** tab
2. Set **Archived** column to `TRUE`

Archived projects don't appear in active lists but remain searchable.

---

## Customizing Statuses and Settings

### Editing Status Lists

1. Go to **Config** tab
2. Find the status configuration row:
   - `PROJECT_STATUSES`
   - `TASK_STATUSES`
   - `INTAKE_STATUSES`
   - `DELIVERABLE_STATUSES`
   - `SESSION_STATUSES`
   - `EQUIPMENT_STATUSES`

3. Edit the **Value** column with comma-separated statuses
4. Example: `To Do,In Progress,Blocked,In Review,Done`
5. Save - changes take effect immediately

### App Settings

Edit values in **Config** tab:

| Setting | Purpose | Example Value |
|---------|---------|---------------|
| `APP_NAME` | Application name shown in UI | `PIXL Lab Project Manager` |
| `ADMIN_EMAILS` | Comma-separated admin emails | `pi@lab.edu,manager@lab.edu` |
| `NOTIFICATION_ENABLED` | Enable/disable all email notifications | `true` or `false` |
| `DAILY_DIGEST_TIME` | Time for daily digest emails | `08:00` |
| `STALE_PROJECT_DAYS` | Days before project flagged as stale | `14` |
| `ARCHIVE_COMPLETED_DAYS` | Days before auto-archiving completed tasks | `90` |

---

## Creating Templates

### Project Templates

Templates allow one-click project creation with pre-defined tasks and structure.

**Create a template:**

1. Go to **Templates** tab
2. Add a new row:

| Column | Value |
|--------|-------|
| TemplateID | UUID |
| Type | `Project` |
| Name | `Usability Study Template` |
| Description | Template description |
| Category | `Usability Study` |
| TemplateJSON | See structure below |
| CreatedBy | Your UserID |
| CreatedAt | Today's date |
| Active | `TRUE` |

**TemplateJSON structure:**

```json
{
  "project": {
    "Title": "Usability Study - [Name]",
    "Description": "Standard usability study workflow",
    "Priority": "High"
  },
  "tasks": [
    {
      "Title": "IRB Submission",
      "Description": "Prepare and submit IRB protocol",
      "Priority": "High",
      "EstimatedHours": 8,
      "Tags": "IRB,Documentation"
    },
    {
      "Title": "Recruit Participants",
      "Description": "Post recruitment ads and screen participants",
      "Priority": "High",
      "EstimatedHours": 12,
      "Tags": "Recruitment"
    },
    {
      "Title": "Prepare Test Environment",
      "Description": "Set up equipment and test scripts",
      "Priority": "Medium",
      "EstimatedHours": 4,
      "Tags": "Setup"
    }
  ],
  "milestones": [
    {
      "Title": "IRB Approval",
      "Type": "IRB Approval"
    },
    {
      "Title": "Recruitment Complete",
      "Type": "Other"
    },
    {
      "Title": "Data Collection Complete",
      "Type": "Data Collection Complete"
    }
  ]
}
```

### Task Tree Templates

For recurring task workflows (e.g., poster creation, session prep):

```json
{
  "name": "Poster Pipeline",
  "tasks": [
    {
      "Title": "Draft poster content",
      "Priority": "High",
      "EstimatedHours": 8
    },
    {
      "Title": "Design poster layout",
      "Priority": "Medium",
      "EstimatedHours": 6
    },
    {
      "Title": "Internal review",
      "Priority": "Medium",
      "EstimatedHours": 2
    },
    {
      "Title": "Finalize and submit",
      "Priority": "High",
      "EstimatedHours": 3
    }
  ]
}
```

---

## Managing Equipment

### Adding Equipment

1. Open **Equipment** tab
2. Add new row:

| Column | Value |
|--------|-------|
| EquipmentID | UUID |
| Name | `Meta Quest 3 #1` |
| Type | `Quest` |
| SerialNumber | `MQ3-001` |
| Status | `Available` |
| Location | `Lab Cabinet A` |
| PurchaseDate | Purchase date |
| WarrantyExpires | Warranty expiration |
| MaintenanceSchedule | `{"frequency":"monthly","lastService":"2026-01-01"}` |
| Notes | Any notes |
| CreatedAt | Today's date |

### Equipment Statuses

- **Available**: Ready for checkout
- **Checked Out**: Currently in use
- **Maintenance**: Under repair/service
- **Retired**: No longer in service

### Checkout Process

**From Web App:**
1. Go to Equipment page
2. Find equipment item
3. Click "Check Out"
4. Select project/session, expected return date, condition
5. Submit

**Return:**
1. Find checkout in active checkouts list
2. Click "Return"
3. Note condition and any issues
4. Submit

### Maintenance Tracking

1. When equipment needs maintenance, change Status to `Maintenance`
2. Equipment becomes unavailable for checkout
3. Create an Intake form (Equipment Issue type) to track repair
4. When fixed, change Status back to `Available`

---

## Triage Queue Management

### Intake Form Types

- **Task Request**: General task/work request
- **Equipment Issue**: Report equipment problems
- **Participant Scheduling**: Request session scheduling
- **IRB Change**: IRB amendment/modification request
- **Analysis Request**: Data analysis request
- **Publication Support**: Help with posters/manuscripts

### Triage Workflow

1. **Submitted**: New request received
   - Review intake details
   - Assess priority
   - Determine assignee

2. **Triaged**: Assigned and prioritized
   - Click "Triage" button
   - Assign to team member
   - Set priority (Low/Medium/High/Critical)
   - Link to project if applicable
   - Set due date

3. **Scheduled**: Work scheduled
   - Update status to "Scheduled"
   - Ensure task/session created if needed

4. **In Progress**: Work started
   - Assignee updates status
   - Work is being done

5. **Done**: Request fulfilled
   - Mark complete
   - Close intake

**Reject an intake:**
- Change status to "Rejected"
- Add comment explaining why

### Converting Intakes to Tasks

1. Open intake
2. Ensure it's linked to a project
3. Click "Convert to Task" button
4. Task is created, intake is marked Done

---

## Reports and Analytics

### Project Health Dashboard

Shows all active projects categorized as:
- **At Risk**: High risk level, multiple blocked/overdue tasks
- **Needs Attention**: Medium risk, stale projects, some overdue tasks
- **On Track**: Low risk, no major issues

**Review weekly** and follow up with project leads on at-risk projects.

### Deliverables Tracker

View all lab deliverables (grants, reports, posters, manuscripts) by:
- Type
- Due date
- Status
- Owner

**Best practice**: Review monthly to ensure no deadlines are missed.

### Weekly Lab Summary

Automatically generated every Sunday evening, includes:
- Active projects count
- Tasks completed this week
- Upcoming deadlines
- Sessions scheduled
- Equipment in use

### Exporting Data

**Method 1: Download spreadsheet**
1. File > Download > Microsoft Excel (.xlsx)
2. Open in Excel/Google Sheets

**Method 2: Copy specific sheet**
1. Right-click sheet tab
2. "Copy to" > Select destination spreadsheet

**Method 3: Apps Script export** (advanced)
- Write custom export function in Code.gs
- Generate CSV or formatted report

---

## Notifications

### Types of Notifications

1. **Daily Digest** (8:00 AM)
   - Tasks due today
   - Overdue tasks
   - Tasks due soon (next 3 days)

2. **Weekly Summary** (Sunday 6:00 PM)
   - Tasks completed this week
   - Active projects
   - Upcoming week deadlines

3. **Task Assigned**
   - Sent when a task is assigned to you

4. **Mentions**
   - Sent when someone @mentions you in a comment

5. **Session Reminders**
   - Sent day of session to facilitator

6. **Stale Project Alerts** (to admins)
   - Projects with no activity in 14+ days

### Managing User Notification Preferences

Edit **Users** tab, **NotificationPrefs** column:

```json
{
  "daily": true,      // Receive daily digest
  "weekly": true,     // Receive weekly summary
  "mentions": true    // Receive mention notifications
}
```

Set to `false` to disable specific notification types.

### Disabling All Notifications

1. Go to **Config** tab
2. Set `NOTIFICATION_ENABLED` to `false`
3. Save

### Testing Notifications

Run trigger functions manually:
1. Apps Script editor > Select function
2. Choose `runDailyTasks` or `runWeeklyTasks`
3. Click Run
4. Check execution log for errors

---

## Troubleshooting

### Common Issues

#### "User cannot access the app"

**Solution:**
1. Check **Users** tab - is user listed?
2. Is **Active** set to `TRUE`?
3. Does email match exactly (case-sensitive)?
4. Add user if missing

#### "Tasks not showing in project"

**Solution:**
1. Check **ProjectMembers** tab
2. Ensure user is added to project
3. Check task's **Archived** field is not `TRUE`

#### "Triggers not running"

**Solution:**
1. Apps Script editor > Triggers (clock icon)
2. Verify triggers exist
3. Check execution log for errors
4. Re-run `installTriggers()` if needed

#### "Changes not saving"

**Solution:**
1. Check Apps Script execution logs for errors
2. Verify spreadsheet permissions (Editor access)
3. Check for LockService timeouts (increase timeout in Config.gs)
4. Ensure no conflicts (multiple users editing same row simultaneously)

#### "Emails not sending"

**Solution:**
1. Check `NOTIFICATION_ENABLED` = `true` in Config
2. Check user's NotificationPrefs
3. Verify Gmail daily sending quota not exceeded (MailApp: 100 emails/day for free accounts)
4. Check trigger execution logs for email errors

#### "Performance is slow"

**Solution:**
1. Archive old completed tasks (auto-archives after 90 days)
2. Archive old projects
3. Reduce dashboard query ranges
4. Check spreadsheet size (>100k rows may impact performance)
5. Consider splitting into multiple sheets by year

### Getting Help

1. **Check execution logs:**
   - Apps Script editor > Executions
   - View error messages and stack traces

2. **Review audit log:**
   - **AuditLog** tab shows all changes
   - Filter by date/user/entity

3. **Check spreadsheet:**
   - Verify data integrity
   - Look for missing/incorrect values

4. **Community:**
   - Google Apps Script documentation
   - Stack Overflow (tag: google-apps-script)

---

## Best Practices

### For Lab Managers

1. **Weekly review:**
   - Check Project Health dashboard
   - Review Deliverables Tracker
   - Triage new intakes
   - Follow up on overdue equipment

2. **Monthly review:**
   - Review user access (remove inactive users)
   - Archive completed projects
   - Generate reports for PI
   - Check notification settings

3. **Quarterly review:**
   - Backup spreadsheet (download copy)
   - Review and update templates
   - Assess system performance
   - Gather user feedback

### For Project Leads

1. **Daily:**
   - Review your daily digest
   - Update task statuses
   - Respond to comments/mentions

2. **Weekly:**
   - Update project status and risk level
   - Review team tasks
   - Plan next week's work
   - Update milestones

3. **When starting a project:**
   - Use a template if available
   - Add all team members
   - Set up milestones
   - Create initial tasks

### For All Users

1. Keep tasks updated (status, due dates, actual hours)
2. Use comments for communication
3. @mention team members for visibility
4. Tag tasks appropriately
5. Link files/docs via Attachments or Drive URLs
6. Close completed tasks promptly

---

## Advanced Configuration

### Customizing Email Templates

Edit `EmailTemplates.gs` (if created) or modify email functions in:
- `NotificationService.gs` > `sendEmail()`
- `NotificationService.gs` > `generateDailyDigest()`
- `NotificationService.gs` > `generateWeeklyDigest()`

### Adding Custom Fields

1. Add column to appropriate sheet
2. Update header row
3. Update corresponding Service file to include new field
4. Update frontend form/display if needed

### Integrating with Google Drive

Auto-create project folders:

```javascript
// Add to ProjectService.createProject()
const folder = DriveApp.createFolder(projectData.Title);
const folderURL = folder.getUrl();
// Store folderURL in project record
```

### Backup Strategy

**Automated backup script:**

```javascript
function backupSpreadsheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const backup = ss.copy('PIXL PM Backup - ' + new Date().toISOString());

  // Move to backup folder
  const backupFolder = DriveApp.getFolderById('YOUR_FOLDER_ID');
  DriveApp.getFileById(backup.getId()).moveTo(backupFolder);
}
```

Set up monthly trigger for this function.

---

## Appendix: Quick Reference

### Keyboard Shortcuts (planned)
- Create task: `Ctrl/Cmd + K`
- Search: `Ctrl/Cmd + /`
- Navigate projects: `G + P`

### Status Meanings

**Project Statuses:**
- Planning: Pre-launch, not yet active
- Active: Currently in progress
- On Hold: Temporarily paused
- Completed: Successfully finished
- Archived: Completed and archived

**Task Statuses:**
- To Do: Not started
- In Progress: Being worked on
- In Review: Awaiting review/approval
- Done: Completed
- Blocked: Cannot proceed (dependency/issue)

### Priority Levels
- **Critical**: Urgent, highest priority
- **High**: Important, needs attention soon
- **Medium**: Standard priority
- **Low**: Nice to have, not urgent

---

**Need help? Contact your lab IT support or the system administrator.**
