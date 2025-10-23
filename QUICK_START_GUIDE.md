# 🚀 Quick Start Guide - Central Admin Dashboard

## ⚡ 3-Minute Setup

### **Step 1: Install node-cron** (30 seconds)
```bash
cd d:\shivani\screen_mirror\central-admin\server
npm install node-cron
```

### **Step 2: Start Server** (10 seconds)
```bash
node app.js
```

Wait for:
```
⏰ Automated session scheduler started (checks every minute)
✅ Server running on port 7401
```

### **Step 3: Access Dashboard** (10 seconds)
Open browser: `http://192.168.29.144:7401/central-admin/dashboard/admin-dashboard-v2.html`

### **Step 4: Login** (10 seconds)
Enter passkey: **`admin123`**

### **Step 5: Upload Sample Timetable** (30 seconds)
1. Click **Timetable** tab
2. Click or drag `sample_timetable.csv` to upload area
3. Check "Replace existing timetable"
4. Wait for success message

### **Step 6: Verify** (30 seconds)
- ✅ Stats show: **15 Timetable Entries**
- ✅ Timetable displays all sessions grouped by day
- ✅ System tab shows: **Scheduler is running**

## ✅ You're Done!

**The system is now:**
- 🔒 Secured with passkey
- ⏰ Running automated scheduler
- 📅 Has 15 sessions loaded
- 📥 Will auto-export CSV reports
- 🤖 Will auto-start/end sessions based on timetable

---

## 🧪 Quick Test

### **Test Automated Session (Immediate):**

1. Go to **System** tab
2. Click **"Trigger Scheduler Manually"**
3. Check if any session should be active now
4. If not, modify a timetable entry to start in 1 minute

### **Test Adding a Session:**

1. Go to **Timetable** tab
2. Click **"Add Session"**
3. Fill form:
   - Faculty: Test Professor
   - Subject: Test Lab
   - Lab: CC1
   - Day: Monday
   - Start: 09:00
   - End: 11:00
4. Click **"Save"**
5. ✅ See new session in timetable

### **Test CSV Export:**

1. Manually start a session (if old dashboard still has button)
2. Or wait for auto-start
3. End the session
4. Go to **Reports** tab
5. ✅ See new CSV file
6. Click **Download**

---

## 🔑 Default Credentials

**Admin Passkey:** `admin123`

**To Change:**
```bash
# Generate new hash
node -e "console.log(require('bcryptjs').hashSync('YourNewPassword', 10))"

# Add to .env file:
ADMIN_PASSKEY_HASH=<the_generated_hash>
```

---

## 📁 Important Files

**Dashboard:**
- `central-admin/dashboard/admin-dashboard-v2.html` - Main page
- `central-admin/dashboard/admin-dashboard-v2.css` - Styling
- `central-admin/dashboard/admin-dashboard-v2.js` - Logic

**Backend:**
- `central-admin/server/app.js` - Server with all APIs

**Sample:**
- `sample_timetable.csv` - 15 test sessions

**Documentation:**
- `COMPLETE_ADMIN_DASHBOARD_UPGRADE.md` - Full guide
- `ADMIN_DASHBOARD_UPGRADE_README.md` - API docs
- `QUICK_START_GUIDE.md` - This file

---

## 🐛 Troubleshooting

**"Cannot find module 'node-cron'"**
→ Run: `npm install node-cron`

**"Invalid passkey"**
→ Default is `admin123` (case sensitive)

**"Timetable not uploading"**
→ Check CSV has headers: `facultyName,subject,labId,weekDay,sessionStart,sessionEnd`

**"Scheduler not starting sessions"**
→ Check `weekDay` (0=Sunday, 1=Monday) and time format `HH:MM`

**"Dashboard shows old version"**
→ Clear browser cache (Ctrl+F5) or access: `admin-dashboard-v2.html`

---

## 📱 Access Points

**New Dashboard:**
`http://192.168.29.144:7401/central-admin/dashboard/admin-dashboard-v2.html`

**Old Dashboard (still works):**
`http://192.168.29.144:7401/central-admin/dashboard/admin-dashboard.html`

**Sample Timetable:**
`http://192.168.29.144:7401/sample_timetable.csv`

**Student Management:**
`http://192.168.29.144:7401/student-management-system.html`

---

## ✅ Success Checklist

After setup, you should see:

- [x] Dashboard loads with passkey screen
- [x] Can login with `admin123`
- [x] Stats show timetable entries count
- [x] Can upload CSV timetable
- [x] Timetable displays grouped by day
- [x] Can add/edit/delete sessions
- [x] System tab shows scheduler running
- [x] No console errors

If all checked: **🎉 System is working perfectly!**

---

## 🎯 What's Next?

1. **Customize Timetable:** Add your actual lab schedule
2. **Change Passkey:** Use your secure password
3. **Test Automation:** Wait for scheduled time or trigger manually
4. **Monitor Reports:** Check Reports tab for auto-generated CSVs
5. **Manage Requests:** Faculty can submit change requests

---

## 📞 Need Help?

Check full documentation:
- `COMPLETE_ADMIN_DASHBOARD_UPGRADE.md` - Complete guide
- `ADMIN_DASHBOARD_UPGRADE_README.md` - API reference

---

**Enjoy your automated lab management system! 🚀**
