# StudentManagementProject (REST API Backend)

Independent Django 6.x + Django REST Framework backend backed by MySQL (`student_management_db`).

## Responsibilities
- Owns all database models (`departments.Department`, `students.Student`), constraints, migrations, and MySQL connection.
- Exposes RESTful JSON endpoints under `/api/` for departments, students, and dashboard summary statistics.
- Enforces all business, validation, uniqueness, and protective foreign-key rules on the server.
- Enables CORS for `StudentManagementClient` (`http://127.0.0.1:8001`).

## Quick Setup & Run

```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
# Edit .env with your MySQL username and password (never commit .env)
python manage.py makemigrations
python manage.py migrate
python manage.py test
python manage.py runserver 127.0.0.1:8000
```

## Key Endpoints
- `GET /api/` — API Root index
- `GET /api/dashboard/summary/` — Live KPI totals & department-wise breakdown
- `GET, POST /api/departments/` — List (supports `?search=` and `?is_active=`) / Create
- `GET, PUT, PATCH, DELETE /api/departments/{id}/` — Retrieve, Update, Protective Delete
- `GET /api/departments/{id}/students/` — List students in a department
- `GET, POST /api/students/` — List (supports `?search=`, `?department=`, `?status=`) / Create
- `GET, PUT, PATCH, DELETE /api/students/{id}/` — Retrieve, Update, Partial Transfer/Status Update, Delete
