# PIXL Lab PM - Authentication Update (v2.0)

## Major Changes

This update implements **custom username/password authentication** as requested, replacing the Google account authentication system.

---

## 🔐 New Authentication System

### Overview

The system now uses **username and password authentication** stored directly in Google Sheets, allowing anyone to access the app with their credentials - no Google account required!

### Key Features

- ✅ **Username/Password Login** - Users log in with credentials stored in the Users sheet
- ✅ **Secure Password Storage** - Passwords are hashed using SHA-256 before storage
- ✅ **Session Management** - 24-hour session tokens for seamless authentication
- ✅ **Logout Functionality** - Users can securely log out at any time
- ✅ **Professional Login Page** - Modern, responsive login interface
- ✅ **Session Expiration** - Automatic redirect to login when session expires

### How It Works

1. **User Registration**: Admin creates user account with username, password, email, name, and role
2. **Password Hashing**: Password is hashed with SHA-256 and stored in Users sheet
3. **Login**: User enters username and password on login page
4. **Authentication**: System verifies credentials and generates session token
5. **Session Token**: Token is stored in PropertiesService and passed with all API requests
6. **Logout**: Session token is destroyed, user is redirected to login page

---

## 📊 Updated Database Schema

### Users Sheet

New columns added to support custom authentication:

| Column | Type | Description |
|--------|------|-------------|
| Username | String | Unique username for login (3+ characters) |
| PasswordHash | String | SHA-256 hashed password |

**Full Schema:**
```
UserID, Email, Username, Name, Role, Active, PasswordHash, AvatarURL, NotificationPrefs, CreatedAt, LastLoginAt
```

---

## 🎨 UI Updates

### Login Page (`login.html`)

- Professional gradient design matching app branding
- Username and password input fields
- Loading state during authentication
- Error message display
- Responsive design for all devices

### Main App Updates

- **Logout Button** in navbar (top right)
- Session token automatically included in all API calls
- Auto-redirect to login on session expiration
- Token-based authentication throughout

### Admin Panel

**Updated "Add User" Form:**
- ✅ Username field (required, min 3 characters)
- ✅ Password field (required, min 6 characters)
- ✅ Email field (for contact purposes)
- ✅ Name field
- ✅ Role dropdown

---

## 🔧 Technical Implementation

### Files Modified

1. **Auth.gs** - Complete rewrite with custom authentication
   - `authenticateUser(username, password)` - Login function
   - `validateSession(token)` - Session validation
   - `destroySession(token)` - Logout function
   - `hashPassword(password)` - SHA-256 password hashing
   - `generateSessionToken()` - Token generation

2. **Code.gs** - Updated for token-based routing
   - `doGet()` now checks for token parameter and shows login page if not authenticated
   - `apiRoute()` updated to handle `login` and `logout` actions
   - All API calls now require token in params

3. **UserService.gs** - Username/password support
   - `getUserByUsername(username)` - Fetch user by username
   - `createUser(userData)` - Now requires Username and Password
   - `updatePassword(userID, newPassword)` - Change password function

4. **Setup.gs** - Updated schema
   - `getUsersHeaders()` includes Username and PasswordHash columns
   - `setupDefaultUsers()` prompts for username and password

5. **login.html** (NEW) - Login page
   - Professional login form
   - Client-side validation
   - API integration
   - Error handling

6. **index.html** - Token integration
   - Token stored in app object
   - Token included in all API calls
   - Logout button and function
   - Session expiration handling
   - Updated Add User modal with username/password

---

## 📖 How to Use (For Admins)

### Initial Setup

1. **Run `setupSheets()`** to create all sheets with new schema
2. **Run `setupDefaultUsers()`** to create first admin user
   - Enter email
   - Enter name
   - **NEW: Enter username** (for login)
   - **NEW: Enter password** (will be hashed)
3. **Deploy Web App** following DEPLOYMENT.md
4. **Share Web App URL** with team

### Adding New Users

**Via Admin Panel (Recommended):**
1. Log in as PI or Lab Manager
2. Navigate to Admin panel
3. Click "+ Add User"
4. Fill in:
   - Username (e.g., "jdoe")
   - Password (min 6 characters)
   - Email (user@domain.com)
   - Full Name
   - Role
5. Click "Add User"
6. Share username and password with the new user

**Via Apps Script (Alternative):**
1. Run `setupDefaultUsers()` function
2. Follow prompts to enter user details

### User Login Flow

1. User visits Web App URL
2. Sees professional login page
3. Enters username and password
4. System authenticates and creates session
5. User is redirected to dashboard with session token
6. Session lasts 24 hours
7. User clicks "Logout" button to end session

---

## 🔒 Security Features

### Password Security
- **SHA-256 Hashing**: Passwords are never stored in plain text
- **Minimum Length**: 6 characters required
- **Validation**: Client and server-side validation

### Session Security
- **24-Hour Expiration**: Sessions automatically expire after 24 hours
- **Token-Based**: Random UUID-based session tokens
- **Server-Side Storage**: Tokens stored in PropertiesService (not client-side)
- **Automatic Cleanup**: Expired sessions are deleted on validation

