import { fetchStudents, createStudent } from './api.js';
import { renderDirectory, renderFormFeedback } from './render.js';

const elements = {
  totalCount: document.getElementById('total-count'),
  rosterMeta: document.getElementById('roster-meta'),
  addForm: document.getElementById('add-student-form'),
  nameInput: document.getElementById('student-name-input'),
  addButton: document.getElementById('add-student-btn'),
  formFeedback: document.getElementById('form-feedback'),
  searchInput: document.getElementById('search-input'),
  clearSearchBtn: document.getElementById('clear-search-btn'),
  loadingState: document.getElementById('loading-state'),
  errorState: document.getElementById('error-state'),
  errorStateMessage: document.getElementById('error-state-message'),
  retryLoadBtn: document.getElementById('retry-load-btn'),
  emptyState: document.getElementById('empty-state'),
  emptyAddBtn: document.getElementById('empty-add-btn'),
  noResultsState: document.getElementById('no-results-state'),
  noResultsMessage: document.getElementById('no-results-message'),
  resetSearchBtn: document.getElementById('reset-search-btn'),
  studentList: document.getElementById('student-list')
};

const state = {
  students: [],
  searchQuery: '',
  isLoading: true,
  isSubmitting: false,
  loadError: '',
  highlightedId: null
};

let highlightTimerId = null;

function getFilteredStudents() {
  const query = state.searchQuery.trim().toLowerCase();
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
  state.isLoading = true;
  state.loadError = '';
  updateView();

  try {
    state.students = await fetchStudents();
  } catch (err) {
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
    if (
      state.searchQuery.trim() &&
      !newStudent.name.toLowerCase().includes(state.searchQuery.trim().toLowerCase())
    ) {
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

function wireEvents() {
  elements.addForm.addEventListener('submit', handleAddStudent);

  elements.nameInput.addEventListener('input', () => {
    if (elements.nameInput.classList.contains('input-invalid')) {
      renderFormFeedback(elements.formFeedback, elements.nameInput, 'clear');
    }
  });

  elements.searchInput.addEventListener('input', handleSearchInput);
  elements.clearSearchBtn.addEventListener('click', clearSearch);
  elements.resetSearchBtn.addEventListener('click', clearSearch);
  elements.retryLoadBtn.addEventListener('click', loadDirectory);

  elements.emptyAddBtn.addEventListener('click', () => {
    elements.nameInput.focus();
  });
}

wireEvents();
loadDirectory();
