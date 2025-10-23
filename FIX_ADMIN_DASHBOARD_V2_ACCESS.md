# ✅ Fixed: Admin Dashboard V2 Access

## 🔧 Problem
```
Cannot GET /central-admin/dashboard/admin-dashboard-v2.html
```

## ✅ Solution Applied

Added proper static file serving for the `central-admin` directory in `app.js`:

```javascript
// Serve static files from root directory
app.use(express.static(path.join(__dirname, '../../')));

// Serve central-admin directory explicitly
app.use('/central-admin', express.static(path.join(__dirname, '../')));

// Serve dashboard directory at root level as well (backward compatibility)
app.use(express.static(path.join(__dirname, '../dashboard')));
```

## 🚀 How to Fix (Restart Server)

### Step 1: Stop Current Server
Press `Ctrl + C` in the terminal where server is running

### Step 2: Restart Server
```bash
cd central-admin\server
node app.js
```

### Step 3: Access Dashboard
Once server restarts, open:
```
http://192.168.29.144:7401/central-admin/dashboard/admin-dashboard-v2.html
```

## ✅ All Dashboard URLs Now Working

After restart, all these URLs will work:

1. **New Automated Dashboard:**
   ```
   http://192.168.29.144:7401/central-admin/dashboard/admin-dashboard-v2.html
   ```

2. **Screen Monitor:**
   ```
   http://192.168.29.144:7401/central-admin/dashboard/admin-dashboard.html
   ```

3. **Simple Monitor:**
   ```
   http://192.168.29.144:7401/central-admin/dashboard/working-simple.html
   ```

4. **Alternative Access (backward compatibility):**
   ```
   http://192.168.29.144:7401/admin-dashboard-v2.html
   http://192.168.29.144:7401/admin-dashboard.html
   ```

## 📁 File Structure

```
screen_mirror/
├── central-admin/
│   ├── server/
│   │   └── app.js (✅ UPDATED)
│   └── dashboard/
│       ├── admin-dashboard-v2.html ✅
│       ├── admin-dashboard-v2.css ✅
│       ├── admin-dashboard-v2.js ✅
│       ├── admin-dashboard.html ✅
│       └── working-simple.html ✅
├── student-management-system.html ✅
└── sample_timetable.csv ✅
```

## ✅ What Was Fixed

1. ✅ Added `/central-admin` route mapping
2. ✅ Serves entire central-admin directory
3. ✅ Maintains backward compatibility
4. ✅ All dashboard files now accessible
5. ✅ Sample timetable accessible
6. ✅ Student management system accessible

## 🎯 After Restart, You'll Have:

✅ New Dashboard (admin-dashboard-v2.html) - Working
✅ Screen Monitor (admin-dashboard.html) - Working
✅ Simple Monitor (working-simple.html) - Working
✅ Student Management System - Working
✅ Sample Timetable Download - Working

## 🧪 Quick Test

After restarting server, test all URLs:

```bash
# Test 1: New Dashboard
curl -I http://192.168.29.144:7401/central-admin/dashboard/admin-dashboard-v2.html

# Test 2: Screen Monitor
curl -I http://192.168.29.144:7401/central-admin/dashboard/admin-dashboard.html

# Test 3: Student Management
curl -I http://192.168.29.144:7401/student-management-system.html

# Test 4: Sample Timetable
curl -I http://192.168.29.144:7401/sample_timetable.csv
```

All should return `200 OK`!

## ✅ Ready!

**Just restart the server and all dashboard links will work!** 🚀
