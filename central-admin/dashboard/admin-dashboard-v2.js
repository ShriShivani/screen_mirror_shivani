// Central Admin Dashboard V2 - JavaScript
const SERVER_URL = 'http://192.168.29.144:7401';
let socket = null;
let timetableData = [];
let isAuthenticated = false;

// ============================================================
// PASSKEY AUTHENTICATION
// ============================================================

function togglePasskeyVisibility() {
    const input = document.getElementById('passkeyInput');
    const icon = document.querySelector('.toggle-passkey');
    if (input.type === 'password') {
        input.type = 'text';
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash');
    } else {
        input.type = 'password';
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye');
    }
}

async function verifyPasskey() {
    const passkey = document.getElementById('passkeyInput').value;
    const errorDiv = document.getElementById('passkeyError');
    const attemptsDiv = document.getElementById('passkeyAttempts');
    
    if (!passkey) {
        errorDiv.textContent = 'Please enter a passkey';
        errorDiv.style.display = 'block';
        return;
    }
    
    try {
        const response = await fetch(`${SERVER_URL}/api/admin/verify-passkey`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ passkey })
        });
        
        const result = await response.json();
        
        if (result.success) {
            isAuthenticated = true;
            document.getElementById('passkeyScreen').style.display = 'none';
            document.getElementById('dashboardContent').style.display = 'block';
            initializeDashboard();
        } else {
            errorDiv.textContent = result.error;
            errorDiv.style.display = 'block';
            
            if (result.attemptsLeft !== undefined) {
                attemptsDiv.textContent = `Attempts remaining: ${result.attemptsLeft}`;
                attemptsDiv.style.display = 'block';
            }
            
            if (result.blockedUntil) {
                document.getElementById('passkeyInput').disabled = true;
                const minutes = Math.ceil((new Date(result.blockedUntil) - new Date()) / 60000);
                errorDiv.textContent = `Access blocked for ${minutes} minutes`;
            }
        }
    } catch (error) {
        errorDiv.textContent = 'Connection error. Please try again.';
        errorDiv.style.display = 'block';
    }
}

// Enter key support
document.addEventListener('DOMContentLoaded', () => {
    const passkeyInput = document.getElementById('passkeyInput');
    if (passkeyInput) {
        passkeyInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') verifyPasskey();
        });
    }
});

// ============================================================
// DASHBOARD INITIALIZATION
// ============================================================

function initializeDashboard() {
    console.log('✅ Dashboard authenticated and initialized');
    
    // Initialize Socket.IO
    socket = io(SERVER_URL);
    
    socket.on('connect', () => {
        console.log('✅ Socket connected');
        socket.emit('register-admin');
    });
    
    socket.on('session-auto-started', (data) => {
        showNotification('Session Auto-Started', `${data.subject} - ${data.faculty}`, 'success');
        updateAutomatedBanner(data);
        loadStats();
    });
    
    socket.on('session-auto-ended', (data) => {
        showNotification('Session Auto-Ended', `${data.subject} - CSV: ${data.csvExported}`, 'info');
        hideAutomatedBanner();
        loadStats();
        loadExports();
    });
    
    // Screen monitoring Socket.IO events
    socket.on('active-sessions', (sessions) => {
        console.log('📋 Received active sessions:', sessions.length);
        displayActiveStudents(sessions);
    });
    
    socket.on('webrtc-answer', ({ answer, sessionId }) => {
        console.log('📹 WebRTC answer received for session:', sessionId);
        handleWebRTCAnswer(answer, sessionId);
    });
    
    socket.on('webrtc-ice-candidate', ({ candidate, sessionId }) => {
        console.log('🧊 ICE candidate received from kiosk for session:', sessionId);
        handleICECandidate(candidate, sessionId);
    });
    
    socket.on('student-logout', (data) => {
        console.log('👋 Student logged out:', data.sessionId);
        // Remove student card
        const card = document.getElementById(`student-${data.sessionId}`);
        if (card) card.remove();
        
        // Stop monitoring
        stopMonitoring(data.sessionId);
        connectedStudents.delete(data.sessionId);
        
        // Update count
        const countEl = document.getElementById('connectedCount');
        if (countEl) countEl.textContent = connectedStudents.size;
    });
    
    // Start clock
    updateClock();
    setInterval(updateClock, 1000);
    
    // Load initial data
    loadStats();
    loadTimetable();
    loadExports();
    loadRequests();
    loadSchedulerStatus();
    loadActiveSessions();
    
    // Request active sessions for screen monitoring
    setTimeout(() => {
        if (socket && socket.connected) {
            socket.emit('get-active-sessions');
        }
    }, 2000);
    
    // Setup file upload drag & drop
    setupDragAndDrop();
}

