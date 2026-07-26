/* ═══════════════════════════════════════════════════════════
   app.js  —  TaskFlow  |  Vanilla JS, Fetch API, Async/Await
   ═══════════════════════════════════════════════════════════ */

// ── CONSTANTS ────────────────────────────────────────────────
const API = {
  login:    '/api/login',
  register: '/api/register',
  logout:   '/api/logout',
  tasks:    '/api/tasks'
};

// ── LOCAL STORAGE HELPERS ─────────────────────────────────────
function getToken()    { return localStorage.getItem('token');    }
function getUsername() { return localStorage.getItem('username'); }

function saveAuth(token, username) {
  localStorage.setItem('token',    token);
  localStorage.setItem('username', username);
}

function clearAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('username');
}

// ── AUTH HEADERS ──────────────────────────────────────────────
function authHeaders() {
  return {
    'Content-Type':  'application/json',
    'Authorization': getToken() || ''
  };
}

// ── REDIRECT HELPERS ──────────────────────────────────────────
function redirectTo(page) {
  window.location.href = page;
}

function requireAuth() {
  if (!getToken()) redirectTo('auth.html');
}

function requireGuest() {
  if (getToken()) redirectTo('index.html');
}

// ── CURRENT PAGE DETECTION ────────────────────────────────────
const PAGE = window.location.pathname.split('/').pop() || 'index.html';

// ── TOAST NOTIFICATION ─────────────────────────────────────────
function showToast(message, type = 'success') {
  // Remove any existing toast first
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'toast' + (type === 'error' ? ' error' : '');
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ── INLINE MESSAGE (auth page) ────────────────────────────────
function showMsg(id, text, type) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = text;
  el.className   = 'msg ' + type;
}

function clearMsg(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = '';
  el.className   = 'msg';
}

// ═══════════════════════════════════════════════════════════
//  AUTH — LOGIN
// ═══════════════════════════════════════════════════════════
async function handleLogin() {
  const username = document.getElementById('loginUsername').value.trim();
  const password = document.getElementById('loginPassword').value;

  if (!username || !password) {
    showMsg('loginMsg', 'Please enter your username and password.', 'error');
    return;
  }

  const btn = document.getElementById('loginBtn');
  btn.textContent = 'Logging in…';
  btn.disabled    = true;

  try {
    const res  = await fetch(API.login, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ username, password })
    });
    const data = await res.json();

    if (!res.ok) {
      showMsg('loginMsg', data.error || 'Login failed. Try again.', 'error');
      return;
    }

    saveAuth(data.token, data.username);
    redirectTo('index.html');

  } catch {
    showMsg('loginMsg', 'Network error. Is the server running?', 'error');
  } finally {
    btn.textContent = 'Login';
    btn.disabled    = false;
  }
}

// ═══════════════════════════════════════════════════════════
//  AUTH — REGISTER
// ═══════════════════════════════════════════════════════════
async function handleRegister() {
  const username = document.getElementById('regUsername').value.trim();
  const password = document.getElementById('regPassword').value;
  const confirm  = document.getElementById('regConfirm').value;

  if (!username || !password || !confirm) {
    showMsg('registerMsg', 'Please fill in all fields.', 'error');
    return;
  }

  if (password !== confirm) {
    showMsg('registerMsg', 'Passwords do not match.', 'error');
    return;
  }

  if (password.length < 4) {
    showMsg('registerMsg', 'Password must be at least 4 characters.', 'error');
    return;
  }

  const btn = document.getElementById('registerBtn');
  btn.textContent = 'Creating account…';
  btn.disabled    = true;

  try {
    const res  = await fetch(API.register, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ username, password })
    });
    const data = await res.json();

    if (!res.ok) {
      showMsg('registerMsg', data.error || 'Registration failed.', 'error');
      return;
    }

    // Switch to login tab and pre-fill username
    showTab('login');
    showMsg('loginMsg', 'Account created! You can now log in.', 'success');
    document.getElementById('loginUsername').value = username;

  } catch {
    showMsg('registerMsg', 'Network error. Is the server running?', 'error');
  } finally {
    btn.textContent = 'Create Account';
    btn.disabled    = false;
  }
}

