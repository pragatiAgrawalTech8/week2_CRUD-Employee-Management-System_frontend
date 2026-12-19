// ===== CONFIG =====
const API_URL = 'http://localhost:5000/api/employees';

// const API_URL = "https://week2-crud-employee-management-system.onrender.com/api/employees";

// ===== STATE: current search text and sorting =====
const state = {
  search: '',
  sortBy: 'createdAt',
  order: 'desc'
};

// ===== DOM ELEMENTS =====
const searchInput = document.getElementById('search-input');
const resultCount = document.getElementById('result-count');
const loadingBox = document.getElementById('loading');
const errorBox = document.getElementById('error-box');
const errorText = document.getElementById('error-text');
const emptyBox = document.getElementById('empty-box');
const tableWrapper = document.getElementById('table-wrapper');
const tableBody = document.getElementById('employee-body');
const retryBtn = document.getElementById('retry-btn');
const sortHeaders = document.querySelectorAll('th[data-sort]');

// ===== HELPER FUNCTIONS =====

// Escapes HTML so that employee data can never run as code (prevents XSS)
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// 75000 -> ₹75,000 (Indian number format)
function formatSalary(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount);
}

// "2024-01-15T00:00:00.000Z" -> "15 Jan 2024"
function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC'   // dates are stored in UTC, so this avoids a one-day shift
  });
}

// Shows exactly one of: loading, error, empty, table
function showView(view) {
  loadingBox.hidden = view !== 'loading';
  errorBox.hidden = view !== 'error';
  emptyBox.hidden = view !== 'empty';
  tableWrapper.hidden = view !== 'table';
}

// ===== RENDER TABLE ROWS =====
function renderEmployees(employees) {
  tableBody.innerHTML = employees
    .map(
      (emp) => `
      <tr>
        <td>${escapeHtml(emp.name)}</td>
        <td>${escapeHtml(emp.department)}</td>
        <td>${escapeHtml(emp.role)}</td>
        <td>${formatSalary(emp.salary)}</td>
        <td>${formatDate(emp.joinDate)}</td>
        <td>
          <div class="actions">
            <!-- These buttons will work in the next steps -->
            <button class="btn btn-sm btn-edit" data-id="${emp._id}">Edit</button>
            <button class="btn btn-sm btn-delete" data-id="${emp._id}">Delete</button>
          </div>
        </td>
      </tr>`
    )
    .join('');
}

// ===== UPDATE SORT ARROWS IN THE HEADER =====
function updateSortIndicators() {
  sortHeaders.forEach((th) => {
    if (th.dataset.sort === state.sortBy) {
      th.setAttribute('aria-sort', state.order === 'asc' ? 'ascending' : 'descending');
    } else {
      th.setAttribute('aria-sort', 'none');
    }
  });
}

// ===== FETCH EMPLOYEES FROM THE API =====
let latestRequestId = 0;   // used to ignore outdated responses

async function loadEmployees() {
  const requestId = ++latestRequestId;
  showView('loading');
  resultCount.textContent = '';

  // Build the URL: /api/employees?search=...&sortBy=...&order=...
  const params = new URLSearchParams({
    sortBy: state.sortBy,
    order: state.order
  });
  if (state.search) params.set('search', state.search);

  try {
    const response = await fetch(`${API_URL}?${params.toString()}`);

    if (!response.ok) {
      throw new Error('SERVER_ERROR');
    }

    const employees = await response.json();

    // A newer request was made while waiting, so ignore this old response
    if (requestId !== latestRequestId) return;

    if (employees.length === 0) {
      showView('empty');
      resultCount.textContent = '0 employees found';
    } else {
      renderEmployees(employees);
      showView('table');
      resultCount.textContent = `${employees.length} employee${employees.length > 1 ? 's' : ''} found`;
    }
  } catch (error) {
    if (requestId !== latestRequestId) return;

    // fetch() itself failed = server is off or the network is down
    errorText.textContent =
      error.message === 'SERVER_ERROR'
        ? 'Something went wrong on the server. Please try again.'
        : 'Could not connect to the server. Make sure the backend is running.';
    showView('error');
  }
}

// ===== EVENT: SEARCH (with debounce) =====
// Debounce waits until the user stops typing, so we do not call the API on every key press
let searchTimer;
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.search = searchInput.value.trim();
    loadEmployees();
  }, 300);
});

