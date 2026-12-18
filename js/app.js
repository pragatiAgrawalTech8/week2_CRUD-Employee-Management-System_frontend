// ===== CONFIG =====
const API_URL = 'http://localhost:5000/api/employees';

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