// ═══════════════════════════════════════════════════════════
//  AUTH — LOGOUT
// ═══════════════════════════════════════════════════════════
async function handleLogout() {
  try {
    await fetch(API.logout, {
      method:  'POST',
      headers: authHeaders()
    });
  } catch {
    // Even if the request fails, clear local state and redirect
  } finally {
    clearAuth();
    redirectTo('auth.html');
  }
}

// ═══════════════════════════════════════════════════════════
//  AUTH PAGE — TAB TOGGLE
// ═══════════════════════════════════════════════════════════
function showTab(tab) {
  const isLogin = tab === 'login';

  const loginSection    = document.getElementById('loginSection');
  const registerSection = document.getElementById('registerSection');
  const tabLogin        = document.getElementById('tabLogin');
  const tabRegister     = document.getElementById('tabRegister');

  if (loginSection)    loginSection.style.display    = isLogin ? 'block' : 'none';
  if (registerSection) registerSection.style.display = isLogin ? 'none'  : 'block';
  if (tabLogin)        tabLogin.classList.toggle('active',  isLogin);
  if (tabRegister)     tabRegister.classList.toggle('active', !isLogin);

  clearMsg('loginMsg');
  clearMsg('registerMsg');
}

// ═══════════════════════════════════════════════════════════
//  TASKS — FETCH ALL
// ═══════════════════════════════════════════════════════════
async function fetchTasks() {
  try {
    const res = await fetch(API.tasks, { headers: authHeaders() });

    if (res.status === 401) {
      clearAuth();
      redirectTo('auth.html');
      return [];
    }

    const data = await res.json();
    return Array.isArray(data) ? data : [];

  } catch {
    showToast('Failed to load tasks. Check your connection.', 'error');
    return [];
  }
}

// ═══════════════════════════════════════════════════════════
//  TASKS — CREATE
// ═══════════════════════════════════════════════════════════
async function createTask(payload) {
  const res  = await fetch(API.tasks, {
    method:  'POST',
    headers: authHeaders(),
    body:    JSON.stringify(payload)
  });
  return { ok: res.ok, data: await res.json() };
}

// ═══════════════════════════════════════════════════════════
//  TASKS — UPDATE
// ═══════════════════════════════════════════════════════════
async function updateTask(id, payload) {
  const res  = await fetch(`${API.tasks}/${id}`, {
    method:  'PUT',
    headers: authHeaders(),
    body:    JSON.stringify(payload)
  });
  return { ok: res.ok, data: await res.json() };
}

// ═══════════════════════════════════════════════════════════
//  TASKS — DELETE
// ═══════════════════════════════════════════════════════════
async function deleteTask(id) {
  const res  = await fetch(`${API.tasks}/${id}`, {
    method:  'DELETE',
    headers: authHeaders()
  });
  return { ok: res.ok, data: await res.json() };
}

// ═══════════════════════════════════════════════════════════
//  DASHBOARD — RENDER STATS
// ═══════════════════════════════════════════════════════════
function renderStats(tasks) {
  const total    = tasks.length;
  const todo     = tasks.filter(t => t.status === 'Todo').length;
  const progress = tasks.filter(t => t.status === 'In Progress').length;
  const done     = tasks.filter(t => t.status === 'Done').length;

  const set = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  set('statTotal',    total);
  set('statTodo',     todo);
  set('statProgress', progress);
  set('statDone',     done);
}

// ═══════════════════════════════════════════════════════════
//  DASHBOARD — BUILD ONE TASK CARD
// ═══════════════════════════════════════════════════════════
function buildTaskCard(task) {
  // Format due date and check overdue
  let dueDateHTML = '';
  if (task.dueDate) {
    const due     = new Date(task.dueDate);
    const today   = new Date();
    today.setHours(0, 0, 0, 0);
    const overdue = due < today && task.status !== 'Done';
    const label   = due.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    dueDateHTML   = `<span class="task-due ${overdue ? 'overdue' : ''}">
                       ${overdue ? '⚠️' : '📅'} ${label}${overdue ? ' — Overdue' : ''}
                     </span>`;
  }

  // Status badge class (handle "In Progress" → "In-Progress" for CSS)
  const statusClass = task.status.replace(/\s+/g, '-');

  return `
    <div class="task-card priority-${task.priority} status-${statusClass}" data-id="${task.id}">

      <div class="task-left">
        <div class="task-title">${escapeHTML(task.title)}</div>
        ${task.description
          ? `<div class="task-desc">${escapeHTML(task.description)}</div>`
          : ''}
        <div class="task-meta">
          <span class="badge badge-${task.priority}">${task.priority}</span>
          <span class="badge badge-${statusClass}">${task.status}</span>
          ${dueDateHTML}
        </div>
      </div>

      <div class="task-actions">
        <select class="status-select" data-id="${task.id}" onchange="handleStatusChange(this)">
          <option value="Todo"        ${task.status === 'Todo'        ? 'selected' : ''}>To Do</option>
          <option value="In Progress" ${task.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
          <option value="Done"        ${task.status === 'Done'        ? 'selected' : ''}>Done</option>
        </select>
        <div class="task-btn-row">
          <button class="btn btn-sm btn-outline" onclick="editTask('${task.id}')">✏️ Edit</button>
          <button class="btn btn-sm btn-danger"  onclick="confirmDelete('${task.id}')">🗑️ Delete</button>
        </div>
      </div>

    </div>`;
}

