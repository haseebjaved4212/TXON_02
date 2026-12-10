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
 * Creates a reusable state panel DOM element.
 * @param {object} config
 * @returns {HTMLDivElement}
 */
function createStatePanel({ id, className = 'state-panel', role, ariaLive, title, descriptionId, description, buttonId, buttonClass, buttonText }) {
  const panel = document.createElement('div');
  panel.id = id;
  panel.className = className;
  if (role) {
    panel.setAttribute('role', role);
  }
  if (ariaLive) {
    panel.setAttribute('aria-live', ariaLive);
  }

  const titleEl = document.createElement('p');
  titleEl.className = 'state-title';
  titleEl.textContent = title;
  panel.appendChild(titleEl);

  const descEl = document.createElement('p');
  if (descriptionId) {
    descEl.id = descriptionId;
  }
  descEl.className = 'state-description';
  descEl.textContent = description;
  panel.appendChild(descEl);

  if (buttonId && buttonText) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = buttonId;
    btn.className = buttonClass;
    btn.textContent = buttonText;
    panel.appendChild(btn);
  }

  return panel;
}

const loadingPanel = createStatePanel({
  id: 'loading-state',
  role: 'status',
  ariaLive: 'polite',
  title: 'Loading student directory…',
  description: 'Retrieving current enrollment records.'
});

const errorPanel = createStatePanel({
  id: 'error-state',
  className: 'state-panel state-panel-error',
  role: 'alert',
  title: 'Unable to load students',
  descriptionId: 'error-state-message',
  description: 'A connection error occurred while fetching records.',
  buttonId: 'retry-load-btn',
  buttonClass: 'btn btn-secondary',
  buttonText: 'Try Again'
});

const emptyPanel = createStatePanel({
  id: 'empty-state',
  title: 'No students registered yet',
  description: 'The directory is currently empty. Add your first student to begin building the roster.',
  buttonId: 'empty-add-btn',
  buttonClass: 'btn btn-primary',
  buttonText: 'Add First Student'
});

const noResultsPanel = createStatePanel({
  id: 'no-results-state',
  title: 'No matching students found',
  descriptionId: 'no-results-message',
  description: 'No student names matched your search query.',
  buttonId: 'reset-search-btn',
  buttonClass: 'btn btn-secondary',
  buttonText: 'Clear Search'
});

const studentListEl = document.createElement('ul');
studentListEl.id = 'student-list';
studentListEl.className = 'student-grid';
studentListEl.setAttribute('aria-label', 'List of students');

/**
 * Resolves the single mutually exclusive directory state.
 * @param {object} state
 * @returns {'loading' | 'error' | 'empty' | 'no-results' | 'students'}
 */
export function resolveDirectoryViewState(state) {
  if (state.isLoading) {
    return 'loading';
  }

  if (state.loadError) {
    return 'error';
  }

  if (!Array.isArray(state.students) || state.students.length === 0) {
    return 'empty';
  }

  if (state.filteredStudents.length === 0) {
    return 'no-results';
  }

  return 'students';
}

/**
 * Updates the total student count indicator and roster summary line.
 * @param {object} elements
 * @param {'loading' | 'error' | 'empty' | 'no-results' | 'students'} viewState
 * @param {number} totalCount
 * @param {number} visibleCount
 * @param {string} searchQuery
 */
export function renderDirectoryCounts(elements, viewState, totalCount, visibleCount, searchQuery) {
  elements.totalCount.textContent = viewState === 'error' ? '0' : String(totalCount);

  if (viewState === 'loading' || viewState === 'error' || totalCount === 0) {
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
 * Renders the single active directory state into #roster-content.
 * Ensures loading, error, empty, no-results, and student list states are mutually exclusive.
 * @param {object} elements
 * @param {object} state
 */
export function renderDirectory(elements, state) {
  const viewState = resolveDirectoryViewState(state);

  renderDirectoryCounts(
    elements,
    viewState,
    state.students.length,
    state.filteredStudents.length,
    state.searchQuery
  );

  switch (viewState) {
    case 'loading':
      elements.rosterContent.replaceChildren(loadingPanel);
      break;

    case 'error': {
      const errorMessageEl = errorPanel.querySelector('#error-state-message');
      errorMessageEl.textContent = state.loadError;
      elements.rosterContent.replaceChildren(errorPanel);
      break;
    }

    case 'empty':
      elements.rosterContent.replaceChildren(emptyPanel);
      break;

    case 'no-results': {
      const noResultsMessageEl = noResultsPanel.querySelector('#no-results-message');
      noResultsMessageEl.textContent = `No students match "${state.searchQuery.trim()}".`;
      elements.rosterContent.replaceChildren(noResultsPanel);
      break;
    }

    case 'students': {
      const fragment = document.createDocumentFragment();
      for (const student of state.filteredStudents) {
        const isNew = Boolean(state.highlightedId && student.id === state.highlightedId);
        fragment.appendChild(createStudentCard(student, isNew));
      }
      studentListEl.replaceChildren(fragment);
      elements.rosterContent.replaceChildren(studentListEl);
      break;
    }
  }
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
