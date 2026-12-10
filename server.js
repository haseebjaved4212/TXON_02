const express = require('express');
const path = require('path');
const {
  ensureStorageFile,
  getAllStudents,
  validateStudentName,
  createStudent
} = require('./storage');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '16kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Ensure API responses are never cached by the browser.
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// Handle malformed JSON request bodies cleanly.
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }
  return next(err);
});

app.get('/api/students', async (req, res, next) => {
  try {
    const students = await getAllStudents();
    return res.json(students);
  } catch (err) {
    return next(err);
  }
});

app.post('/api/students', async (req, res, next) => {
  try {
    const rawName = req.body ? req.body.name : undefined;
    const validation = validateStudentName(rawName);

    if (!validation.valid) {
      return res.status(400).json({ error: validation.message });
    }

    const createdStudent = await createStudent(validation.name);
    return res.status(201).json(createdStudent);
  } catch (err) {
    return next(err);
  }
});

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({
    error: 'Unable to process your request right now. Please try again.'
  });
});

async function startServer() {
  await ensureStorageFile();
  return app.listen(PORT, () => {
    console.log(`Student Directory server running at http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Failed to initialize Student Directory server:', err);
    process.exit(1);
  });
}

module.exports = { app, startServer };