// ═══════════════════════════════════════════════════════════
//  DASHBOARD — RENDER TASK LIST
// ═══════════════════════════════════════════════════════════
// Global task cache used by the filter function
let allTasks = [];

function renderTaskList(tasks) {
  const container = document.getElementById('taskList');
  if (!container) return;

  if (tasks.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📋</div>
        <p>No tasks found. Create your first task!</p>
        <button class="btn" onclick="window.location.href='task.html'">+ New Task</button>
      </div>`;
    return;
  }

  container.innerHTML = tasks.map(buildTaskCard).join('');
}

// ═══════════════════════════════════════════════════════════
//  DASHBOARD — SEARCH & FILTER
// ═══════════════════════════════════════════════════════════
function applyFilters() {
  const search   = (document.getElementById('searchInput')?.value   || '').toLowerCase();
  const status   =  document.getElementById('filterStatus')?.value  || '';
  const priority =  document.getElementById('filterPriority')?.value || '';

  const filtered = allTasks.filter(task => {
    const matchSearch   = task.title.toLowerCase().includes(search) ||
                          (task.description || '').toLowerCase().includes(search);
    const matchStatus   = status   ? task.status   === status   : true;
    const matchPriority = priority ? task.priority === priority : true;
    return matchSearch && matchStatus && matchPriority;
  });

  renderTaskList(filtered);
}

// ═══════════════════════════════════════════════════════════
//  DASHBOARD — INLINE STATUS CHANGE
// ═══════════════════════════════════════════════════════════
async function handleStatusChange(selectEl) {
  const id     = selectEl.dataset.id;
  const status = selectEl.value;

  const task = allTasks.find(t => t.id === id);
  if (!task) return;

  const { ok, data } = await updateTask(id, { ...task, status });

  if (ok) {
    // Update local cache
    task.status = status;
    showToast(`Status updated to "${status}".`);
    applyFilters(); // Re-render to reflect style changes (strikethrough, opacity)
    renderStats(allTasks);
  } else {
    showToast(data.error || 'Failed to update status.', 'error');
    selectEl.value = task.status; // Revert dropdown
  }
}

// ═══════════════════════════════════════════════════════════
//  DASHBOARD — EDIT BUTTON
// ═══════════════════════════════════════════════════════════
function editTask(id) {
  redirectTo(`task.html?id=${id}`);
}

// ═══════════════════════════════════════════════════════════
//  DASHBOARD — DELETE WITH CONFIRMATION
// ═══════════════════════════════════════════════════════════
async function confirmDelete(id) {
  const task = allTasks.find(t => t.id === id);
  const name = task ? `"${task.title}"` : 'this task';

  if (!confirm(`Delete ${name}? This cannot be undone.`)) return;

  const { ok, data } = await deleteTask(id);

  if (ok) {
    allTasks = allTasks.filter(t => t.id !== id);
    showToast('Task deleted.');
    applyFilters();
    renderStats(allTasks);
  } else {
    showToast(data.error || 'Failed to delete task.', 'error');
  }
}

// ═══════════════════════════════════════════════════════════
//  TASK FORM — SAVE (CREATE or UPDATE)
// ═══════════════════════════════════════════════════════════
async function handleSaveTask() {
  const title    = document.getElementById('taskTitle')?.value.trim()   || '';
  const desc     = document.getElementById('taskDesc')?.value.trim()    || '';
  const dueDate  = document.getElementById('taskDueDate')?.value        || '';
  const priority = document.getElementById('taskPriority')?.value       || 'Medium';
  const status   = document.getElementById('taskStatus')?.value         || 'Todo';

  if (!title) {
    showMsg('formMsg', 'Task title is required.', 'error');
    document.getElementById('taskTitle').focus();
    return;
  }

  const payload = { title, description: desc, dueDate, priority, status };
  const taskId  = getEditId();
  const btn     = document.getElementById('saveBtn');

  btn.textContent = 'Saving…';
  btn.disabled    = true;

  try {
    let ok, data;

    if (taskId) {
      ({ ok, data } = await updateTask(taskId, payload));
    } else {
      ({ ok, data } = await createTask(payload));
    }

    if (!ok) {
      showMsg('formMsg', data.error || 'Failed to save task.', 'error');
      return;
    }

    showToast(taskId ? 'Task updated!' : 'Task created!');
    setTimeout(() => redirectTo('index.html'), 800);

  } catch {
    showMsg('formMsg', 'Network error. Is the server running?', 'error');
  } finally {
    btn.textContent = 'Save Task';
    btn.disabled    = false;
  }
}

// ═══════════════════════════════════════════════════════════
//  TASK FORM — GET EDIT ID FROM URL
// ═══════════════════════════════════════════════════════════
function getEditId() {
  return new URLSearchParams(window.location.search).get('id');
}

// ═══════════════════════════════════════════════════════════
//  TASK FORM — PRE-FILL FOR EDIT MODE
// ═══════════════════════════════════════════════════════════
async function loadTaskForEdit(id) {
  const tasks = await fetchTasks();
  const task  = tasks.find(t => t.id === id);

  if (!task) {
    showToast('Task not found.', 'error');
    setTimeout(() => redirectTo('index.html'), 1000);
    return;
  }

  // Update page headings
  const pageTitle    = document.getElementById('pageTitle');
  const pageSubtitle = document.getElementById('pageSubtitle');
  if (pageTitle)    pageTitle.textContent    = 'Edit Task';
  if (pageSubtitle) pageSubtitle.textContent = 'Update the details below.';

  // Update save button label
  const btn = document.getElementById('saveBtn');
  if (btn) btn.textContent = 'Update Task';

  // Pre-fill form fields
  document.getElementById('taskTitle').value    = task.title;
  document.getElementById('taskDesc').value     = task.description || '';
  document.getElementById('taskDueDate').value  = task.dueDate     || '';
  document.getElementById('taskPriority').value = task.priority;
  document.getElementById('taskStatus').value   = task.status;
}

// ═══════════════════════════════════════════════════════════
//  UTILITY — ESCAPE HTML (prevent XSS)
// ═══════════════════════════════════════════════════════════
function escapeHTML(str) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

// ═══════════════════════════════════════════════════════════
//  UTILITY — SET NAVBAR USERNAME
// ═══════════════════════════════════════════════════════════
function setNavUser() {
  const el = document.getElementById('navUser');
  if (el) el.textContent = '👤 ' + (getUsername() || 'Guest');
}

// ═══════════════════════════════════════════════════════════
//  PAGE INIT — runs on every page load
// ═══════════════════════════════════════════════════════════
async function init() {

  // ── auth.html ───────────────────────────────────────────
  if (PAGE === 'auth.html') {
    requireGuest(); // Redirect away if already logged in
    return;
  }

  // ── All other pages require login ────────────────────────
  requireAuth();
  setNavUser();

  // ── index.html (Dashboard) ───────────────────────────────
  if (PAGE === 'index.html' || PAGE === '') {
    allTasks = await fetchTasks();
    renderStats(allTasks);
    renderTaskList(allTasks);
    return;
  }

  // ── task.html (Create / Edit) ────────────────────────────
  if (PAGE === 'task.html') {
    const editId = getEditId();
    if (editId) {
      await loadTaskForEdit(editId);
    }
    return;
  }
}

// ── Enter key support on auth page ───────────────────────
document.addEventListener('keydown', function (e) {
  if (e.key !== 'Enter') return;
  if (PAGE !== 'auth.html') return;

  const loginVisible = document.getElementById('loginSection')?.style.display !== 'none';
  if (loginVisible) {
    handleLogin();
  } else {
    handleRegister();
  }
});

// ── Kick everything off ───────────────────────────────────
init();