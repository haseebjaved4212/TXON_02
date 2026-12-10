const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, 'data');
const STUDENTS_FILE = process.env.STUDENTS_FILE
  ? path.resolve(process.env.STUDENTS_FILE)
  : path.join(DATA_DIR, 'students.json');
const TARGET_DIR = path.dirname(STUDENTS_FILE);
const MAX_NAME_LENGTH = 100;

// Serialize file writes to prevent race conditions under concurrent requests.
let writeQueue = Promise.resolve();

/**
 * Ensures the data directory and students JSON file exist and are valid.
 * @returns {Promise<void>}
 */
async function ensureStorageFile() {
  await fs.mkdir(TARGET_DIR, { recursive: true });

  try {
    await fs.access(STUDENTS_FILE);
  } catch (err) {
    if (err.code === 'ENOENT') {
      await fs.writeFile(STUDENTS_FILE, '[]\n', 'utf8');
      return;
    }
    throw err;
  }

  const raw = await fs.readFile(STUDENTS_FILE, 'utf8');
  if (raw.trim() === '') {
    await fs.writeFile(STUDENTS_FILE, '[]\n', 'utf8');
    return;
  }

  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error('Student storage file must contain a JSON array.');
  }
}

/**
 * Reads all stored student records from disk.
 * @returns {Promise<Array<{id: string, name: string, registeredAt?: string}>>}
 */
async function getAllStudents() {
  await ensureStorageFile();
  const raw = await fs.readFile(STUDENTS_FILE, 'utf8');
  const students = JSON.parse(raw);
  if (!Array.isArray(students)) {
    return [];
  }
  return students.filter(
    (student) =>
      student &&
      typeof student === 'object' &&
      typeof student.name === 'string' &&
      student.name.trim().length > 0
  );
}

/**
 * Validates and normalizes a submitted student name.
 * @param {unknown} rawName
 * @returns {{ valid: true, name: string } | { valid: false, message: string }}
 */
function validateStudentName(rawName) {
  if (typeof rawName !== 'string') {
    return { valid: false, message: 'Student name must be a text value.' };
  }

  const normalized = rawName.trim().replace(/\s+/g, ' ');

  if (normalized.length === 0) {
    return { valid: false, message: 'Please enter a student name.' };
  }

  if (normalized.length > MAX_NAME_LENGTH) {
    return {
      valid: false,
      message: `Student name must be ${MAX_NAME_LENGTH} characters or fewer.`
    };
  }

  return { valid: true, name: normalized };
}

/**
 * Persists the students array atomically via a temporary file.
 * @param {Array<object>} students
 * @returns {Promise<void>}
 */
async function writeStudentsAtomically(students) {
  const tempFile = `${STUDENTS_FILE}.tmp`;
  const payload = `${JSON.stringify(students, null, 2)}\n`;
  await fs.writeFile(tempFile, payload, 'utf8');
  await fs.rename(tempFile, STUDENTS_FILE);
}

/**
 * Creates and persists a new student record.
 * @param {string} normalizedName
 * @returns {Promise<{id: string, name: string, registeredAt: string}>}
 */
function createStudent(normalizedName) {
  const task = writeQueue.then(async () => {
    const students = await getAllStudents();
    const newStudent = {
      id: crypto.randomUUID(),
      name: normalizedName,
      registeredAt: new Date().toISOString()
    };

    students.push(newStudent);
    await writeStudentsAtomically(students);
    return newStudent;
  });

  // Keep queue alive even if one write rejects.
  writeQueue = task.catch(() => {});
  return task;
}

module.exports = {
  STUDENTS_FILE,
  ensureStorageFile,
  getAllStudents,
  validateStudentName,
  createStudent
};