### Authorization
- **Role-Based Access Control**: Maintained from v1.0
- **Project-Level Permissions**: Users only see assigned projects
- **Admin Functions**: Protected by role checks

---

## 🚨 Important Changes

### Breaking Changes from v1.x

1. **No More Google Account Dependency**
   - Users no longer need Google accounts
   - Email in Users sheet is now just for contact (not authentication)

2. **Login Required**
   - All users must log in with username/password
   - No automatic Google authentication

3. **Session Management**
   - Sessions expire after 24 hours
   - Users must re-login after expiration

### Migration from v1.x

If you have an existing v1.x deployment:

1. **Backup your spreadsheet** (File > Download > Microsoft Excel)
2. **Update all Apps Script files** with new versions
3. **Add Username and PasswordHash columns** to Users sheet manually, OR
4. **Delete and recreate Users sheet** using `setupSheets()`, OR
5. **Run this migration script** in Apps Script:

```javascript
function migrateUsersToV2() {
  const sheet = getSheet(SHEETS.USERS);
  const data = sheet.getDataRange().getValues();

  // Add new columns if they don't exist
  const headers = data[0];
  if (!headers.includes('Username')) {
    sheet.insertColumnBefore(3); // Insert before Name
    sheet.getRange(1, 3).setValue('Username');
  }
  if (!headers.includes('PasswordHash')) {
    sheet.insertColumnBefore(7); // Insert before AvatarURL
    sheet.getRange(1, 7).setValue('PasswordHash');
  }

  Logger.log('Migration complete. Please set usernames and passwords for existing users.');
}
```

6. **Set username and password for each existing user**:
   - Manually in the Users sheet, OR
   - Use Admin Panel to update users

---

## 📋 Deployment Checklist

- ✅ Update all `.gs` files in Apps Script
- ✅ Add `login.html` file
- ✅ Update `index.html` file
- ✅ Run `setupSheets()` (for new installations)
- ✅ Run `setupDefaultUsers()` to create admin user
- ✅ Deploy new version of Web App
- ✅ Test login with admin credentials
- ✅ Add team members via Admin Panel
- ✅ Share login credentials securely with users

---

## 🐛 Troubleshooting

### "Invalid username or password"
- Check username is correct (case-sensitive)
- Verify user exists in Users sheet
- Check user is Active (Active column = TRUE)

### "Session expired" message
- Session lasted 24 hours and expired
- User needs to log in again
- This is normal behavior

### Can't access app after update
- Clear browser cache
- Make sure you deployed new version (not using cached old version)
- Check that username and password columns exist in Users sheet

### Login page doesn't show
- Check that you deployed the Web App with "Execute as: Me"
- Verify `login.html` file exists in Apps Script project
- Check Apps Script execution logs for errors

### Users can't log in after migration
- Make sure Username and PasswordHash columns exist
- Set usernames and passwords for each user
- Verify passwords meet minimum length (6 characters)

---

## 🎓 Best Practices

### For Admins
1. **Use strong passwords** - Encourage users to create secure passwords
2. **Change default passwords** - Users should change initial password
3. **Secure credential sharing** - Share credentials securely (not via email)
4. **Regular audits** - Review Users sheet for inactive accounts
5. **Deactivate unused accounts** - Set Active=FALSE for departed users

### For Users
1. **Don't share credentials** - Each user should have their own account
2. **Log out when done** - Click Logout button before closing browser
3. **Remember username** - Bookmark your username somewhere safe
4. **Report issues** - Contact admin if you can't log in

---

## 📚 API Changes

### New API Actions

- `login` - Authenticate user and get session token
  ```javascript
  apiRoute('login', { username: 'jdoe', password: 'secret123' })
  // Returns: { success: true, token: 'session_xxx', user: {...} }
  ```

- `logout` - Destroy session token
  ```javascript
  apiRoute('logout', { token: 'session_xxx' })
  // Returns: { success: true }
  ```

- `updatePassword` - Change user password
  ```javascript
  apiRoute('updatePassword', { token: 'session_xxx', userID: 'user-123', newPassword: 'newpass' })
  ```

### Updated API Behavior

All existing API actions now **require `token` parameter**:

```javascript
apiRoute('getProjects', { token: 'session_xxx', filters: {} })
apiRoute('createTask', { token: 'session_xxx', ...taskData })
```

---

## 🔄 What's Next (Planned Features)

### Short Term
1. ✅ Custom authentication (DONE in v2.0)
2. Password reset functionality
3. "Remember me" option
4. Password strength indicator
5. Login attempt throttling

### Medium Term
1. Two-factor authentication (optional)
2. Password change on first login
3. Session management dashboard for admins
4. Login history and audit trail
5. Password expiration policy

---

## 📞 Support

If you encounter issues:
1. Check DEPLOYMENT.md for setup instructions
2. Check ADMIN_GUIDE.md for user management
3. Review Apps Script execution logs
4. Verify Users sheet schema matches v2.0
5. Contact lab IT support

---

**Version:** 2.0
**Updated:** January 6, 2026
**Status:** Ready for deployment ✅

**Key Change:** Custom username/password authentication replaces Google account authentication
