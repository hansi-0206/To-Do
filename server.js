// server.js
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());               // Safe to keep even if same-origin
app.use(express.json());

// --- Persistence helpers ---
const FILE = path.join(__dirname, 'todos.json');

function readTodos() {
  if (!fs.existsSync(FILE)) return [];
  const data = fs.readFileSync(FILE, 'utf8');
  if (!data) return [];
  try {
    return JSON.parse(data);
  } catch {
    return [];
  }
}

function writeTodos(todos) {
  fs.writeFileSync(FILE, JSON.stringify(todos, null, 2));
}

let todos = readTodos();
let id = todos.length ? Math.max(...todos.map(t => t.id)) + 1 : 1;

// --- API routes ---
app.get('/api/todos', (req, res) => {
  todos = readTodos();
  res.json(todos);
});

app.post('/api/todos', (req, res) => {
  const { text, dueDate, priority } = req.body;
  if (!text || !text.trim()) {
    return res.status(400).json({ error: 'Task text required' });
  }
  const todo = {
    id: id++,
    text: text.trim(),
    completed: false,
    dueDate: dueDate || "",
    priority: priority || "medium"
  };
  todos.push(todo);
  writeTodos(todos);
  res.status(201).json(todo);
});

app.patch('/api/todos/:id', (req, res) => {
  todos = readTodos();
  const todo = todos.find(t => t.id == req.params.id);
  if (!todo) return res.status(404).json({ error: 'Not found' });
  todo.completed = !todo.completed;
  writeTodos(todos);
  res.json(todo);
});

app.put('/api/todos/:id', (req, res) => {
  const { text, dueDate, priority } = req.body;
  todos = readTodos();
  const todo = todos.find(t => t.id == req.params.id);
  if (!todo) return res.status(404).json({ error: 'Not found' });

  if (text !== undefined) {
    if (!text.trim()) return res.status(400).json({ error: 'Task text required' });
    todo.text = text.trim();
  }
  if (dueDate !== undefined) todo.dueDate = dueDate;
  if (priority !== undefined) todo.priority = priority;

  writeTodos(todos);
  res.json(todo);
});

app.delete('/api/todos/:id', (req, res) => {
  todos = readTodos();
  todos = todos.filter(t => t.id != req.params.id);
  writeTodos(todos);
  res.status(204).end();
});

app.delete('/api/todos', (req, res) => {
  todos = readTodos();
  todos = todos.filter(t => !t.completed);
  writeTodos(todos);
  res.status(204).end();
});

// --- Serve static frontend from /public ---
app.use(express.static(path.join(__dirname, 'public')));

// (Optional) Explicit root route; express.static would handle this too
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
