/**
 * Extracts up to two uppercase initials from a student's name.
 * @param {string} name
 * @returns {string}
 */
export function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) {
    return '?';
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Formats an optional registration date if present and valid.
 * @param {object} student
 * @returns {string | null}
 */
export function getRegistrationText(student) {
  const rawDate = student.registeredAt || student.createdAt || student.registrationDate;
  if (!rawDate) {
    return null;
  }

  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  const formatted = new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  }).format(parsed);

  return `Registered ${formatted}`;
}

/**
 * Creates a DOM list item card for a single student record.
 * @param {{id: string, name: string, registeredAt?: string}} student
 * @param {boolean} isNew
 * @returns {HTMLLIElement}
 */
export function createStudentCard(student, isNew = false) {
  const item = document.createElement('li');
  item.className = isNew ? 'student-card student-card--new' : 'student-card';
  if (student.id) {
    item.dataset.studentId = student.id;
  }

  const avatar = document.createElement('div');
  avatar.className = 'student-avatar';
  avatar.setAttribute('aria-hidden', 'true');
  avatar.textContent = getInitials(student.name);

  const info = document.createElement('div');
  info.className = 'student-info';

  const nameEl = document.createElement('h3');
  nameEl.className = 'student-name';
  nameEl.textContent = student.name;
  info.appendChild(nameEl);

  const registrationText = getRegistrationText(student);
  if (registrationText) {
    const regEl = document.createElement('p');
    regEl.className = 'student-registration';
    regEl.textContent = registrationText;
    info.appendChild(regEl);
  }

  item.append(avatar, info);
  return item;
}

/**
 * Updates the total student count indicator and roster summary line.
 * @param {object} elements
 * @param {number} totalCount
 * @param {number} visibleCount
 * @param {string} searchQuery
 */
export function renderDirectoryCounts(elements, totalCount, visibleCount, searchQuery) {
  elements.totalCount.textContent = String(totalCount);

  if (totalCount === 0) {
    elements.rosterMeta.textContent = '';
    return;
  }

  const trimmedQuery = searchQuery.trim();
  if (trimmedQuery) {
    elements.rosterMeta.textContent = `Showing ${visibleCount} of ${totalCount} ${
      totalCount === 1 ? 'student' : 'students'
    }`;
  } else {
    elements.rosterMeta.textContent = `${totalCount} ${
      totalCount === 1 ? 'student' : 'students'
    } enrolled`;
  }
}

/**
 * Renders the student directory state (loading, error, empty, no-results, or list).
 * @param {object} elements
 * @param {object} state
 */
export function renderDirectory(elements, state) {
  const {
    students,
    filteredStudents,
    searchQuery,
    isLoading,
    loadError,
    highlightedId
  } = state;

  renderDirectoryCounts(
    elements,
    students.length,
    filteredStudents.length,
    searchQuery
  );

  elements.loadingState.hidden = !isLoading;
  elements.errorState.hidden = true;
  elements.emptyState.hidden = true;
  elements.noResultsState.hidden = true;
  elements.studentList.replaceChildren();

  if (isLoading) {
    return;
  }

  if (loadError) {
    elements.errorStateMessage.textContent = loadError;
    elements.errorState.hidden = false;
    return;
  }

  if (students.length === 0) {
    elements.emptyState.hidden = false;
    return;
  }

  if (filteredStudents.length === 0) {
    elements.noResultsMessage.textContent = `No students match "${searchQuery.trim()}".`;
    elements.noResultsState.hidden = false;
    return;
  }

  const fragment = document.createDocumentFragment();
  for (const student of filteredStudents) {
    const isNew = Boolean(highlightedId && student.id === highlightedId);
    fragment.appendChild(createStudentCard(student, isNew));
  }
  elements.studentList.appendChild(fragment);
}

/**
 * Displays or clears inline form feedback.
 * @param {HTMLElement} feedbackEl
 * @param {HTMLElement} inputEl
 * @param {'success' | 'error' | 'clear'} type
 * @param {string} message
 */
export function renderFormFeedback(feedbackEl, inputEl, type, message = '') {
  feedbackEl.className = 'feedback';
  inputEl.classList.remove('input-invalid');
  inputEl.removeAttribute('aria-invalid');

  if (type === 'clear' || !message) {
    feedbackEl.textContent = '';
    return;
  }

  feedbackEl.textContent = message;
  if (type === 'success') {
    feedbackEl.classList.add('feedback-success');
  } else if (type === 'error') {
    feedbackEl.classList.add('feedback-error');
    inputEl.classList.add('input-invalid');
    inputEl.setAttribute('aria-invalid', 'true');
  }
}