// ===== EVENT: SORT (click on a column header) =====
sortHeaders.forEach((th) => {
  th.addEventListener('click', () => {
    const field = th.dataset.sort;

    if (state.sortBy === field) {
      // Same column clicked again: reverse the order
      state.order = state.order === 'asc' ? 'desc' : 'asc';
    } else {
      // New column: start with ascending
      state.sortBy = field;
      state.order = 'asc';
    }

    updateSortIndicators();
    loadEmployees();
  });
});

// ===== EVENT: RETRY after an error =====
retryBtn.addEventListener('click', loadEmployees);

// ===== INITIAL LOAD =====
updateSortIndicators();
loadEmployees();

// ================================================================
// ADD EMPLOYEE: modal, validation and POST request
// ================================================================

// ===== DOM ELEMENTS (modal and form) =====
const addBtn = document.getElementById('add-btn');
const modal = document.getElementById('employee-modal');
const modalTitle = document.getElementById('modal-title');
const modalClose = document.getElementById('modal-close');
const cancelBtn = document.getElementById('cancel-btn');
const employeeForm = document.getElementById('employee-form');
const saveBtn = document.getElementById('save-btn');
const formError = document.getElementById('form-error');
const toast = document.getElementById('toast');

// All form inputs in one object, e.g. inputs.name, inputs.salary
const inputs = {
  name: document.getElementById('name'),
  department: document.getElementById('department'),
  role: document.getElementById('role'),
  salary: document.getElementById('salary'),
  joinDate: document.getElementById('joinDate')
};

