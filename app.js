const express = require('express');

// Each app instance owns its in-memory data. Restarting resets the list.
function createApp() {
  const app = express();
  app.use(express.json());

  let todos = [
    { id: 1, task: 'Learn Node.js', completed: false },
    { id: 2, task: 'Build CRUD API', completed: false },
  ];
  let nextId = 3;

  const isTask = (value) => typeof value === 'string' && value.trim().length > 0;
  const isBody = (body) => body !== null && typeof body === 'object' && !Array.isArray(body);

  function findTodo(req) {
    const rawId = req.params.id;
    if (!/^[1-9]\d*$/.test(rawId)) return undefined;
    const id = Number(rawId);
    if (!Number.isSafeInteger(id)) return undefined;
    return todos.find((todo) => todo.id === id);
  }

  function notFound(res) {
    return res.status(404).json({ error: 'Todo not found' });
  }

  function validateBody(body, full = false) {
    if (!isBody(body)) return 'A JSON object is required';
    const keys = Object.keys(body);
    if (keys.some((key) => !['task', 'completed'].includes(key))) {
      return 'Only task and completed may be provided';
    }
    if (keys.length === 0) return 'Provide task or completed';
    if (full && (!isTask(body.task) || typeof body.completed !== 'boolean')) {
      return 'A non-empty task and boolean completed are required';
    }
    if ('task' in body && !isTask(body.task)) return 'task must be a non-empty string';
    if ('completed' in body && typeof body.completed !== 'boolean') {
      return 'completed must be a boolean';
    }
    return null;
  }

  // Read all and the two filtered lists. Register fixed paths before /:id.
  app.get('/todos', (req, res) => res.json(todos));
  app.get('/todos/active', (req, res) => {
    res.json(todos.filter((todo) => !todo.completed));
  });
  app.get('/todos/completed', (req, res) => {
    res.json(todos.filter((todo) => todo.completed));
  });
  app.get('/todos/:id', (req, res) => {
    const todo = findTodo(req);
    if (!todo) return notFound(res);
    return res.json(todo);
  });

  // Create. The server assigns IDs and defaults completed to false.
  app.post('/todos', (req, res) => {
    const error = validateBody(req.body);
    if (error) return res.status(400).json({ error });
    if (!isTask(req.body.task)) {
      return res.status(400).json({ error: 'A non-empty task is required' });
    }
    const todo = {
      id: nextId++,
      task: req.body.task.trim(),
      completed: req.body.completed ?? false,
    };
    todos.push(todo);
    return res.status(201).json(todo);
  });

  // Replace the full editable representation.
  app.put('/todos/:id', (req, res) => {
    const todo = findTodo(req);
    if (!todo) return notFound(res);
    const error = validateBody(req.body, true);
    if (error) return res.status(400).json({ error });
    todo.task = req.body.task.trim();
    todo.completed = req.body.completed;
    return res.json(todo);
  });

  // Update only the fields supplied.
  app.patch('/todos/:id', (req, res) => {
    const todo = findTodo(req);
    if (!todo) return notFound(res);
    const error = validateBody(req.body);
    if (error) return res.status(400).json({ error });
    if ('task' in req.body) todo.task = req.body.task.trim();
    if ('completed' in req.body) todo.completed = req.body.completed;
    return res.json(todo);
  });

  app.delete('/todos/:id', (req, res) => {
    const todo = findTodo(req);
    if (!todo) return notFound(res);
    todos = todos.filter((item) => item.id !== todo.id);
    return res.status(204).send();
  });

  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON' });
    }
    if (err.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Request body too large' });
    }
    return res.status(500).json({ error: 'Server error' });
  });
  return app;
}

if (require.main === module) {
  const port = process.env.PORT || 3002;
  createApp().listen(port, () => console.log(`Server on port ${port}`));
}

module.exports = { createApp };