function updateClock() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        second: '2-digit'
    });
    const dateString = now.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric'
    });
    
    const clockEl = document.getElementById('currentTime');
    if (clockEl) {
        clockEl.textContent = `${dateString} ${timeString}`;
    }
}

// ============================================================
// STATISTICS
// ============================================================

async function loadStats() {
    try {
        // Get timetable count
        const ttResponse = await fetch(`${SERVER_URL}/api/timetable`);
        const ttData = await ttResponse.json();
        document.getElementById('totalSessions').textContent = ttData.timetable ? ttData.timetable.length : 0;
        
        // Get scheduler status
        const schedResponse = await fetch(`${SERVER_URL}/api/scheduler/status`);
        const schedData = await schedResponse.json();
        document.getElementById('activeSessions').textContent = schedData.activeSession ? 1 : 0;
        
        // Get exports count
        const expResponse = await fetch(`${SERVER_URL}/api/exports`);
        const expData = await expResponse.json();
        document.getElementById('totalExports').textContent = expData.files ? expData.files.length : 0;
        
        // TODO: Get online students count from sessions
        document.getElementById('totalStudents').textContent = '0';
        
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// ============================================================
// TIMETABLE MANAGEMENT
// ============================================================

function setupDragAndDrop() {
    const uploadArea = document.getElementById('uploadArea');
    if (!uploadArea) return;
    
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('drag-over');
    });
    
    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('drag-over');
    });
    
    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('drag-over');
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            document.getElementById('timetableFile').files = files;
            handleFileUpload({ target: { files: files } });
        }
    });
}

