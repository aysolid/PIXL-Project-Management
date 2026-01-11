# PIXL Project Manager v3.0

**Simple, Clean, Asana-Inspired Project Management**

This is a complete rebuild with a simplified structure and Asana-like interface.

## ✨ What's New in v3.0

- **Simplified Structure**: Only 5 files (vs 19 in v2.0)
- **Asana-Inspired UI**: Clean, professional design
- **Faster Performance**: Consolidated code, fewer API calls
- **Core Features Only**: Projects, Tasks, Users
- **Simple Admin Panel**: Easy user management

## 📁 File Structure

```
apps-script-v3/
├── Code.gs          # Main entry point & API routing
├── Database.gs      # All data operations (Users, Projects, Tasks)
├── Auth.gs          # Simple authentication
├── login.html       # Login page
└── app.html         # Main Asana-inspired app
```

**That's it! Just 5 files total.**

## 🚀 Quick Setup

### Step 1: Create New Apps Script Project

1. Go to https://script.google.com
2. Click "New Project"
3. Name it "PIXL Project Manager v3"

### Step 2: Add Files

Copy and paste each file into Apps Script:

1. **Code.gs** → Copy content from `Code.gs`
2. **Database.gs** → Copy content from `Database.gs`
3. **Auth.gs** → Copy content from `Auth.gs`
4. Click the "+" next to Files → HTML
   - Name: `login` → Copy content from `login.html`
5. Click the "+" next to Files → HTML
   - Name: `app` → Copy content from `app.html`

### Step 3: Create Google Sheet

1. Create a new Google Sheet
2. Note the Spreadsheet ID from the URL:
   ```
   https://docs.google.com/spreadsheets/d/SPREADSHEET_ID_HERE/edit
   ```
3. In Apps Script, update line 6 of `Database.gs`:
   ```javascript
   const SPREADSHEET_ID = 'YOUR_SPREADSHEET_ID_HERE';
   ```

### Step 4: Initialize Database

1. In Apps Script, run the function: `setupDatabase`
2. Authorize the script when prompted
3. Run the function: `setupAdminUser`
4. Enter your admin credentials:
   - Username (e.g., "admin")
   - Password (e.g., "admin123")
   - Name (e.g., "Admin User")
   - Email (e.g., "admin@pixl.edu")

### Step 5: Deploy Web App

1. Click "Deploy" → "New deployment"
2. Click the gear icon ⚙️ → Select "Web app"
3. Settings:
   - **Description**: "PIXL PM v3.0"
   - **Execute as**: Me
   - **Who has access**: Anyone
4. Click "Deploy"
5. Copy the Web App URL

### Step 6: Test

1. Open the Web App URL
2. You'll see the login page
3. Enter your admin username and password
4. You're in! 🎉

## 📊 Database Structure

The app creates 3 simple sheets:

### Users
```
UserID | Username | PasswordHash | Name | Email | Role | Active | CreatedAt
```

### Projects
```
ProjectID | Name | Description | Status | Owner | Members | CreatedAt | UpdatedAt
```

### Tasks
```
TaskID | ProjectID | Title | Description | Status | AssignedTo | Priority | DueDate | CreatedBy | CreatedAt | CompletedAt
```

## 👤 User Roles

- **Admin**: Full access, can manage users
- **Project Lead**: Can create projects, manage team
- **Member**: Can view projects and manage assigned tasks

## 🎯 Core Features

### ✅ What's Included

- ✓ User authentication (username/password)
- ✓ Admin dashboard for user management
- ✓ Project creation and management
- ✓ Task creation with status tracking
- ✓ Clean Asana-like interface
- ✓ Mobile-responsive design

### ❌ What's NOT Included (vs v2.0)

- Wiki/SOP pages
- Equipment tracking
- Intake forms
- Study sessions
- Deliverables tracking
- Milestones
- Attachments
- Comments/mentions
- Email notifications

**Why?** v3.0 focuses on core project management. We removed features that added complexity without being essential. You can always add them back later if needed.

## 🔐 Security

- Passwords are hashed with SHA-256
- Sessions expire after 24 hours
- Role-based access control
- Project-level permissions

## 🎨 UI Design

The interface is inspired by Asana:

- **Left Sidebar**: Navigation (Home, My Tasks, Projects, Admin)
- **Top Bar**: Page title and action buttons
- **Main Content**: Clean cards and lists
- **Modals**: For creating projects, tasks, users

## 📱 Responsive Design

Works on:
- Desktop browsers
- Tablets
- Mobile phones

## 🐛 Troubleshooting

### "Reference Error: function not found"

Make sure all 3 `.gs` files are in your Apps Script project:
- Code.gs
- Database.gs
- Auth.gs

### "Spreadsheet not found"

Update the `SPREADSHEET_ID` in Database.gs with your actual sheet ID.

### Login fails

1. Make sure you ran `setupAdminUser`
2. Check the Users sheet has data
3. Verify username/password are correct

### Blank screen after login

1. Check Apps Script execution logs (View → Logs)
2. Make sure `api` function exists in Code.gs
3. Verify all HTML files are named correctly (`login` and `app`)

## 🆘 Support

1. Check Apps Script execution logs
2. Verify all 5 files are present
3. Make sure database was initialized
4. Check browser console for JavaScript errors

## 🔄 Updating from v2.0

**DON'T migrate**. Start fresh:

1. Create new Apps Script project
2. Create new Google Sheet
3. Set up v3.0 from scratch
4. Manually export critical data from v2.0 if needed

v3.0 is a complete rewrite with different architecture.

## 📝 Adding Users (Admin)

1. Log in as admin
2. Click "Manage Users" in sidebar
3. Click "+ Add User"
4. Fill in details:
   - Username
   - Password
   - Full Name
   - Email
   - Role
5. Share credentials with user

## 🎓 Best Practices

1. **Start Simple**: Create 1-2 test projects first
2. **Add Users Gradually**: Don't create all users at once
3. **Use Strong Passwords**: Minimum 6 characters
4. **Regular Backups**: File → Download as Excel (in Google Sheets)
5. **Test Before Sharing**: Make sure everything works

## 🚀 What's Next?

Once you're comfortable with v3.0:

1. Customize the design (colors, fonts in app.html)
2. Add more task fields (due dates, labels, etc.)
3. Implement task comments
4. Add file attachments
5. Build reporting dashboards

But start with the basics first!

---

**Version**: 3.0
**Updated**: January 11, 2026
**Status**: Ready to deploy ✅

**Philosophy**: Simple, clean, functional. Focus on what matters.
