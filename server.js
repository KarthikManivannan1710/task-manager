const express = require('express');
const fs = require('fs');
const crypto = require('crypto');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static('public'));

// ── DATA FILES ──
const USERS_FILE = './data/users.json';
const TASKS_FILE = './data/tasks.json';

// ── FILE HELPERS ──
function readJSON(file) {
  if (!fs.existsSync(file)) return [];
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function writeJSON(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

// ── SETUP DATA FOLDER ──
if (!fs.existsSync('./data')) fs.mkdirSync('./data');

if (!fs.existsSync(USERS_FILE)) {
  writeJSON(USERS_FILE, [
    { id: '1', username: 'admin', password: 'admin123' },
    { id: '2', username: 'user',  password: 'user123'  }
  ]);
}

if (!fs.existsSync(TASKS_FILE)) {
  writeJSON(TASKS_FILE, [
    {
      id: '1',
      userId: '2',
      title: 'Buy groceries',
      description: 'Milk, eggs, bread, butter',
      priority: 'Medium',
      status: 'Todo',
      dueDate: '2025-08-01',
      createdAt: new Date().toISOString()
    },
    {
      id: '2',
      userId: '2',
      title: 'Complete project report',
      description: 'Write the final internship project report',
      priority: 'High',
      status: 'In Progress',
      dueDate: '2025-07-30',
      createdAt: new Date().toISOString()
    },
    {
      id: '3',
      userId: '2',
      title: 'Morning walk',
      description: 'Walk for 30 minutes every morning',
      priority: 'Low',
      status: 'Done',
      dueDate: '2025-07-25',
      createdAt: new Date().toISOString()
    }
  ]);
}

// ── TOKEN STORE ──
const tokens = {};

// ── AUTH MIDDLEWARE ──
function auth(req, res, next) {
  const token = req.headers['authorization'];
  if (!token || !tokens[token]) {
    return res.status(401).json({ error: 'Unauthorized. Please login.' });
  }
  req.user = tokens[token];
  next();
}

// ── AUTH ROUTES ──

// Register
app.post('/api/register', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  const users = readJSON(USERS_FILE);

  if (users.find(u => u.username === username)) {
    return res.status(400).json({ error: 'Username already exists.' });
  }

  const newUser = {
    id: Date.now().toString(),
    username,
    password
  };

  users.push(newUser);
  writeJSON(USERS_FILE, users);

  res.json({ message: 'Registered successfully! Please login.' });
});

// Login
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;

  const users = readJSON(USERS_FILE);
  const user = users.find(u => u.username === username && u.password === password);

  if (!user) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }

  const token = crypto.randomBytes(16).toString('hex');
  tokens[token] = { id: user.id, username: user.username };

  res.json({ token, username: user.username });
});

// Logout
app.post('/api/logout', auth, (req, res) => {
  delete tokens[req.headers['authorization']];
  res.json({ message: 'Logged out successfully.' });
});

// ── TASK ROUTES ──

// Get all tasks for logged-in user
app.get('/api/tasks', auth, (req, res) => {
  const tasks = readJSON(TASKS_FILE)
    .filter(t => t.userId === req.user.id)
    .reverse();
  res.json(tasks);
});

// Create new task
app.post('/api/tasks', auth, (req, res) => {
  const { title, description, priority, status, dueDate } = req.body;

  if (!title) {
    return res.status(400).json({ error: 'Task title is required.' });
  }

  const tasks = readJSON(TASKS_FILE);

  const newTask = {
    id: Date.now().toString(),
    userId: req.user.id,
    title,
    description: description || '',
    priority: priority || 'Medium',
    status: status || 'Todo',
    dueDate: dueDate || '',
    createdAt: new Date().toISOString()
  };

  tasks.push(newTask);
  writeJSON(TASKS_FILE, tasks);

  res.json(newTask);
});

// Update task (edit details or change status)
app.put('/api/tasks/:id', auth, (req, res) => {
  const tasks = readJSON(TASKS_FILE);
  const index = tasks.findIndex(t => t.id === req.params.id && t.userId === req.user.id);

  if (index === -1) {
    return res.status(404).json({ error: 'Task not found.' });
  }

  tasks[index] = {
    ...tasks[index],
    ...req.body,
    id: req.params.id,
    userId: req.user.id
  };

  writeJSON(TASKS_FILE, tasks);
  res.json(tasks[index]);
});

// Delete task
app.delete('/api/tasks/:id', auth, (req, res) => {
  const tasks = readJSON(TASKS_FILE);
  const updated = tasks.filter(t => !(t.id === req.params.id && t.userId === req.user.id));

  if (updated.length === tasks.length) {
    return res.status(404).json({ error: 'Task not found.' });
  }

  writeJSON(TASKS_FILE, updated);
  res.json({ message: 'Task deleted successfully.' });
});

// ── START SERVER ──
app.listen(PORT, () => {
  console.log(`Task Manager running at http://localhost:${PORT}`);
});