async function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const statusDiv = document.getElementById('uploadStatus');
    statusDiv.innerHTML = '<div class="alert alert-info"><i class="fas fa-spinner fa-spin"></i> Uploading timetable...</div>';
    
    const formData = new FormData();
    formData.append('timetable', file);
    formData.append('replaceExisting', document.getElementById('replaceExisting').checked);
    
    try {
        const response = await fetch(`${SERVER_URL}/api/timetable/upload`, {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (result.success) {
            statusDiv.innerHTML = `<div class="alert alert-success">
                <i class="fas fa-check-circle"></i> Timetable uploaded successfully!<br>
                <strong>${result.inserted} entries added</strong>
                ${result.errors ? `<br><small>Errors: ${result.errors.length}</small>` : ''}
            </div>`;
            loadTimetable();
            loadStats();
        } else {
            statusDiv.innerHTML = `<div class="alert alert-danger">
                <i class="fas fa-exclamation-circle"></i> Upload failed: ${result.error}
            </div>`;
        }
    } catch (error) {
        statusDiv.innerHTML = `<div class="alert alert-danger">
            <i class="fas fa-exclamation-circle"></i> Upload error: ${error.message}
        </div>`;
    }
}

async function loadTimetable() {
    const contentDiv = document.getElementById('timetableContent');
    contentDiv.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i><p>Loading timetable...</p></div>';
    
    try {
        const response = await fetch(`${SERVER_URL}/api/timetable`);
        const result = await response.json();
        
        if (result.success && result.timetable.length > 0) {
            timetableData = result.timetable;
            displayTimetable(result.timetable);
        } else {
            contentDiv.innerHTML = `<div class="empty-state">
                <i class="fas fa-calendar-times"></i>
                <p>No timetable entries found</p>
                <button class="btn btn-primary btn-custom mt-3" onclick="showAddSessionModal()">
                    <i class="fas fa-plus"></i> Add First Session
                </button>
            </div>`;
        }
    } catch (error) {
        contentDiv.innerHTML = `<div class="alert alert-danger">Error loading timetable: ${error.message}</div>`;
    }
}

function displayTimetable(timetable) {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const grouped = {};
    
    timetable.forEach(entry => {
        const day = days[entry.weekDay];
        if (!grouped[day]) grouped[day] = [];
        grouped[day].push(entry);
    });
    
    let html = '';
    Object.keys(grouped).sort((a, b) => days.indexOf(a) - days.indexOf(b)).forEach(day => {
        html += `<h5 class="mt-4 mb-3"><i class="fas fa-calendar-day"></i> ${day}</h5>`;
        html += '<table class="timetable-table"><thead><tr>';
        html += '<th>Time</th><th>Subject</th><th>Faculty</th><th>Lab</th><th>Dept/Year</th><th>Actions</th>';
        html += '</tr></thead><tbody>';
        
        grouped[day].forEach(entry => {
            html += `<tr>
                <td><strong>${entry.sessionStart} - ${entry.sessionEnd}</strong><br><small>${entry.duration} mins</small></td>
                <td>${entry.subject}</td>
                <td>${entry.facultyName}<br><small class="text-muted">${entry.facultyEmail || ''}</small></td>
                <td><span class="badge-custom badge-active">${entry.labId}</span></td>
                <td>${entry.department || ''} ${entry.year ? `Year ${entry.year}` : ''}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick='editSession(${JSON.stringify(entry)})'>
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteSession('${entry._id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>`;
        });
        
        html += '</tbody></table>';
    });
    
    document.getElementById('timetableContent').innerHTML = html;
}

function showAddSessionModal() {
    document.getElementById('modalTitle').textContent = 'Add New Session';
    document.getElementById('sessionForm').reset();
    document.getElementById('sessionId').value = '';
    const modal = new bootstrap.Modal(document.getElementById('sessionModal'));
    modal.show();
}

function editSession(entry) {
    document.getElementById('modalTitle').textContent = 'Edit Session';
    document.getElementById('sessionId').value = entry._id;
    document.getElementById('facultyName').value = entry.facultyName;
    document.getElementById('facultyEmail').value = entry.facultyEmail || '';
    document.getElementById('subject').value = entry.subject;
    document.getElementById('labId').value = entry.labId;
    document.getElementById('weekDay').value = entry.weekDay;
    document.getElementById('sessionStart').value = entry.sessionStart;
    document.getElementById('sessionEnd').value = entry.sessionEnd;
    document.getElementById('department').value = entry.department || '';
    document.getElementById('year').value = entry.year || '';
    document.getElementById('section').value = entry.section || '';
    
    const modal = new bootstrap.Modal(document.getElementById('sessionModal'));
    modal.show();
}

async function saveSession() {
    const sessionId = document.getElementById('sessionId').value;
    const isEdit = !!sessionId;
    
    const data = {
        facultyName: document.getElementById('facultyName').value,
        facultyEmail: document.getElementById('facultyEmail').value,
        subject: document.getElementById('subject').value,
        labId: document.getElementById('labId').value,
        weekDay: parseInt(document.getElementById('weekDay').value),
        sessionStart: document.getElementById('sessionStart').value,
        sessionEnd: document.getElementById('sessionEnd').value,
        duration: calculateDuration(document.getElementById('sessionStart').value, document.getElementById('sessionEnd').value),
        department: document.getElementById('department').value,
        year: parseInt(document.getElementById('year').value) || null,
        section: document.getElementById('section').value
    };
    
    try {
        const url = isEdit ? `${SERVER_URL}/api/timetable/${sessionId}` : `${SERVER_URL}/api/timetable/add`;
        const method = isEdit ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('Success', isEdit ? 'Session updated' : 'Session added', 'success');
            bootstrap.Modal.getInstance(document.getElementById('sessionModal')).hide();
            loadTimetable();
            loadStats();
        } else {
            alert('Error: ' + result.error);
        }
    } catch (error) {
        alert('Error saving session: ' + error.message);
    }
}

