# PIXL Lab Project Management System - Deployment Guide

## Prerequisites

- Google Account with access to Google Sheets and Apps Script
- Admin/lab manager email addresses for initial setup

---

## Step 1: Create Google Spreadsheet

1. Go to [Google Sheets](https://sheets.google.com)
2. Create a new blank spreadsheet
3. Name it: **PIXL Lab Project Manager**
4. Note the spreadsheet URL/ID for reference

---

## Step 2: Open Apps Script Editor

1. In your spreadsheet, click **Extensions** > **Apps Script**
2. This opens the Apps Script editor in a new tab

---

## Step 3: Add All Apps Script Files

### Method A: Copy files one by one

For each `.gs` file in the `apps-script` directory:

1. In Apps Script editor, click the **+** next to "Files"
2. Select **Script** to create a new `.gs` file
3. Name it exactly as shown (e.g., `Config`, `Utils`, `Setup`, etc.)
4. Copy the contents from the repository file and paste into the editor
5. Save (Ctrl+S or Cmd+S)

**Files to add (in order):**
1. `Config.gs`
2. `Utils.gs`
3. `Auth.gs`
4. `AuditLog.gs`
5. `Setup.gs`
6. `services/UserService.gs`
7. `services/ProjectService.gs`
8. `services/TaskService.gs`
9. `services/CommentService.gs`
10. `services/MilestoneService.gs`
11. `services/DeliverableService.gs`
12. `services/IntakeService.gs`
13. `services/SessionService.gs`
14. `services/EquipmentService.gs`
15. `services/WikiService.gs`
16. `services/NotificationService.gs`
17. `views/DashboardView.gs`
18. `Triggers.gs`
19. `Code.gs`

**HTML file:**
1. Click the **+** next to "Files"
2. Select **HTML** to create a new `.html` file
3. Name it: `index`
4. Copy the contents from `index.html` and paste
5. Save

### Method B: Use clasp (Command Line)

If you have [clasp](https://github.com/google/clasp) installed:

```bash
# Install clasp (once)
npm install -g @google/clasp

# Login
clasp login

# Clone your Apps Script project (get scriptId from project settings)
clasp clone <scriptId>

# Copy all files from apps-script directory to the cloned folder
# Then push to Apps Script
clasp push
```

---

## Step 4: Run Initial Setup

1. In Apps Script editor, select `Setup.gs` from the files list
2. In the function dropdown (next to Run button), select **`setupSheets`**
3. Click **Run** (▶️ button)
4. You'll be prompted to authorize the script:
   - Click **Review Permissions**
   - Choose your Google account
   - Click **Advanced** > **Go to PIXL Lab Project Manager (unsafe)**
   - Click **Allow**
5. Wait for execution to complete (check execution log at bottom)
6. Go back to your spreadsheet - you should now see 17 new tabs created!

---

## Step 5: Add Admin Users

1. In Apps Script editor, select function **`setupDefaultUsers`**
2. Click **Run**
3. A dialog will appear in your spreadsheet asking for email address
4. Enter your admin email (e.g., `jane.doe@lab.edu`)
5. Click **OK**
6. Enter your name when prompted
7. Repeat for additional admins/lab managers

**OR manually:**
1. Go to the **Users** tab in your spreadsheet
2. Add a row with:
   - UserID: Generate a UUID (use [uuidgenerator.net](https://www.uuidgenerator.net/))
   - Email: Your email
   - Name: Your full name
   - Role: `PI` or `Lab Manager`
   - Active: `TRUE`
   - NotificationPrefs: `{"daily":true,"weekly":true,"mentions":true}`
   - CreatedAt: Today's date
   - LastLoginAt: (leave empty)

---

## Step 6: Configure Settings

1. Go to the **Config** tab in your spreadsheet
2. Update the **ADMIN_EMAILS** value with comma-separated admin emails:
   ```
   pi@lab.edu,manager@lab.edu
   ```
3. Review and adjust other settings as needed:
   - `APP_NAME` - Change if desired
   - `NOTIFICATION_ENABLED` - Set to `false` to disable email notifications
   - `DAILY_DIGEST_TIME` - Time for daily digest (HH:MM format)
   - Customize status lists if needed

---

## Step 7: Install Time-based Triggers

1. In Apps Script editor, select function **`installTriggers`**
2. Click **Run**
3. Wait for confirmation alert in spreadsheet
4. Verify triggers are installed:
   - Click **Triggers** (clock icon) in left sidebar
   - You should see 3 triggers:
     - `runDailyTasks` - Daily at 8:00 AM
     - `runWeeklyTasks` - Weekly on Sunday at 6:00 PM
     - `runHourlyTasks` - Every hour

---

## Step 8: Deploy as Web App

1. In Apps Script editor, click **Deploy** > **New deployment**
2. Click **Select type** > **Web app**
3. Configure deployment:
   - **Description**: "PIXL Lab PM - v1.0"
   - **Execute as**: `Me (your email)`
   - **Who has access**: `Anyone with Google account` (auth is handled in code)
4. Click **Deploy**
5. **Copy the Web App URL** - this is your app's permanent URL!
6. Click **Authorize access** if prompted
7. You may see a warning - click **Advanced** > **Go to PIXL Lab PM**
8. Click **Allow**

---

## Step 9: Test the Web App

1. Open the Web App URL in a new browser tab
2. You should see the login screen or main dashboard
3. Test core functions:
   - ✅ Create a project
   - ✅ Create a task
   - ✅ Add a comment
   - ✅ Submit an intake form
   - ✅ View dashboard

---

## Step 10: Share with Team

1. **Share the spreadsheet:**
   - Click **Share** button in Google Sheets
   - Add team members with **Editor** access (so triggers work for everyone)
   - Or share with specific people/groups

2. **Add team members as users:**
   - Option A: Use the web app's admin panel (when implemented)
   - Option B: Manually add to **Users** tab
   - Option C: Run `setupDefaultUsers()` multiple times

3. **Share the Web App URL:**
   - Send the Web App URL to your team
   - Bookmark it for easy access
   - Pin it in team chat

---

## Step 11: Optional - Create Sample Data

To test with sample data:

1. In Apps Script editor, select function **`createSampleData`**
2. Click **Run**
3. This creates:
   - 1 sample project
   - 2 sample tasks
   - 1 sample equipment item

---

## Deployment Complete! 🎉

Your PIXL Lab Project Management System is now live and ready to use.

---

## Updating the Deployment

When you make code changes:

1. Edit the `.gs` or `.html` files in Apps Script editor
2. Save your changes
3. Go to **Deploy** > **Manage deployments**
4. Click **✏️ Edit** on your active deployment
5. Change **Version** to "New version"
6. Add a description of changes
7. Click **Deploy**
8. The Web App URL remains the same!

---

## Troubleshooting

### Users see "Unauthorized" message
- Make sure they're added to the **Users** tab with Active=TRUE
- Check that their email matches exactly (case-sensitive)

### Triggers not running
- Check trigger execution logs: **Executions** in Apps Script editor
- Verify triggers are installed: **Triggers** panel
- Re-run `installTriggers()` if needed

### "Script function not found" error
- Ensure all `.gs` files are saved
- Check for typos in function names
- Refresh the Apps Script editor

### Data not saving
- Check Apps Script execution logs for errors
- Verify spreadsheet permissions (Editor access)
- Check if LockService timeouts are occurring (increase timeout in Config.gs)

### Emails not sending
- Check `NOTIFICATION_ENABLED` is set to `true` in Config sheet
- Verify email quotas (MailApp has daily limits)
- Check user notification preferences in Users sheet

---

## Performance Optimization

For large datasets (>1000 tasks/projects):

1. **Enable caching:**
   - CacheService is already implemented
   - Adjust `CACHE_TIMEOUT` in Config.gs if needed

2. **Batch operations:**
   - All CRUD operations already use batch read/write
   - Avoid per-cell updates

3. **Archive old data:**
   - Triggers auto-archive completed tasks after 90 days
   - Manually archive old projects by setting Status='Archived'

4. **Limit dashboard queries:**
   - Dashboard views use filters to reduce data load
   - Consider adding date range filters for large teams

---

## Security Considerations

1. **Spreadsheet access:**
   - Only give Editor access to trusted team members
   - Admins need Editor access for triggers to work

2. **Sensitive data:**
   - Participant info in Sessions is restricted to PI/Lab Manager/Facilitator
   - Consider encrypting sensitive fields if needed

3. **Audit logging:**
   - All changes are logged in AuditLog sheet
   - Review regularly for suspicious activity

4. **Backup:**
   - Apps Script auto-saves all changes
   - Recommend weekly spreadsheet downloads as backup
   - Use Google Sheets version history for recovery

---

## Next Steps

See **ADMIN_GUIDE.md** for:
- Managing users and permissions
- Creating project templates
- Customizing workflows
- Generating reports