// ===== VALIDATION RULES =====
// Each function gets the trimmed value and returns an error message ('' means valid)
const validators = {
  name(value) {
    if (value === '') return 'Name is required.';
    if (value.length < 3) return 'Name must be at least 3 characters.';
    if (value.length > 100) return 'Name cannot exceed 100 characters.';
    if (!/^[A-Za-z][A-Za-z .'-]*$/.test(value)) {
      return 'Name can only contain letters, spaces, . , \' and -';
    }
    return '';
  },

  department(value) {
    if (value === '') return 'Please select a department.';
    return '';
  },

  role(value) {
    if (value === '') return 'Role is required.';
    if (value.length < 2) return 'Role must be at least 2 characters.';
    if (value.length > 50) return 'Role cannot exceed 50 characters.';
    return '';
  },

  salary(value) {
    if (value === '') return 'Salary is required.';
    const amount = Number(value);
    if (Number.isNaN(amount)) return 'Salary must be a number.';
    if (amount <= 0) return 'Salary must be greater than 0.';
    return '';
  },

  joinDate(value) {
    if (value === '') return 'Join date is required.';
    if (value > getTodayString()) return 'Join date cannot be in the future.';
    return '';
  }
};

// Today's date as YYYY-MM-DD in the user's local time
function getTodayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

// ===== SHOW / CLEAR FIELD STATES =====
function setFieldState(fieldName, message) {
  const group = inputs[fieldName].parentElement;
  group.querySelector('.error-msg').textContent = message;
  group.classList.toggle('error', message !== '');
  group.classList.toggle('success', message === '');
}

function clearFieldStates() {
  Object.keys(inputs).forEach((fieldName) => {
    const group = inputs[fieldName].parentElement;
    group.classList.remove('error', 'success');
    group.querySelector('.error-msg').textContent = '';
  });
  formError.hidden = true;
}

// Validates one field, updates its UI, and returns true if valid
function validateField(fieldName) {
  const message = validators[fieldName](inputs[fieldName].value.trim());
  setFieldState(fieldName, message);
  return message === '';
}

// ===== OPEN / CLOSE MODAL =====
function openAddModal() {
  employeeForm.reset();
  clearFieldStates();
  document.getElementById('employee-id').value = '';
  modalTitle.textContent = 'Add Employee';
  saveBtn.textContent = 'Save Employee';
  inputs.joinDate.max = getTodayString();   // the date picker blocks future dates
  modal.showModal();                        // built-in: dims background, traps focus
  inputs.name.focus();
}

function closeModal() {
  modal.close();
}

addBtn.addEventListener('click', openAddModal);
modalClose.addEventListener('click', closeModal);
cancelBtn.addEventListener('click', closeModal);

// Close when the dark area outside the modal is clicked
modal.addEventListener('click', (event) => {
  if (event.target === modal) closeModal();
});

// ===== TOAST MESSAGE =====
let toastTimer;
function showToast(message, isError = false) {
  toast.textContent = message;
  toast.classList.toggle('error', isError);   // red for errors, green otherwise
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
}

// ===== LIVE VALIDATION =====
// Check a field when the user leaves it, and re-check while typing if it already has an error
Object.keys(inputs).forEach((fieldName) => {
  const input = inputs[fieldName];
  input.addEventListener('blur', () => validateField(fieldName));
  input.addEventListener('input', () => {
    if (input.parentElement.classList.contains('error')) validateField(fieldName);
  });
});

// ===== SAVE BUTTON STATE =====
// ===== SAVE BUTTON STATE =====
const employeeIdInput = document.getElementById('employee-id');

function setSaving(isSaving) {
  const isEdit = employeeIdInput.value !== '';   // a filled id means Edit mode
  saveBtn.disabled = isSaving;
  cancelBtn.disabled = isSaving;
  saveBtn.textContent = isSaving
    ? 'Saving...'
    : isEdit ? 'Update Employee' : 'Save Employee';
}

// ===== SUBMIT: validate, then POST to the API =====
// ===== SUBMIT: validate, then POST (add) or PUT (edit) =====
employeeForm.addEventListener('submit', async (event) => {
  event.preventDefault();   // stop the page from reloading
  formError.hidden = true;

  // Validate every field (map runs all of them, so every error shows at once)
  const results = Object.keys(validators).map(validateField);
  if (!results.every(Boolean)) {
    // Move the cursor to the first invalid field
    const firstInvalid = Object.keys(inputs).find(
      (fieldName) => inputs[fieldName].parentElement.classList.contains('error')
    );
    inputs[firstInvalid].focus();
    return;
  }

  // Build the JSON body that the API expects
  const payload = {
    name: inputs.name.value.trim(),
    department: inputs.department.value,
    role: inputs.role.value.trim(),
    salary: Number(inputs.salary.value),
    joinDate: inputs.joinDate.value
  };

  // A filled hidden id means we are editing, an empty one means adding
  const id = employeeIdInput.value;
  const isEdit = id !== '';
  const url = isEdit ? `${API_URL}/${id}` : API_URL;
  const method = isEdit ? 'PUT' : 'POST';

  setSaving(true);

  try {
    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({}));

    // The employee was deleted by someone else while the form was open
    if (isEdit && response.status === 404) {
      closeModal();
      showToast('This employee no longer exists', true);
      loadEmployees();
      return;
    }

    if (!response.ok) {
      // The server rejected the data: show its message(s) inside the form
      const message = data.errors ? data.errors.join(' ') : data.message || 'Could not save the employee.';
      formError.textContent = message;
      formError.hidden = false;
      return;
    }

    // Success
    closeModal();
    showToast(isEdit ? 'Employee updated successfully' : 'Employee added successfully');
    loadEmployees();   // refresh the table

  } catch (error) {
    // fetch() failed: the server is off or the network is down
    formError.textContent = 'Could not connect to the server. Please try again.';
    formError.hidden = false;
  } finally {
    setSaving(false);   // runs in every case, so the button never stays stuck
  }
});

// ================================================================
// EDIT EMPLOYEE: open the modal with the existing data
// ================================================================

// Fetches one employee from the API and fills the form with its values
async function openEditModal(id, button) {
  button.disabled = true;   // prevents double clicks while loading

  try {
    const response = await fetch(`${API_URL}/${id}`);

    // The employee was deleted after the table was loaded
    if (response.status === 404) {
      showToast('This employee no longer exists', true);
      loadEmployees();
      return;
    }
    if (!response.ok) throw new Error('SERVER_ERROR');

    const employee = await response.json();

    // Reset the form, then pre-fill it with the saved values
    employeeForm.reset();
    clearFieldStates();
    employeeIdInput.value = employee._id;
    inputs.name.value = employee.name;
    inputs.department.value = employee.department;
    inputs.role.value = employee.role;
    inputs.salary.value = employee.salary;
    // The API sends "2024-01-15T00:00:00.000Z", but <input type="date"> needs "2024-01-15"
    inputs.joinDate.value = employee.joinDate.slice(0, 10);
    inputs.joinDate.max = getTodayString();

    modalTitle.textContent = 'Edit Employee';
    saveBtn.textContent = 'Update Employee';
    modal.showModal();
    inputs.name.focus();

  } catch (error) {
    showToast('Could not load employee details', true);
  } finally {
    button.disabled = false;
  }
}

