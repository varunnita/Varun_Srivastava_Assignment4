# Student & Department Management System

A full-stack **Student & Department Management System** built with **two completely independent Django 6.x projects**:

1. **`StudentManagementProject` (`backend/`)** — A Django REST Framework API backed exclusively by **MySQL** (`student_management_db`) that owns all domain models, database constraints, migrations, business validations, and JSON endpoints.
2. **`StudentManagementClient` (`client/`)** — A separate Django UI project with **zero models and zero database connection** (`DATABASES = {}`) that serves semantic HTML5 templates, external CSS3, and modular **JavaScript Fetch API** scripts communicating solely with the backend REST API.

---

## Table of Contents

1. [Architecture & Project Separation](#1-architecture--project-separation)
2. [Repository Layout](#2-repository-layout)
3. [Technology Stack](#3-technology-stack)
4. [Data Model, Constraints & Business Rules](#4-data-model-constraints--business-rules)
5. [MySQL Database Setup (No Passwords Committed)](#5-mysql-database-setup-no-passwords-committed)
6. [Backend Setup, Migrations & Running (`127.0.0.1:8000`)](#6-backend-setup-migrations--running-1270018000)
7. [Client Setup & Running (`127.0.0.1:8001`)](#7-client-setup--running-1270018001)
8. [REST API Reference](#8-rest-api-reference)
9. [Client Screens & Fetch API Integration](#9-client-screens--fetch-api-integration)
10. [Testing & Verification](#10-testing--verification)
11. [Git Branching, Commits & Submission Steps](#11-git-branching-commits--submission-steps)

---

## 1. Architecture & Project Separation

```mermaid
flowchart LR
    Browser["Browser (User)"] -->|"HTML / CSS / JS (Port 8001)"| Client["StudentManagementClient (Django UI, DATABASES={})"]
    Browser -->|"Fetch API: GET/POST/PUT/PATCH/DELETE + JSON (Port 8000)"| API["StudentManagementProject (Django 6.x + DRF + CORS)"]
    API -->|"Serializers & Business Validation"| ORM["Django ORM (departments & students apps)"]
    ORM -->|"mysqlclient (Port 3306)"| MySQL[("MySQL 8.x: student_management_db")]
```

| Project | Folder | Port | Responsibilities | Strict Boundaries |
| :--- | :--- | :--- | :--- | :--- |
| **StudentManagementProject** | `backend/` | `8000` | Django 6.x, DRF, `departments` & `students` models, serializers, validation, REST APIs, MySQL connection, migrations | Does **not** render browser client UI screens |
| **StudentManagementClient** | `client/` | `8001` | Django page routing (`portal`), HTML5 templates, external CSS3, JavaScript Fetch API calls | Does **not** define `Department`/`Student` models, import backend code, or connect to MySQL/SQLite |

---

## 2. Repository Layout

```text
Varun_Srivastava_Assignment4/
├── backend/                               # StudentManagementProject (REST API)
│   ├── StudentManagementProject/
│   │   ├── __init__.py
│   │   ├── asgi.py
│   │   ├── exceptions.py                  # Custom DRF JSON error handler (no stack traces)
│   │   ├── settings.py                    # MySQL, DRF, CORS, env-based secrets
│   │   ├── urls.py                        # /api/ root + departments + students routes
│   │   └── wsgi.py
│   ├── departments/
│   │   ├── migrations/
│   │   │   └── 0001_initial.py
│   │   ├── admin.py
│   │   ├── apps.py
│   │   ├── models.py                      # Department model & DB CheckConstraint
│   │   ├── serializers.py                 # DepartmentSerializer + field/uniqueness validation
│   │   ├── tests.py                       # Department API & constraint tests
│   │   ├── urls.py
│   │   └── views.py                       # DepartmentViewSet + /students/ action
│   ├── students/
│   │   ├── migrations/
│   │   │   └── 0001_initial.py
│   │   ├── admin.py
│   │   ├── apps.py
│   │   ├── models.py                      # Student model, PROTECT FK, DB CheckConstraints
│   │   ├── serializers.py                 # StudentSerializer + age/date/transfer validation
│   │   ├── tests.py                       # Student API, transfer & dashboard tests
│   │   ├── urls.py
│   │   └── views.py                       # StudentViewSet + DashboardSummaryView
│   ├── .env.example
│   ├── manage.py
│   ├── README.md
│   └── requirements.txt
├── client/                                # StudentManagementClient (Separate UI)
│   ├── StudentManagementClient/
│   │   ├── __init__.py
│   │   ├── asgi.py
│   │   ├── settings.py                    # DATABASES = {}, API_BASE_URL config
│   │   ├── urls.py
│   │   └── wsgi.py
│   ├── portal/
│   │   ├── static/portal/
│   │   │   ├── css/styles.css             # Responsive Navy/Blue/Teal UI & status badges
│   │   │   └── js/
│   │   │       ├── api.js                 # Centralized Fetch API wrapper & UI helpers
│   │   │       ├── dashboard.js           # Dashboard KPIs & department breakdown
│   │   │       ├── departments.js         # Department list, modal view, add/edit forms
│   │   │       └── students.js            # Student list, registration, profile/edit/PATCH
│   │   ├── templates/portal/
│   │   │   ├── base.html
│   │   │   ├── dashboard.html
│   │   │   ├── department_list.html
│   │   │   ├── department_form.html
│   │   │   ├── student_list.html
│   │   │   └── student_form.html
│   │   ├── apps.py
│   │   ├── context_processors.py          # Injects API_BASE_URL into templates
│   │   ├── urls.py
│   │   └── views.py
│   ├── .env.example
│   ├── manage.py
│   ├── README.md
│   └── requirements.txt
├── postman/
│   ├── Student_Management_API.postman_collection.json
│   └── Student_Management_Local.postman_environment.json
├── screenshots/
├── .gitignore
└── README.md
```

---

## 3. Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Backend Framework** | Python 3.14, Django 6.1.x, Django REST Framework 3.18.x |
| **Database** | MySQL 8.4 (InnoDB, `utf8mb4`), `mysqlclient` driver (SQLite is not used) |
| **CORS & Config** | `django-cors-headers`, `python-dotenv` |
| **Client Framework** | Separate Django 6.1.x project (`DATABASES = {}`), Semantic HTML5, External CSS3 |
| **Client-to-API Layer** | Vanilla **JavaScript Fetch API** (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) |
| **Testing & Tooling** | Django `APITestCase` against MySQL, Postman Collection v2.1, Browser E2E testing |

---

## 4. Data Model, Constraints & Business Rules

### 4.1 `Department` Model (`departments/models.py`, table: `departments`)

| Field | Type | Rules & Constraints |
| :--- | :--- | :--- |
| `id` | `BigAutoField` | Primary Key (Django default) |
| `department_name` | `CharField(100)` | Required, unique (case-insensitive check in serializer), whitespace trimmed |
| `department_code` | `CharField(10)` | Required, unique, auto-uppercased, 2–10 characters (`A-Z`, `0-9`, `-`, `_`) |
| `description` | `TextField` | Optional (`blank=True`) |
| `hod_name` | `CharField(100)` | Required, whitespace trimmed |
| `email` | `EmailField` | Required, unique, normalized lowercase |
| `contact_number` | `CharField(10)` | Required, stored as text to preserve leading zeroes; regex + MySQL `CHECK` constraint (`^[0-9]{10}$`) |
| `established_date` | `DateField` | Required; cannot be in the future |
| `is_active` | `BooleanField` | Default `True` |
| `created_at` / `updated_at` | `DateTimeField` | `auto_now_add=True` / `auto_now=True` |

### 4.2 `Student` Model (`students/models.py`, table: `students`)

| Field | Type | Rules & Constraints |
| :--- | :--- | :--- |
| `id` | `BigAutoField` | Primary Key (Django default) |
| `roll_number` | `CharField(20)` | Required, unique, trimmed & uppercased |
| `first_name` / `last_name` | `CharField(50)` | Both required, trimmed |
| `email` | `EmailField` | Required, unique, normalized lowercase |
| `phone_number` | `CharField(10)` | Required, stored as text to preserve leading zeroes; regex + MySQL `CHECK` constraint (`^[0-9]{10}$`) |
| `date_of_birth` | `DateField` | Required; cannot be in future; student must be **at least 16 years old** |
| `gender` | `CharField(10)` | Required choices: `Male`, `Female`, `Other` (+ MySQL `CHECK` constraint) |
| `address` | `TextField` | Required |
| `admission_date` | `DateField` | Required; cannot be in future; cannot precede `date_of_birth` |
| `course_name` | `CharField(100)` | Required |
| `percentage` | `DecimalField(5,2)` | Required; between `0.00` and `100.00` inclusive (+ MySQL `CHECK` constraint) |
| `student_status` | `CharField(15)` | Choices: `Active`, `Inactive`, `Graduated` (+ MySQL `CHECK` constraint) |
| `department` | `ForeignKey(Department)` | `on_delete=models.PROTECT`, `related_name='students'` |
| `created_at` / `updated_at` | `DateTimeField` | `auto_now_add=True` / `auto_now=True` |

### 4.3 Relationship Integrity & Business Decisions

- **Protective Deletion (`on_delete=models.PROTECT`)**: A `Department` with one or more linked `Student` records **cannot be deleted**. `DELETE /api/departments/{id}/` explicitly checks `instance.students.count()` and returns `400 Bad Request` with a clear JSON `detail` message and `student_count`.
- **Active Department Eligibility on Create/Transfer**:
  - New student registration (`POST /api/students/`) requires an existing **active** department (`is_active=True`).
  - Transferring a student to a different department (`PUT`/`PATCH /api/students/{id}/`) requires the target department to be **active** (`is_active=True`).
- **Handling Existing Students When a Department Is Deactivated**:
  - Deactivating a department (`is_active=False`) **preserves all existing student records** linked to that department (no cascade delete or orphaned foreign keys).
  - Existing students in a deactivated department can still have their non-department profile details (phone, address, percentage, status) updated without error.
  - However, attempting to transfer any student *into* an inactive department is blocked by the serializer (`400 Bad Request`), and the Student Profile/Edit screen displays a clear warning banner noting the department is inactive while offering active departments for transfer.
- **Graduated vs. Active/Inactive Status**:
  - `Active`, `Inactive`, and `Graduated` are tracked and displayed with distinct badges and counts. `Graduated` students are explicitly **excluded** from `active_students` in `/api/dashboard/summary/`.

---

## 5. MySQL Database Setup (No Passwords Committed)

1. Start your local MySQL 8.x server on `127.0.0.1:3306`.
2. Connect using MySQL CLI or MySQL Workbench and create the database and a dedicated least-privilege user:

```sql
CREATE DATABASE IF NOT EXISTS student_management_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'sms_user'@'localhost' IDENTIFIED BY '<YOUR_STRONG_PASSWORD>';
CREATE USER IF NOT EXISTS 'sms_user'@'127.0.0.1' IDENTIFIED BY '<YOUR_STRONG_PASSWORD>';

GRANT ALL PRIVILEGES ON student_management_db.* TO 'sms_user'@'localhost';
GRANT ALL PRIVILEGES ON student_management_db.* TO 'sms_user'@'127.0.0.1';
-- Optional: allow Django test runner to create/drop test_student_management_db
GRANT ALL PRIVILEGES ON test_student_management_db.* TO 'sms_user'@'localhost';
GRANT ALL PRIVILEGES ON test_student_management_db.* TO 'sms_user'@'127.0.0.1';

FLUSH PRIVILEGES;
```

> **Security Note:** Never commit `.env` files or real database passwords. Only `.env.example` templates are committed.

---

## 6. Backend Setup, Migrations & Running (`127.0.0.1:8000`)

Open a terminal in the repository root:

```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```

Edit `backend/.env` with your local `DB_USER`, `DB_PASSWORD`, `DB_HOST`, and `DB_PORT`:

```ini
DJANGO_SECRET_KEY=your-random-secret-key
DJANGO_DEBUG=True
DJANGO_ALLOWED_HOSTS=127.0.0.1,localhost
DB_NAME=student_management_db
DB_USER=sms_user
DB_PASSWORD=<YOUR_STRONG_PASSWORD>
DB_HOST=127.0.0.1
DB_PORT=3306
CORS_ALLOWED_ORIGINS=http://127.0.0.1:8001,http://localhost:8001
```

Generate/verify migrations and apply them to MySQL:

```powershell
python manage.py makemigrations
python manage.py makemigrations departments
python manage.py makemigrations students
python manage.py migrate
```

Verify tables, primary keys, unique constraints, foreign key, and check constraints in MySQL:

```sql
USE student_management_db;
SHOW TABLES;
SHOW CREATE TABLE departments\G
SHOW CREATE TABLE students\G
```

Run the backend API server on `http://127.0.0.1:8000/`:

```powershell
python manage.py runserver 127.0.0.1:8000
```

---

## 7. Client Setup & Running (`127.0.0.1:8001`)

Open a **second terminal** in the repository root:

```powershell
cd client
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```

Verify `client/.env` points to the backend API:

```ini
DJANGO_SECRET_KEY=your-client-secret-key
DJANGO_DEBUG=True
DJANGO_ALLOWED_HOSTS=127.0.0.1,localhost
API_BASE_URL=http://127.0.0.1:8000/api
```

Check and start the client server on `http://127.0.0.1:8001/`:

```powershell
python manage.py check
python manage.py runserver 127.0.0.1:8001
```

Open **`http://127.0.0.1:8001/`** in your browser.

---

## 8. REST API Reference

Base URL: `http://127.0.0.1:8000/api`

### Endpoints Summary

| Method | Endpoint | Behavior & Query Parameters | Status Codes |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/` | API root directory | `200` |
| `GET` | `/api/dashboard/summary/` | Live KPIs & per-department student breakdown | `200` |
| `GET` | `/api/departments/` | List departments with `student_count`; supports `?search=` (name/code) & `?is_active=true\|false` | `200` |
| `POST` | `/api/departments/` | Create new department | `201`, `400` |
| `GET` | `/api/departments/{id}/` | Retrieve single department with `student_count` | `200`, `404` |
| `PUT` / `PATCH` | `/api/departments/{id}/` | Full or partial update | `200`, `400`, `404` |
| `DELETE` | `/api/departments/{id}/` | Delete only if `student_count == 0` | `204`, `400`, `404` |
| `GET` | `/api/departments/{id}/students/` | List students in department; supports `?search=` & `?status=` | `200`, `404` |
| `GET` | `/api/students/` | List students; supports `?search=` (name or roll no), `?department=<id>`, `?status=Active\|Inactive\|Graduated` | `200` |
| `POST` | `/api/students/` | Register student into an active department | `201`, `400` |
| `GET` | `/api/students/{id}/` | Retrieve student profile | `200`, `404` |
| `PUT` / `PATCH` | `/api/students/{id}/` | Update student details or transfer to active department | `200`, `400`, `404` |
| `DELETE` | `/api/students/{id}/` | Delete student | `204`, `404` |

Unsupported methods on any endpoint return `405 Method Not Allowed`. Failures never return `200` and never expose stack traces.

### Example Payloads

**`POST /api/departments/` (`201 Created`)**

```json
{
  "department_name": "Computer Science & Engineering",
  "department_code": "CSE",
  "description": "Software engineering, algorithms, and AI research.",
  "hod_name": "Dr. Alan Turing",
  "email": "cse@eduadmin.edu",
  "contact_number": "0987654321",
  "established_date": "2004-08-15",
  "is_active": true
}
```

**`POST /api/students/` (`201 Created`)**

```json
{
  "roll_number": "CSE2026001",
  "first_name": "Aarav",
  "last_name": "Sharma",
  "email": "aarav.sharma@student.edu",
  "phone_number": "0912345678",
  "date_of_birth": "2004-04-12",
  "gender": "Male",
  "address": "42 Tech Park Avenue, Bengaluru",
  "admission_date": "2024-08-01",
  "course_name": "B.Tech Computer Science",
  "percentage": "91.50",
  "student_status": "Active",
  "department": 1
}
```

**`DELETE /api/departments/1/` with linked students (`400 Bad Request`)**

```json
{
  "detail": "Cannot delete department 'Computer Science & Engineering' because 2 student(s) are currently assigned to it. Please transfer or remove linked students first.",
  "student_count": 2
}
```

**`GET /api/dashboard/summary/` (`200 OK`)**

```json
{
  "total_departments": 3,
  "active_departments": 2,
  "inactive_departments": 1,
  "total_students": 4,
  "active_students": 2,
  "inactive_students": 1,
  "graduated_students": 1,
  "department_breakdown": [
    {
      "id": 1,
      "department_name": "Computer Science & Engineering",
      "department_code": "CSE",
      "is_active": true,
      "student_count": 2,
      "active_count": 1,
      "inactive_count": 0,
      "graduated_count": 1
    }
  ]
}
```

---

## 9. Client Screens & Fetch API Integration

All client screens use `AppApi.apiRequest()` in `client/portal/static/portal/js/api.js` built on `window.fetch()`:

1. **Dashboard (`/`)**: Live KPI cards (`Total Departments`, `Total Students`, `Active Students`, `Inactive Students`, `Graduated` badge) + Department-wise breakdown table + quick links.
2. **Department List (`/departments/`)**: Search by name/code, filter Active/Inactive, clickable student counts, **View** modal loading `GET /api/departments/{id}/students/`, Edit link, and protected Delete modal.
3. **Add / Edit Department (`/departments/add/`, `/departments/<id>/edit/`)**: Client-side checks + inline backend field error display + toast/banner feedback.
4. **Student Directory (`/students/`)**: Search by name or roll number, dynamic department dropdown filter, status filter (`Active`, `Inactive`, `Graduated`), distinct status badges, View/Edit & Delete actions.
5. **Student Registration (`/students/register/`)**: Dynamic dropdown populated from `GET /api/departments/?is_active=true`, client & server validation, `POST /api/students/`.
6. **Student Profile & Edit (`/students/<id>/`)**: Profile summary card, **Quick Transfer / Status Update (`PATCH`)**, full Edit Form (`PUT`), and clear warning banner when an existing student belongs to a deactivated department.

---

## 10. Testing & Verification

### 10.1 Automated Backend Tests (MySQL)

```powershell
cd backend
.venv\Scripts\activate
python manage.py test --verbosity=2
```

Covers 13 test cases across `departments.tests.DepartmentAPITests` and `students.tests.StudentAPITests`:
- Valid department & student creation (201) and leading-zero phone preservation
- Duplicate name, code, email, and roll number rejection (400)
- Invalid email, non-10-digit phone, future dates, age < 16, and percentage outside `0–100` (400)
- Inactive department rejection on student creation and transfer (400)
- Protective department deletion when students are linked (400) vs empty deletion (204)
- Editing non-department fields when a student's existing department is deactivated (200)
- Search, active/department/status filters, dashboard summary counts, 404, and 405 handling

### 10.2 Postman Collection Testing

1. Open Postman and import:
   - `postman/Student_Management_API.postman_collection.json`
   - `postman/Student_Management_Local.postman_environment.json`
2. Select the **Student Management Local** environment (`base_url = http://127.0.0.1:8000/api`).
3. Ensure `backend` is running on `127.0.0.1:8000` with at least one seeded department & student, then click **Run Collection** to execute all success and failure scenarios with automated `pm.test` assertions.

### 10.3 Browser End-to-End Acceptance Checklist

- [ ] Dashboard loads live totals from `/api/dashboard/summary/` (matches MySQL counts)
- [ ] Creating, editing, searching, and filtering departments persists in MySQL
- [ ] Viewing a department shows linked students via `/api/departments/{id}/students/`
- [ ] Deleting a department with linked students shows a clear error and preserves data
- [ ] Student registration dropdown only lists active departments
- [ ] Submitting invalid inputs shows backend validation messages beside the relevant fields
- [ ] Transferring a student via Profile/Edit (`PATCH` or `PUT`) updates department counts dynamically
- [ ] Stopping the backend server triggers a clean offline/network error alert in the client without crashing

---

## 11. Git Branching, Commits & Submission Steps

Follow these exact steps from the workspace root (`Varun_Srivastava_Assignment4/`) to create a clean feature-branch history, merge into `main`, push to GitHub/GitLab, obtain your Final Commit ID, and prepare the Lumen LMS ZIP file.

### Step 1: Configure Git Identity & Initialize `main`

```powershell
# Replace with your real name and Git email
git config --global user.name "Varun Srivastava"
git config --global user.email "your-real-email@example.com"

# Initialize repository directly on 'main' branch
git init -b main
```

### Step 2: Initial Base Commit on `main`

```powershell
git add .gitignore README.md
git commit -m "chore: initialize repository with gitignore and project documentation"
```

### Step 3: Feature Branch 1 — Backend API & Migrations

```powershell
git checkout -b feature/backend-api
git add backend/
git status   # Verify backend/.env and .venv are NOT listed!
git commit -m "feat(backend): add Django 6 REST API models, MySQL config, migrations, serializers, and views"

# Merge back to main using --no-ff so branch history is visible
git checkout main
git merge --no-ff feature/backend-api -m "merge: integrate backend REST API and MySQL migrations into main"
```

### Step 4: Feature Branch 2 — Separate Django Client & Fetch UI

```powershell
git checkout -b feature/client-ui
git add client/
git status   # Verify client/.env and .venv are NOT listed!
git commit -m "feat(client): add separate StudentManagementClient with HTML5, CSS3, and Fetch API integration"

git checkout main
git merge --no-ff feature/client-ui -m "merge: integrate separate Django client UI into main"
```

### Step 5: Feature Branch 3 — Postman Tests, Screenshots & Final Docs

```powershell
git checkout -b feature/testing-and-docs
git add postman/ screenshots/ README.md
git commit -m "docs(test): add Postman collection, environment, screenshots, and detailed README"

git checkout main
git merge --no-ff feature/testing-and-docs -m "merge: finalize Postman tests, screenshots, and documentation on main"
```

### Step 6: Push All Branches & `main` to Remote Repository

Create an empty repository on GitHub/GitLab (do **not** initialize with a README on GitHub), then run:

```powershell
git remote add origin https://github.com/<your-username>/<your-repo-name>.git
git push -u origin main
git push origin --all
```

### Step 7: Get Your Final Commit ID & Verify Clean Tree

```powershell
git log --oneline --graph --all
git rev-parse HEAD
```

Submit your **Git Repository URL** and the full **Final Commit ID** output by `git rev-parse HEAD`.

### Step 8: Create Single ZIP File for Lumen LMS Submission

Make sure `.env`, `.venv/`, `__pycache__/`, and `.git/` are excluded from the ZIP archive:

```powershell
# Run from the parent Desktop folder or create a clean staging copy
$src = "c:\Users\sriva\Desktop\Varun_Srivastava_Assignment4"
$stage = "$env:TEMP\Varun_Srivastava_Assignment4_Submission"
Remove-Item -Recurse -Force $stage -ErrorAction SilentlyContinue
robocopy $src $stage /E /XD .git .venv venv __pycache__ /XF .env *.pyc *.log | Out-Null
Compress-Archive -Path "$stage\*" -DestinationPath "c:\Users\sriva\Desktop\Varun_Srivastava_Assignment4.zip" -Force
Remove-Item -Recurse -Force $stage
```

Verify the ZIP contains `backend/`, `client/`, `postman/`, `screenshots/`, and `README.md` (with no `.env` or `.venv` folders), then upload `Varun_Srivastava_Assignment4.zip` to Lumen LMS before **Thursday, 3rd December at 9:00 AM**.