async function deleteSession(id) {
    if (!confirm('Are you sure you want to delete this session?')) return;
    
    try {
        const response = await fetch(`${SERVER_URL}/api/timetable/${id}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('Success', 'Session deleted', 'success');
            loadTimetable();
            loadStats();
        } else {
            alert('Error: ' + result.error);
        }
    } catch (error) {
        alert('Error deleting session: ' + error.message);
    }
}

function calculateDuration(start, end) {
    const [startH, startM] = start.split(':').map(Number);
    const [endH, endM] = end.split(':').map(Number);
    return (endH * 60 + endM) - (startH * 60 + startM);
}

function downloadSampleTimetable() {
    window.location.href = `${SERVER_URL}/sample_timetable.csv`;
}

// ============================================================
// EXPORTS
// ============================================================

async function loadExports() {
    const contentDiv = document.getElementById('exportsContent');
    contentDiv.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i><p>Loading exports...</p></div>';
    
    try {
        const response = await fetch(`${SERVER_URL}/api/exports`);
        const result = await response.json();
        
        if (result.success && result.files.length > 0) {
            let html = '';
            result.files.forEach(file => {
                const sizeKB = (file.size / 1024).toFixed(2);
                const date = new Date(file.created).toLocaleString();
                html += `<div class="export-file">
                    <div>
                        <i class="fas fa-file-csv text-success"></i>
                        <strong>${file.filename}</strong><br>
                        <small class="text-muted">${sizeKB} KB - ${date}</small>
                    </div>
                    <button class="btn btn-sm btn-primary btn-custom" onclick="downloadExport('${file.filename}')">
                        <i class="fas fa-download"></i> Download
                    </button>
                </div>`;
            });
            contentDiv.innerHTML = html;
        } else {
            contentDiv.innerHTML = `<div class="empty-state">
                <i class="fas fa-file-export"></i>
                <p>No exported reports yet</p>
                <small class="text-muted">Reports are automatically generated when sessions end</small>
            </div>`;
        }
    } catch (error) {
        contentDiv.innerHTML = `<div class="alert alert-danger">Error loading exports: ${error.message}</div>`;
    }
}

function downloadExport(filename) {
    window.location.href = `${SERVER_URL}/api/exports/download/${filename}`;
}

// ============================================================
// FACULTY REQUESTS
// ============================================================

async function loadRequests() {
    const contentDiv = document.getElementById('requestsContent');
    contentDiv.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i><p>Loading requests...</p></div>';
    
    try {
        const response = await fetch(`${SERVER_URL}/api/faculty/requests?status=pending`);
        const result = await response.json();
        
        if (result.success && result.requests.length > 0) {
            let html = '';
            result.requests.forEach(req => {
                html += `<div class="request-card">
                    <div class="d-flex justify-content-between align-items-start mb-2">
                        <div>
                            <h6><i class="fas fa-user"></i> ${req.facultyName}</h6>
                            <small class="text-muted">${req.facultyEmail}</small>
                        </div>
                        <span class="badge-custom badge-${req.status}">${req.status}</span>
                    </div>
                    <p><strong>Request Type:</strong> ${req.requestType.replace(/_/g, ' ')}</p>
                    ${req.proposedChanges ? `<p><strong>Changes:</strong> ${JSON.stringify(req.proposedChanges)}</p>` : ''}
                    ${req.comments ? `<p><strong>Comments:</strong> ${req.comments}</p>` : ''}
                    <div class="action-buttons mt-3">
                        <button class="btn btn-sm btn-success btn-custom" onclick="approveRequest('${req._id}')">
                            <i class="fas fa-check"></i> Approve
                        </button>
                        <button class="btn btn-sm btn-danger btn-custom" onclick="rejectRequest('${req._id}')">
                            <i class="fas fa-times"></i> Reject
                        </button>
                    </div>
                </div>`;
            });
            contentDiv.innerHTML = html;
        } else {
            contentDiv.innerHTML = `<div class="empty-state">
                <i class="fas fa-inbox"></i>
                <p>No pending requests</p>
            </div>`;
        }
    } catch (error) {
        contentDiv.innerHTML = `<div class="alert alert-danger">Error loading requests: ${error.message}</div>`;
    }
}

async function approveRequest(id) {
    const response = prompt('Enter approval message (optional):');
    if (response === null) return;
    
    try {
        const result = await fetch(`${SERVER_URL}/api/faculty/request/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'approved', adminResponse: response })
        });
        
        const data = await result.json();
        
        if (data.success) {
            showNotification('Success', 'Request approved', 'success');
            loadRequests();
        } else {
            alert('Error: ' + data.error);
        }
    } catch (error) {
        alert('Error: ' + error.message);
    }
}

