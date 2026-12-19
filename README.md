# Employee Management System (CRUD)

A full stack web application that lets HR administrators create, view, search, sort, edit, and delete employee records. Built as part of the **WeIntern Full Stack Development Internship (Week 2, Task 2)**.

**Stack:** HTML, CSS, JavaScript (frontend) + Node.js, Express (REST API) + MongoDB, Mongoose (database)

---

## Features

- **Create** employees with a validated modal form (name, department, role, salary, join date)
- **Read** all employees in a table with loading, empty, and error states
- **Search** by name, department, or role (server-side, debounced)
- **Sort** by any column, ascending or descending
- **Update** employees using the same form, pre-filled with existing data
- **Delete** employees with a confirmation dialog
- Validation on both the frontend and the backend
- Success and error feedback through toast messages
- Responsive layout that works on mobile, tablet, and desktop

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | HTML5, CSS3, JavaScript (ES6+), Fetch API |
| Backend | Node.js, Express.js (ES Modules) |
| Database | MongoDB with Mongoose |
| API Testing | Postman |

---

## Project Structure

```
employee-management/
├── backend/
│   ├── config/
│   │   └── db.js                  # MongoDB connection
│   ├── controllers/
│   │   └── employeeController.js  # CRUD logic
│   ├── middleware/
│   │   └── validateId.js          # Checks that :id is a valid ObjectId
│   ├── models/
│   │   └── Employee.js            # Mongoose schema (database schema)
│   ├── routes/
│   │   └── employeeRoutes.js      # API route definitions
│   ├── postman/
│   │   └── EmployeeAPI.postman_collection.json
│   ├── .env.example               # Environment variable template
│   ├── .gitignore
│   ├── package.json
│   ├── seed.js                    # Inserts sample data
│   └── server.js                  # App entry point
├── frontend/
│   ├── css/style.css
│   ├── js/app.js
│   └── index.html
    ├── screenshots/
    └── README.md
```

---

## Prerequisites