// ===== EVENT DELEGATION: one listener handles every Edit button =====
// Table rows are created by JavaScript, so we listen on the table body
// and check which button was clicked.
// ===== EVENT DELEGATION: one listener handles every Edit button =====
tableBody.addEventListener('click', (event) => {
  const editButton = event.target.closest('.btn-edit');
  if (editButton) {
    openEditModal(editButton.dataset.id, editButton);
  }
});


// ================================================================
// DELETE EMPLOYEE: confirmation modal and DELETE request
// ================================================================

// ===== DOM ELEMENTS (confirmation modal) =====
const confirmModal = document.getElementById('confirm-modal');
const deleteName = document.getElementById('delete-name');
const confirmError = document.getElementById('confirm-error');
const confirmCancelBtn = document.getElementById('confirm-cancel');
const confirmDeleteBtn = document.getElementById('confirm-delete');

let pendingDeleteId = null;   // id of the employee waiting for confirmation
let isDeleting = false;       // true while the DELETE request is running

// ===== OPEN THE CONFIRMATION MODAL =====
function openDeleteModal(id, name) {
  pendingDeleteId = id;
  deleteName.textContent = name;   // textContent is safe: it never runs HTML
  confirmError.hidden = true;
  confirmModal.showModal();
  confirmCancelBtn.focus();        // focus the safe option, so Enter does not delete by mistake
}

function closeDeleteModal() {
  confirmModal.close();
}

// Reset the state whenever the modal closes (button, Esc key, or outside click)
confirmModal.addEventListener('close', () => {
  pendingDeleteId = null;
});

confirmCancelBtn.addEventListener('click', closeDeleteModal);

// Close on outside click, but not while a delete is in progress
confirmModal.addEventListener('click', (event) => {
  if (event.target === confirmModal && !isDeleting) closeDeleteModal();
});

// Block the Esc key while a delete is in progress
confirmModal.addEventListener('cancel', (event) => {
  if (isDeleting) event.preventDefault();
});

// ===== BUTTON STATE WHILE DELETING =====
function setDeleting(value) {
  isDeleting = value;
  confirmDeleteBtn.disabled = value;
  confirmCancelBtn.disabled = value;
  confirmDeleteBtn.textContent = value ? 'Deleting...' : 'Yes, Delete';
}

// ===== CONFIRMED: send the DELETE request =====
confirmDeleteBtn.addEventListener('click', async () => {
  if (!pendingDeleteId || isDeleting) return;

  confirmError.hidden = true;
  setDeleting(true);

  try {
    const response = await fetch(`${API_URL}/${pendingDeleteId}`, {
      method: 'DELETE'
    });

    // Already deleted by someone else: the goal is reached, so just refresh
    if (response.status === 404) {
      closeDeleteModal();
      showToast('This employee was already deleted', true);
      loadEmployees();
      return;
    }

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      confirmError.textContent = data.message || 'Could not delete the employee.';
      confirmError.hidden = false;
      return;
    }

    // Success
    closeDeleteModal();
    showToast('Employee deleted successfully');
    loadEmployees();   // refresh the table

  } catch (error) {
    // fetch() failed: the server is off or the network is down
    confirmError.textContent = 'Could not connect to the server. Please try again.';
    confirmError.hidden = false;
  } finally {
    setDeleting(false);   // runs in every case, so the buttons never stay stuck
  }
});

// ===== EVENT DELEGATION: one listener for both Edit and Delete buttons =====
tableBody.addEventListener('click', (event) => {
  const editButton = event.target.closest('.btn-edit');
  const deleteButton = event.target.closest('.btn-delete');

  if (editButton) {
    openEditModal(editButton.dataset.id, editButton);
  }

  if (deleteButton) {
    // Read the employee's name from the first cell of the same row
    const name = deleteButton.closest('tr').firstElementChild.textContent;
    openDeleteModal(deleteButton.dataset.id, name);
  }
});