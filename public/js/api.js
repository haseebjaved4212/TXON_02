const STUDENTS_API_URL = '/api/students';

/**
 * Parses a JSON response safely and throws a descriptive Error on HTTP failures.
 * @param {Response} response
 * @param {string} fallbackMessage
 * @returns {Promise<any>}
 */
async function parseApiResponse(response, fallbackMessage) {
  let payload = null;
  let parseFailed = false;

  try {
    payload = await response.json();
  } catch {
    parseFailed = true;
  }

  if (!response.ok) {
    const message =
      payload && typeof payload.error === 'string' && payload.error.trim()
        ? payload.error
        : fallbackMessage;
    throw new Error(message);
  }

  if (parseFailed) {
    throw new Error('Server returned an invalid JSON response.');
  }

  return payload;
}

/**
 * Fetches all student records from the backend API.
 * @returns {Promise<Array<{id: string, name: string, registeredAt?: string}>>}
 */
export async function fetchStudents() {
  const response = await fetch(STUDENTS_API_URL, {
    method: 'GET',
    cache: 'no-store',
    headers: { Accept: 'application/json' }
  });

  const data = await parseApiResponse(
    response,
    'Could not retrieve the student directory.'
  );

  if (!Array.isArray(data)) {
    throw new Error('Received an unexpected response format from the server.');
  }

  return data;
}

/**
 * Creates a new student record via the backend API.
 * @param {string} name
 * @returns {Promise<{id: string, name: string, registeredAt?: string}>}
 */
export async function createStudent(name) {
  const response = await fetch(STUDENTS_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json'
    },
    body: JSON.stringify({ name })
  });

  return parseApiResponse(response, 'Could not add the student. Please try again.');
}