- [Node.js](https://nodejs.org) v18 or higher
- A MongoDB database, either:
  - [MongoDB Atlas](https://www.mongodb.com/atlas) (free cloud cluster), or
  - MongoDB Community Server installed locally
- [Postman](https://www.postman.com/downloads) (optional, for API testing)
- VS Code with the **Live Server** extension (recommended for the frontend)

---

## Setup and Run

### 1. Clone the repository

```bash
git clone https://github.com/pragatiAgrawalTech8/week2_CRUD-Employee-Management-System_frontend.git

```

### 2. Set up the backend

```bash 
git clone https://github.com/pragatiAgrawalTech8/week2_CRUD-Employee-Management-System.git

```
npm install
```

Create a `.env` file inside the `backend/` folder (copy `.env.example`) and fill in your values:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/employee_db
```

For **MongoDB Atlas**, use your connection string and include the database name:

```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/employee_db?retryWrites=true&w=majority
```

> Never commit your `.env` file. It is already listed in `.gitignore`.

### 3. (Optional) Add sample data

```bash
npm run seed
```

This clears the `employees` collection and inserts 4 sample employees.

### 4. Start the backend server

```bash
npm run dev        # development mode (auto-restarts with nodemon)
# or
npm start          # normal mode
```

You should see:

```
Server running on http://localhost:5000
MongoDB connected
```

Check that everything works by opening `http://localhost:5000/api/health` in a browser.

### 5. Run the frontend

Open `frontend/index.html` with **Live Server** in VS Code (right-click the file, then **Open with Live Server**).

The frontend expects the API at `http://localhost:5000/api/employees`. If your backend runs on a different port, change `API_URL` at the top of `frontend/js/app.js`.

---

## Database Schema

**Database:** `employee_db`  **Collection:** `employees`

| Field | Type | Rules |
|-------|------|-------|
| `_id` | ObjectId | Generated automatically |
| `name` | String | Required, 3 to 100 characters, trimmed |
| `department` | String | Required, up to 50 characters |
| `role` | String | Required, up to 50 characters |
| `salary` | Number | Required, cannot be negative |
| `joinDate` | Date | Required |
| `createdAt` | Date | Added automatically |
| `updatedAt` | Date | Updated automatically |

Indexes are created on `name` and `department` to speed up search and filtering. The schema is defined in `backend/models/Employee.js`, and `backend/seed.js` provides sample data.

---

## API Documentation

**Base URL:** `http://localhost:5000/api`

| Method | Endpoint | Description | Success |
|--------|----------|-------------|---------|
| GET | `/health` | Checks server and database status | 200 |
| POST | `/employees` | Create a new employee | 201 |
| GET | `/employees` | Get all employees (supports search and sort) | 200 |
| GET | `/employees/:id` | Get one employee | 200 |
| PUT | `/employees/:id` | Update an employee | 200 |
| DELETE | `/employees/:id` | Delete an employee | 200 |

### Query parameters for `GET /employees`

| Parameter | Description | Example |
|-----------|-------------|---------|
| `search` | Case-insensitive match on name, department, or role | `?search=priya` |
| `sortBy` | One of `name`, `department`, `role`, `salary`, `joinDate`, `createdAt` | `?sortBy=salary` |
| `order` | `asc` or `desc` (default `desc`) | `?order=asc` |

Combined example: `GET /api/employees?search=eng&sortBy=salary&order=desc`

### Create an employee

**Request:** `POST /api/employees`

```json
{
  "name": "Karan Mehta",
  "department": "Engineering",
  "role": "Backend Developer",
  "salary": 68000,
  "joinDate": "2025-02-01"
}
```

**Response:** `201 Created`

```json
{
  "_id": "6b23c8efcbcbfd661b702a92",
  "name": "Karan Mehta",
  "department": "Engineering",
  "role": "Backend Developer",
  "salary": 68000,
  "joinDate": "2025-02-01T00:00:00.000Z",
  "createdAt": "2026-12-17T11:35:11.097Z",
  "updatedAt": "2026-12-17T11:35:11.097Z"
}
```

### Update an employee

**Request:** `PUT /api/employees/:id` (send only the fields you want to change)

```json
{ "salary": 72000 }
```

**Response:** `200 OK` with the updated employee document.

### Delete an employee

**Request:** `DELETE /api/employees/:id`

**Response:** `200 OK`

```json
{
  "message": "Employee deleted successfully",
  "id": "6b23c8efcbcbfd661b702a92"
}
```

### Error responses

| Status | When | Example body |
|--------|------|--------------|
| 400 | Validation fails | `{ "message": "Validation failed", "errors": ["Name is required", "..."] }` |
| 400 | Wrong data type | `{ "message": "Invalid value for salary" }` |
| 400 | Invalid ID format | `{ "message": "Invalid employee ID" }` |
| 400 | Broken JSON body | `{ "message": "Invalid JSON in request body" }` |
| 404 | Employee not found | `{ "message": "Employee not found" }` |
| 404 | Unknown route | `{ "message": "Route not found" }` |
| 500 | Unexpected server error | `{ "message": "Internal server error" }` |

---

## Validation Rules

Validation runs on the **frontend** (instant feedback) and again on the **backend** (so bad data is rejected even if the frontend is bypassed).

| Field | Rule |
|-------|------|
| Name | Required, 3 to 100 characters, letters, spaces, `.`, `'`, `-` only |
| Department | Required, chosen from the dropdown |
| Role | Required, 2 to 50 characters |
| Salary | Required, must be a number greater than 0 |
| Join Date | Required, cannot be in the future |

---

## Testing with Postman

A ready-to-import collection is included at `backend/postman/EmployeeAPI.postman_collection.json`.

1. Open Postman and click **Import**
2. Select the collection file
3. Make sure the backend is running
4. Run the requests, or use **Run collection** to run them all in order

The collection uses two variables: `baseUrl` (`http://localhost:5000/api`) and `employeeId` (set automatically by the Create request).

---

## Screenshots

### Frontend

| Feature | Screenshot |
|---------|------------|
| Employee table | `screenshots/Employee table.png` |
| Search | `screenshots/filtered_result.png` |
| Add form with validation errors | `screenshots/validation_errors.png` |
| Add success | `screenshots/updatedSuccessfully.png` |
| Edit form (pre-filled) | `screenshots/editEmployee.png` |
| Delete confirmation | `screenshots/deleteSuccessfully.png` |
| Empty and error states | `screenshots/EmptyState.png` |
| Mobile view | `screenshots/mobileView.png` |

### API (Postman)

| Request | Screenshot |
|---------|------------|
| GET all employees | `screenshots/seedData.png` |
| Search | `screenshots/searchData.png` |
| sort  | `screenshots/sortData.png` |
| POST create | `screenshots/createData.png` |
| PUT update | `screenshots/updateData.png` |
| DELETE | `screenshots/deleteData.png` |


## Design Decisions

- **Separation of concerns:** routes map URLs, controllers hold the logic, the model defines the data. Each part can be changed or tested on its own.
- **Server-side search and sort:** the API filters and sorts using database indexes instead of loading everything into the browser.
- **Debounced search:** the frontend waits 300ms after typing stops before calling the API, which avoids a request on every key press.
- **Race-condition guard:** each request gets an id, and outdated responses are ignored so the table never shows stale results.
- **One form for Add and Edit:** a hidden `id` field decides whether the form sends `POST` or `PUT`, so validation lives in one place.
- **Native `<dialog>` element:** gives accessible modals (focus handling, `Esc` to close) without an extra library.
- **Feedback states:** loading spinner, empty state, error state with retry, disabled buttons while saving, and toast messages.

## Security Notes

- Secrets are kept in `.env`, which is excluded from Git.
- `pickAllowedFields` accepts only known fields from the request body, which prevents mass assignment.
- Search input is regex-escaped so special characters cannot break the query.
- Sorting is limited to a whitelist of fields.
- Employee data is HTML-escaped before it is rendered, which prevents XSS.
- IDs are validated before they reach the database.
- `runValidators: true` makes updates follow the same schema rules as inserts.

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `MongoDB connection failed` | Check that MongoDB is running (local) or that your IP is allowed in Atlas **Network Access**. Check `MONGO_URI` and the password. |
| `Cannot use import statement outside a module` | Make sure `backend/package.json` contains `"type": "module"`. |
| `ERR_MODULE_NOT_FOUND` | Local imports need the `.js` extension, for example `./config/db.js`. |
| Frontend shows "Could not connect to the server" | Start the backend and confirm `API_URL` in `frontend/js/app.js` matches its port. |
| Table is empty | Run `npm run seed` to insert sample data. |
| CORS error in the browser console | Confirm `app.use(cors())` is present in `server.js`. |

---

## Author

**Your Name**
Full Stack Development Intern, WeIntern Pvt Ltd
GitHub Backend: [pragatiAgrawalTech8](https://github.com/pragatiAgrawalTech8/week2_CRUD-Employee-Management-System)
GitHub frontend: [pragatiAgrawalTech8](https://github.com/pragatiAgrawalTech8/week2_CRUD-Employee-Management-System_frontend)