async function rejectRequest(id) {
    const reason = prompt('Enter rejection reason:');
    if (!reason) return;
    
    try {
        const result = await fetch(`${SERVER_URL}/api/faculty/request/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'rejected', adminResponse: reason })
        });
        
        const data = await result.json();
        
        if (data.success) {
            showNotification('Success', 'Request rejected', 'info');
            loadRequests();
        } else {
            alert('Error: ' + data.error);
        }
    } catch (error) {
        alert('Error: ' + error.message);
    }
}

// ============================================================
// SYSTEM STATUS
// ============================================================

async function loadSchedulerStatus() {
    const statusDiv = document.getElementById('schedulerStatus');
    
    try {
        const response = await fetch(`${SERVER_URL}/api/scheduler/status`);
        const result = await response.json();
        
        if (result.success) {
            let html = `<div class="alert alert-success">
                <i class="fas fa-check-circle"></i> Scheduler is running
                <p class="mb-0 mt-2"><small>Checks timetable every minute for auto-start/end</small></p>
            </div>`;
            
            if (result.activeSession) {
                html += `<div class="alert alert-info mt-2">
                    <strong>Active Session:</strong><br>
                    ${result.activeSession.subject} - ${result.activeSession.faculty}<br>
                    <small>Started: ${new Date(result.activeSession.startTime).toLocaleString()}</small>
                </div>`;
            } else {
                html += `<p class="text-muted mt-2">No active automated session</p>`;
            }
            
            statusDiv.innerHTML = html;
        } else {
            statusDiv.innerHTML = '<div class="alert alert-warning">Scheduler status unknown</div>';
        }
    } catch (error) {
        statusDiv.innerHTML = `<div class="alert alert-danger">Error: ${error.message}</div>`;
    }
}

async function manualTriggerScheduler() {
    if (!confirm('Manually trigger the scheduler? This will check the timetable immediately.')) return;
    
    try {
        const response = await fetch(`${SERVER_URL}/api/scheduler/trigger`, {
            method: 'POST'
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('Success', 'Scheduler triggered', 'success');
            loadSchedulerStatus();
            loadStats();
        } else {
            alert('Error: ' + result.error);
        }
    } catch (error) {
        alert('Error: ' + error.message);
    }
}

async function emergencyClear() {
    if (!confirm('⚠️ EMERGENCY CLEAR: This will end all active sessions and clear data. Are you sure?')) return;
    if (!confirm('This action cannot be undone. Continue?')) return;
    
    try {
        const response = await fetch(`${SERVER_URL}/api/force-clear-all`, {
            method: 'POST'
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('Success', 'All sessions cleared', 'success');
            loadStats();
            loadSchedulerStatus();
        } else {
            alert('Error: ' + result.error);
        }
    } catch (error) {
        alert('Error: ' + error.message);
    }
}

// ============================================================
// AUTOMATED BANNER
// ============================================================

function updateAutomatedBanner(data) {
    const banner = document.getElementById('automatedBanner');
    const info = document.getElementById('sessionInfo');
    
    info.textContent = `${data.subject} by ${data.faculty} - Expected end: ${data.expectedEnd}`;
    banner.classList.add('active');
}

function hideAutomatedBanner() {
    const banner = document.getElementById('automatedBanner');
    banner.classList.remove('active');
}

function viewActiveSession() {
    // Switch to system status tab
    const systemTab = document.querySelector('[data-bs-target="#systemTab"]');
    const tab = new bootstrap.Tab(systemTab);
    tab.show();
}

// ============================================================
// NOTIFICATIONS
// ============================================================

function showNotification(title, message, type = 'info') {
    // Simple alert for now - can be replaced with toast notifications
    console.log(`[${type.toUpperCase()}] ${title}: ${message}`);
    
    // Create toast notification
    const toastHtml = `<div class="position-fixed bottom-0 end-0 p-3" style="z-index: 11">
        <div class="toast show" role="alert">
            <div class="toast-header bg-${type} text-white">
                <strong class="me-auto">${title}</strong>
                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast"></button>
            </div>
            <div class="toast-body">${message}</div>
        </div>
    </div>`;
    
    const container = document.createElement('div');
    container.innerHTML = toastHtml;
    document.body.appendChild(container);
    
    setTimeout(() => {
        container.remove();
    }, 5000);
}

// ============================================================
// SCREEN MONITORING (WebRTC)
// ============================================================

let connectedStudents = new Map();
let monitoringConnections = new Map();

function refreshScreens() {
    if (socket && socket.connected) {
        socket.emit('get-active-sessions');
        showNotification('Refreshing', 'Reloading all student screens...', 'info');
    }
}

// Display active students in grid
function displayActiveStudents(sessions) {
    const grid = document.getElementById('studentsGrid');
    const countEl = document.getElementById('connectedCount');
    
    if (!sessions || sessions.length === 0) {
        if (connectedStudents.size === 0) {
            grid.innerHTML = `<div class="empty-state">
                <i class="fas fa-desktop"></i>
                <p>No students connected yet</p>
                <small class="text-muted">Students will appear here when they login to lab computers</small>
            </div>`;
        }
        if (countEl) countEl.textContent = '0';
        return;
    }
    
    grid.innerHTML = '';
    connectedStudents.clear();
    
    if (countEl) countEl.textContent = sessions.length;
    
    sessions.forEach(session => {
        const sessionId = session._id || session.sessionId || session.id;
        if (sessionId) {
            connectedStudents.set(sessionId, session);
            addStudentCard(session);
            
            // Auto-start monitoring after delay
            setTimeout(() => {
                if (!monitoringConnections.has(sessionId)) {
                    startMonitoring(sessionId);
                }
            }, 5000);
        }
    });
}

// Add student card to grid
function addStudentCard(sessionData) {
    const sessionId = sessionData._id || sessionData.sessionId || sessionData.id;
    const grid = document.getElementById('studentsGrid');
    
    const card = document.createElement('div');
    card.className = 'student-card';
    card.id = `student-${sessionId}`;
    
    card.innerHTML = `
        <div class="student-info">
            <h4>
                <span class="status-indicator status-online"></span>
                ${sessionData.studentName || 'Unknown Student'}
            </h4>
            <p><i class="fas fa-id-card"></i> ${sessionData.studentId || 'N/A'}</p>
            <p><i class="fas fa-desktop"></i> ${sessionData.systemNumber || 'N/A'}</p>
            <p><i class="fas fa-clock"></i> ${new Date(sessionData.loginTime).toLocaleTimeString()}</p>
        </div>
        
        <div class="video-container" id="video-${sessionId}">
            <div class="screen-preview">
                <span>📹 Starting monitoring...</span>
            </div>
        </div>
        
        <div class="student-controls">
            <button class="btn btn-sm btn-primary" onclick="startMonitoring('${sessionId}')">
                <i class="fas fa-play"></i> Watch
            </button>
            <button class="btn btn-sm btn-danger" onclick="stopMonitoring('${sessionId}')">
                <i class="fas fa-stop"></i> Stop
            </button>
        </div>
        <div id="status-${sessionId}" style="font-size: 0.8rem; margin-top: 0.5rem; color: #666;"></div>
    `;
    
    grid.appendChild(card);
}

// Start monitoring a student
async function startMonitoring(sessionId) {
    try {
        console.log('📹 Starting monitoring for session:', sessionId);
        
        const videoContainer = document.getElementById(`video-${sessionId}`);
        if (!videoContainer) {
            throw new Error('Video container not found');
        }
        
        // Create video element
        const video = document.createElement('video');
        video.autoplay = true;
        video.muted = true;
        video.style.width = '100%';
        video.style.height = '100%';
        video.style.objectFit = 'cover';
        
        videoContainer.innerHTML = '';
        videoContainer.appendChild(video);
        
        // Create WebRTC peer connection
        const peerConnection = new RTCPeerConnection({
            iceServers: [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:stun1.l.google.com:19302' },
                { urls: 'stun:stun2.l.google.com:19302' }
            ],
            iceCandidatePoolSize: 10
        });
        
        // Handle remote stream
        peerConnection.ontrack = (event) => {
            console.log('📺 ✅ RECEIVED REMOTE STREAM for session:', sessionId);
            video.srcObject = event.streams[0];
        };
        
        // Handle ICE candidates
        peerConnection.onicecandidate = (event) => {
            if (event.candidate) {
                socket.emit('webrtc-ice-candidate', {
                    candidate: event.candidate,
                    sessionId: sessionId
                });
            }
        };
        
        // Monitor connection state
        peerConnection.onconnectionstatechange = () => {
            console.log('🔄 Connection state:', peerConnection.connectionState);
            const statusDiv = document.getElementById(`status-${sessionId}`);
            if (statusDiv) {
                statusDiv.textContent = `Status: ${peerConnection.connectionState}`;
            }
        };
        
        // Create offer
        const offer = await peerConnection.createOffer({
            offerToReceiveVideo: true,
            offerToReceiveAudio: false
        });
        await peerConnection.setLocalDescription(offer);
        
        // Send offer to kiosk
        socket.emit('admin-offer', {
            offer: offer,
            sessionId: sessionId,
            adminSocketId: socket.id
        });
        
        monitoringConnections.set(sessionId, peerConnection);
        
        const studentCard = document.getElementById(`student-${sessionId}`);
        if (studentCard) {
            studentCard.classList.add('monitoring');
        }
        
    } catch (error) {
        console.error('Error starting monitoring:', error);
        showNotification('Error', 'Failed to start monitoring: ' + error.message, 'danger');
    }
}

// Stop monitoring a student
function stopMonitoring(sessionId) {
    const peerConnection = monitoringConnections.get(sessionId);
    if (peerConnection) {
        peerConnection.close();
        monitoringConnections.delete(sessionId);
    }
    
    const videoContainer = document.getElementById(`video-${sessionId}`);
    if (videoContainer) {
        videoContainer.innerHTML = '<div class="screen-preview"><span>Click "Watch" to monitor</span></div>';
    }
    
    const studentCard = document.getElementById(`student-${sessionId}`);
    if (studentCard) {
        studentCard.classList.remove('monitoring');
    }
}

// Handle WebRTC answer
function handleWebRTCAnswer(answer, sessionId) {
    const peerConnection = monitoringConnections.get(sessionId);
    if (peerConnection) {
        peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
    }
}

// Handle ICE candidate
function handleICECandidate(candidate, sessionId) {
    const peerConnection = monitoringConnections.get(sessionId);
    if (peerConnection) {
        peerConnection.addIceCandidate(new RTCIceCandidate(candidate))
            .catch(error => console.error('Error adding ICE candidate:', error));
    }
}

// ============================================================
// MANUAL SESSION CREATION
// ============================================================

async function createManualSession() {
    const subject = document.getElementById('sessionSubject').value;
    const faculty = document.getElementById('sessionFaculty').value;
    const year = parseInt(document.getElementById('sessionYear').value);
    const department = document.getElementById('sessionDepartment').value;
    const section = document.getElementById('sessionSection').value;
    const periods = parseInt(document.getElementById('sessionPeriods').value);
    
    if (!subject || !faculty) {
        showNotification('Error', 'Please fill in Subject and Faculty Name', 'danger');
        return;
    }
    
    const statusDiv = document.getElementById('sessionCreateStatus');
    statusDiv.innerHTML = '<div class="alert alert-info"><i class="fas fa-spinner fa-spin"></i> Creating session...</div>';
    
    try {
        const response = await fetch(`${SERVER_URL}/api/start-lab-session`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                subject,
                faculty,
                year,
                department,
                section,
                periods
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            statusDiv.innerHTML = `<div class="alert alert-success">
                <i class="fas fa-check-circle"></i> Session started successfully!<br>
                <strong>${result.session.subject}</strong> by ${result.session.faculty}
            </div>`;
            
            // Clear form
            document.getElementById('createSessionForm').reset();
            
            // Refresh active sessions
            setTimeout(() => {
                loadActiveSessions();
                statusDiv.innerHTML = '';
            }, 3000);
            
            showNotification('Success', 'Lab session started successfully!', 'success');
        } else {
            statusDiv.innerHTML = `<div class="alert alert-danger">
                <i class="fas fa-exclamation-circle"></i> Error: ${result.error}
            </div>`;
        }
    } catch (error) {
        statusDiv.innerHTML = `<div class="alert alert-danger">
            <i class="fas fa-exclamation-circle"></i> Error: ${error.message}
        </div>`;
    }
}

// Load active sessions
async function loadActiveSessions() {
    const contentDiv = document.getElementById('activeSessionsContent');
    contentDiv.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i><p>Loading sessions...</p></div>';
    
    try {
        const response = await fetch(`${SERVER_URL}/api/lab-sessions/active`);
        const result = await response.json();
        
        if (result.success && result.sessions.length > 0) {
            let html = '';
            result.sessions.forEach(session => {
                const startTime = new Date(session.startTime).toLocaleString();
                const duration = session.expectedDuration || 'N/A';
                
                html += `<div class="session-card active">
                    <h5><i class="fas fa-chalkboard-teacher"></i> ${session.subject}</h5>
                    <div class="session-info">
                        <div class="session-info-item">
                            <label>Faculty</label>
                            <strong>${session.faculty}</strong>
                        </div>
                        <div class="session-info-item">
                            <label>Department</label>
                            <strong>${session.department}</strong>
                        </div>
                        <div class="session-info-item">
                            <label>Year & Section</label>
                            <strong>Year ${session.year} - ${session.section}</strong>
                        </div>
                        <div class="session-info-item">
                            <label>Started</label>
                            <strong>${startTime}</strong>
                        </div>
                        <div class="session-info-item">
                            <label>Duration</label>
                            <strong>${duration} mins</strong>
                        </div>
                        <div class="session-info-item">
                            <label>Status</label>
                            <strong class="text-success">ACTIVE</strong>
                        </div>
                    </div>
                    <button class="btn btn-sm btn-danger btn-custom" onclick="endSession('${session._id}')">
                        <i class="fas fa-stop-circle"></i> End Session
                    </button>
                </div>`;
            });
            contentDiv.innerHTML = html;
        } else {
            contentDiv.innerHTML = `<div class="empty-state">
                <i class="fas fa-chalkboard-teacher"></i>
                <p>No active sessions</p>
                <small class="text-muted">Create a new session to get started</small>
            </div>`;
        }
    } catch (error) {
        contentDiv.innerHTML = `<div class="alert alert-danger">Error loading sessions: ${error.message}</div>`;
    }
}

// End a session
async function endSession(sessionId) {
    if (!confirm('Are you sure you want to end this session? All students will be logged out.')) return;
    
    try {
        const response = await fetch(`${SERVER_URL}/api/end-lab-session`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId })
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('Success', 'Session ended successfully. CSV exported!', 'success');
            loadActiveSessions();
            loadExports();
        } else {
            showNotification('Error', result.error, 'danger');
        }
    } catch (error) {
        showNotification('Error', error.message, 'danger');
    }
}

console.log('✅ Admin Dashboard V2 JavaScript loaded');
