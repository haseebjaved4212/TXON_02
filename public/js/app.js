import { fetchStudents, createStudent } from './api.js';
import { renderDirectory, renderFormFeedback } from './render.js';

const elements = {
  totalCount: document.getElementById('total-count'),
  rosterMeta: document.getElementById('roster-meta'),
  rosterContent: document.getElementById('roster-content'),
  addForm: document.getElementById('add-student-form'),
  nameInput: document.getElementById('student-name-input'),
  addButton: document.getElementById('add-student-btn'),
  formFeedback: document.getElementById('form-feedback'),
  searchInput: document.getElementById('search-input'),
  clearSearchBtn: document.getElementById('clear-search-btn')
};

const state = {
  students: [],
  searchQuery: '',
  isLoading: false,
  isSubmitting: false,
  loadError: '',
  highlightedId: null
};

let highlightTimerId = null;

function getFilteredStudents() {
  const query = state.searchQuery.trim().replace(/\s+/g, ' ').toLowerCase();
  if (!query) {
    return state.students;
  }

  return state.students.filter((student) =>
    student.name.toLowerCase().includes(query)
  );
}

function updateView() {
  elements.clearSearchBtn.hidden = state.searchQuery.length === 0;

  renderDirectory(elements, {
    ...state,
    filteredStudents: getFilteredStudents()
  });
}

function setSubmittingState(submitting) {
  state.isSubmitting = submitting;
  elements.addButton.disabled = submitting;
  elements.nameInput.readOnly = submitting;
  elements.addButton.textContent = submitting ? 'Adding…' : 'Add Student';
}

function highlightNewStudent(studentId) {
  if (highlightTimerId) {
    clearTimeout(highlightTimerId);
  }
  state.highlightedId = studentId;
  highlightTimerId = setTimeout(() => {
    state.highlightedId = null;
    updateView();
  }, 2400);
}

async function loadDirectory() {
  if (state.isLoading) {
    return;
  }

  state.isLoading = true;
  state.loadError = '';
  updateView();

  try {
    const students = await fetchStudents();
    state.students = students;
    state.loadError = '';
  } catch (err) {
    state.students = [];
    state.loadError = err.message || 'Unable to load student records.';
  } finally {
    state.isLoading = false;
    updateView();
  }
}

async function handleAddStudent(event) {
  event.preventDefault();

  if (state.isSubmitting) {
    return;
  }

  const normalizedName = elements.nameInput.value.trim().replace(/\s+/g, ' ');
  if (!normalizedName) {
    renderFormFeedback(
      elements.formFeedback,
      elements.nameInput,
      'error',
      'Please enter a student name before submitting.'
    );
    elements.nameInput.focus();
    return;
  }

  setSubmittingState(true);
  renderFormFeedback(elements.formFeedback, elements.nameInput, 'clear');

  try {
    const newStudent = await createStudent(normalizedName);
    state.students = [...state.students, newStudent];
    state.loadError = '';

    // Clear search if the newly added student would otherwise be hidden from view.
    const activeQuery = state.searchQuery.trim().replace(/\s+/g, ' ').toLowerCase();
    if (activeQuery && !newStudent.name.toLowerCase().includes(activeQuery)) {
      state.searchQuery = '';
      elements.searchInput.value = '';
    }

    elements.nameInput.value = '';
    highlightNewStudent(newStudent.id);
    updateView();

    renderFormFeedback(
      elements.formFeedback,
      elements.nameInput,
      'success',
      `Added "${newStudent.name}" to the directory.`
    );
    elements.nameInput.focus();
  } catch (err) {
    renderFormFeedback(
      elements.formFeedback,
      elements.nameInput,
      'error',
      err.message || 'Unable to add student. Please try again.'
    );
  } finally {
    setSubmittingState(false);
  }
}

function handleSearchInput(event) {
  state.searchQuery = event.target.value;
  updateView();
}

function clearSearch() {
  state.searchQuery = '';
  elements.searchInput.value = '';
  updateView();
  elements.searchInput.focus();
}

function handleRosterActionClick(event) {
  const actionBtn = event.target.closest('button');
  if (!actionBtn) {
    return;
  }

  if (actionBtn.id === 'retry-load-btn') {
    loadDirectory();
  } else if (actionBtn.id === 'empty-add-btn') {
    elements.nameInput.focus();
  } else if (actionBtn.id === 'reset-search-btn') {
    clearSearch();
  }
}

function wireEvents() {
  elements.addForm.addEventListener('submit', handleAddStudent);

  elements.nameInput.addEventListener('input', () => {
    if (elements.nameInput.classList.contains('input-invalid')) {
      renderFormFeedback(elements.formFeedback, elements.nameInput, 'clear');
    }
  });

  elements.searchInput.addEventListener('input', handleSearchInput);
  elements.clearSearchBtn.addEventListener('click', clearSearch);
  elements.rosterContent.addEventListener('click', handleRosterActionClick);
}

wireEvents();
loadDirectory();
