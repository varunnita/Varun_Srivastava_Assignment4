from django.shortcuts import render


def dashboard(request):
    """Render the main administration dashboard screen."""
    return render(request, 'portal/dashboard.html', {'active_page': 'dashboard'})


def department_list(request):
    """Render the departments directory and management screen."""
    return render(request, 'portal/department_list.html', {'active_page': 'departments'})


def department_add(request):
    """Render the add-department form screen."""
    return render(
        request,
        'portal/department_form.html',
        {'active_page': 'departments', 'mode': 'create', 'department_id': None},
    )


def department_edit(request, dept_id):
    """Render the edit-department form screen."""
    return render(
        request,
        'portal/department_form.html',
        {'active_page': 'departments', 'mode': 'edit', 'department_id': dept_id},
    )


def student_list(request):
    """Render the students directory, search, and filter screen."""
    return render(request, 'portal/student_list.html', {'active_page': 'students'})


def student_register(request):
    """Render the student registration form screen."""
    return render(
        request,
        'portal/student_form.html',
        {'active_page': 'student_register', 'mode': 'create', 'student_id': None},
    )


def student_detail_edit(request, student_id):
    """Render the student profile view, edit, and department transfer screen."""
    return render(
        request,
        'portal/student_form.html',
        {'active_page': 'students', 'mode': 'edit', 'student_id': student_id},
    )
