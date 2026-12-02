# StudentManagementClient (Separate Django UI Client)

Independent Django 6.x UI client project serving semantic HTML5 templates, external CSS3, and JavaScript Fetch API modules.

## Architecture Constraints
- **Zero models & zero database connection** (`DATABASES = {}` in `StudentManagementClient/settings.py`).
- Never imports backend models or connects directly to MySQL.
- Communicates with `StudentManagementProject` exclusively via **JavaScript Fetch API** (`portal/static/portal/js/api.js`).

## Quick Setup & Run

```powershell
cd client
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python manage.py check
python manage.py runserver 127.0.0.1:8001
```

Open `http://127.0.0.1:8001/` in your browser while the backend API is running on `http://127.0.0.1:8000/`.

## Screens
- `/` — Administration Dashboard
- `/departments/` — Department Directory, Search, Filter, View Modal & Protective Delete
- `/departments/add/` and `/departments/<id>/edit/` — Add / Edit Department Form
- `/students/` — Student Directory, Search, Department & Status Filters
- `/students/register/` — Student Registration (active departments dropdown)
- `/students/<id>/` — Student Profile, Edit, Quick PATCH Transfer & Inactive-Department Handling
