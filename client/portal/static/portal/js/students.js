/**
 * Student List, Registration, and Profile/Edit screen controllers using Fetch API.
 */
(function () {
    'use strict';

    const {
        apiRequest,
        escapeHtml,
        renderStatusBadge,
        showToast,
        showPageAlert,
        hidePageAlert,
        clearFormErrors,
        setFieldError,
        displayBackendErrors,
        setButtonLoading,
        openConfirmModal,
    } = window.AppApi;

    /* ---------------- Student List Screen ---------------- */
    function initStudentList() {
        const filterForm = document.getElementById('student-filter-form');
        const searchInput = document.getElementById('student-search-input');
        const deptFilter = document.getElementById('student-dept-filter');
        const statusFilter = document.getElementById('student-status-filter');
        const resetBtn = document.getElementById('student-reset-btn');
        const loadingEl = document.getElementById('student-loading');
        const emptyEl = document.getElementById('student-empty');
        const tableWrap = document.getElementById('student-table-wrap');
        const tbody = document.getElementById('student-table-body');

        const initialParams = new URLSearchParams(window.location.search);
        const initialDept = initialParams.get('department') || '';
        const initialStatus = initialParams.get('status') || '';
        if (initialStatus) statusFilter.value = initialStatus;

        async function loadDepartmentFilterOptions() {
            try {
                const departments = await apiRequest('/departments/');
                deptFilter.innerHTML = '<option value="">All Departments</option>';
                departments.forEach((dept) => {
                    const opt = document.createElement('option');
                    opt.value = dept.id;
                    opt.textContent = dept.is_active
                        ? `${dept.department_code} - ${dept.department_name}`
                        : `${dept.department_code} - ${dept.department_name} (Inactive)`;
                    deptFilter.appendChild(opt);
                });
                if (initialDept) {
                    deptFilter.value = initialDept;
                }
            } catch (err) {
                showPageAlert(err.message || 'Unable to load department filter options.', 'error');
            }
        }

        async function fetchStudents() {
            hidePageAlert();
            loadingEl.hidden = false;
            emptyEl.hidden = true;
            tableWrap.hidden = true;

            const params = new URLSearchParams();
            const q = searchInput.value.trim();
            const dept = deptFilter.value;
            const st = statusFilter.value;
            if (q) params.set('search', q);
            if (dept) params.set('department', dept);
            if (st) params.set('status', st);

            const queryStr = params.toString() ? `?${params.toString()}` : '';

            try {
                const students = await apiRequest(`/students/${queryStr}`);
                if (!students || students.length === 0) {
                    emptyEl.hidden = false;
                    return;
                }

                tbody.innerHTML = students
                    .map((stu) => {
                        const deptTag = stu.department_is_active
                            ? ''
                            : ' <span class="kpi-pill kpi-pill-inactive">Dept Inactive</span>';
                        return `
                        <tr>
                            <td><span class="code-chip">${escapeHtml(stu.roll_number)}</span></td>
                            <td><strong>${escapeHtml(stu.full_name)}</strong></td>
                            <td>${escapeHtml(stu.email)}</td>
                            <td>${escapeHtml(stu.phone_number)}</td>
                            <td>${escapeHtml(stu.department_code)} &ndash; ${escapeHtml(stu.department_name)}${deptTag}</td>
                            <td>${escapeHtml(stu.course_name)}</td>
                            <td class="num-col">${escapeHtml(stu.percentage)}%</td>
                            <td>${escapeHtml(stu.admission_date)}</td>
                            <td>${renderStatusBadge(stu.student_status)}</td>
                            <td class="actions-col">
                                <div class="table-actions">
                                    <a href="/students/${encodeURIComponent(stu.id)}/" class="btn btn-secondary btn-sm">View / Edit</a>
                                    <button type="button" class="btn btn-ghost-danger btn-sm" data-action="delete" data-id="${escapeHtml(stu.id)}" data-name="${escapeHtml(stu.full_name)}">Delete</button>
                                </div>
                            </td>
                        </tr>`;
                    })
                    .join('');

                tableWrap.hidden = false;
            } catch (err) {
                showPageAlert(err.message || 'Failed to load students.', 'error');
            } finally {
                loadingEl.hidden = true;
            }
        }

        tbody.addEventListener('click', (event) => {
            const btn = event.target.closest('button[data-action="delete"]');
            if (!btn) return;
            const id = btn.dataset.id;
            const name = btn.dataset.name || 'this student';
            openConfirmModal({
                title: 'Delete Student',
                message: `Are you sure you want to permanently remove "${name}"?`,
                confirmLabel: 'Delete Student',
                onConfirm: async () => {
                    try {
                        await apiRequest(`/students/${id}/`, { method: 'DELETE' });
                        showToast(`Student "${name}" deleted successfully.`, 'success');
                        await fetchStudents();
                    } catch (err) {
                        showPageAlert(err.message || 'Unable to delete student.', 'error');
                    }
                },
            });
        });

        filterForm.addEventListener('submit', (event) => {
            event.preventDefault();
            fetchStudents();
        });

        deptFilter.addEventListener('change', fetchStudents);
        statusFilter.addEventListener('change', fetchStudents);

        resetBtn.addEventListener('click', () => {
            searchInput.value = '';
            deptFilter.value = '';
            statusFilter.value = '';
            window.history.replaceState({}, '', '/students/');
            fetchStudents();
        });

        loadDepartmentFilterOptions().then(fetchStudents);
    }

    /* ---------------- Student Registration & Profile/Edit Screen ---------------- */
    function initStudentForm(container) {
        const mode = container.dataset.mode;
        const studentId = container.dataset.studentId;
        const form = document.getElementById('student-form');
        const loadingEl = document.getElementById('student-form-loading');
        const submitBtn = document.getElementById('student-submit-btn');
        const deptSelect = document.getElementById('department');
        const inactiveWarning = document.getElementById('inactive-dept-warning');

        function populateActiveDepartmentDropdown(selectEl, activeDepts, currentStudent) {
            selectEl.innerHTML = '';
            if (selectEl === deptSelect) {
                const placeholder = document.createElement('option');
                placeholder.value = '';
                placeholder.textContent =
                    activeDepts.length > 0
                        ? 'Select an active department'
                        : 'No active departments available';
                selectEl.appendChild(placeholder);
            }

            if (currentStudent && currentStudent.department_is_active === false) {
                const currentOpt = document.createElement('option');
                currentOpt.value = currentStudent.department;
                currentOpt.textContent = `${currentStudent.department_code} - ${currentStudent.department_name} (Inactive - Current)`;
                selectEl.appendChild(currentOpt);
            }

            activeDepts.forEach((dept) => {
                const opt = document.createElement('option');
                opt.value = dept.id;
                opt.textContent = `${dept.department_code} - ${dept.department_name}`;
                selectEl.appendChild(opt);
            });
        }

        function updateProfileSummary(stu) {
            const summary = document.getElementById('student-profile-summary');
            if (!summary) return;

            const initials = `${(stu.first_name || 'S')[0]}${(stu.last_name || 'T')[0]}`.toUpperCase();
            document.getElementById('profile-avatar').textContent = initials;
            document.getElementById('profile-full-name').textContent = stu.full_name;
            document.getElementById('profile-status-badge').outerHTML =
                `<span id="profile-status-badge">${renderStatusBadge(stu.student_status)}</span>`;
            document.getElementById('profile-meta').textContent =
                `Roll No: ${stu.roll_number} • ${stu.department_code} (${stu.department_name}) • ${stu.course_name} • ${stu.percentage}%`;
            summary.hidden = false;
        }

        async function loadFormData() {
            try {
                if (mode === 'edit' && studentId) {
                    const [activeDepts, student] = await Promise.all([
                        apiRequest('/departments/?is_active=true'),
                        apiRequest(`/students/${studentId}/`),
                    ]);

                    populateActiveDepartmentDropdown(deptSelect, activeDepts, student);

                    const quickDept = document.getElementById('quick-department');
                    const quickStatus = document.getElementById('quick-status');
                    if (quickDept) {
                        populateActiveDepartmentDropdown(quickDept, activeDepts, student);
                        quickDept.value = String(student.department);
                    }
                    if (quickStatus) {
                        quickStatus.value = student.student_status;
                    }

                    if (student.department_is_active === false && inactiveWarning) {
                        inactiveWarning.textContent =
                            `Notice: "${student.department_name} (${student.department_code})" is currently Inactive. ` +
                            'You may update this student’s details while keeping their current assignment, or transfer them to an active department below.';
                        inactiveWarning.hidden = false;
                    }

                    form.roll_number.value = student.roll_number || '';
                    form.gender.value = student.gender || '';
                    form.first_name.value = student.first_name || '';
                    form.last_name.value = student.last_name || '';
                    form.date_of_birth.value = student.date_of_birth || '';
                    form.email.value = student.email || '';
                    form.phone_number.value = student.phone_number || '';
                    form.address.value = student.address || '';
                    form.department.value = String(student.department || '');
                    form.course_name.value = student.course_name || '';
                    form.admission_date.value = student.admission_date || '';
                    form.percentage.value = student.percentage || '';
                    form.student_status.value = student.student_status || 'Active';

                    updateProfileSummary(student);
                    form.hidden = false;
                } else {
                    const activeDepts = await apiRequest('/departments/?is_active=true');
                    populateActiveDepartmentDropdown(deptSelect, activeDepts, null);
                    if (activeDepts.length === 0) {
                        showPageAlert(
                            'No active departments exist yet. Create or activate a department before registering a student.',
                            'warning'
                        );
                    }
                    form.hidden = false;
                }
            } catch (err) {
                showPageAlert(err.message || 'Unable to load required student data.', 'error');
            } finally {
                loadingEl.hidden = true;
            }
        }

        function validateClientSide() {
            clearFormErrors(form);
            hidePageAlert();
            let valid = true;

            const requiredFields = [
                'roll_number',
                'gender',
                'first_name',
                'last_name',
                'date_of_birth',
                'email',
                'phone_number',
                'address',
                'department',
                'course_name',
                'admission_date',
                'percentage',
                'student_status',
            ];

            requiredFields.forEach((name) => {
                if (!String(form[name].value || '').trim()) {
                    setFieldError(form, name, 'This field is required.');
                    valid = false;
                }
            });

            const email = form.email.value.trim();
            if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                setFieldError(form, 'email', 'Enter a valid email address.');
                valid = false;
            }

            const phone = form.phone_number.value.trim();
            if (phone && !/^\d{10}$/.test(phone)) {
                setFieldError(form, 'phone_number', 'Phone number must be exactly 10 digits.');
                valid = false;
            }

            const pctStr = form.percentage.value.trim();
            if (pctStr !== '') {
                const pct = Number(pctStr);
                if (Number.isNaN(pct) || pct < 0 || pct > 100) {
                    setFieldError(form, 'percentage', 'Percentage must be between 0 and 100.');
                    valid = false;
                }
            }

            if (!valid) {
                showPageAlert('Please fix the highlighted fields before submitting.', 'error');
            }
            return valid;
        }

        form.addEventListener('submit', async (event) => {
            event.preventDefault();
            if (!validateClientSide()) return;

            const payload = {
                roll_number: form.roll_number.value.trim().toUpperCase(),
                first_name: form.first_name.value.trim(),
                last_name: form.last_name.value.trim(),
                email: form.email.value.trim(),
                phone_number: form.phone_number.value.trim(),
                date_of_birth: form.date_of_birth.value,
                gender: form.gender.value,
                address: form.address.value.trim(),
                admission_date: form.admission_date.value,
                course_name: form.course_name.value.trim(),
                percentage: form.percentage.value.trim(),
                student_status: form.student_status.value,
                department: Number(form.department.value),
            };

            setButtonLoading(submitBtn, true, mode === 'edit' ? 'Saving...' : 'Registering...');

            try {
                if (mode === 'edit') {
                    const updated = await apiRequest(`/students/${studentId}/`, {
                        method: 'PUT',
                        body: payload,
                    });
                    updateProfileSummary(updated);
                    showToast('Student profile updated successfully!', 'success');
                } else {
                    await apiRequest('/students/', {
                        method: 'POST',
                        body: payload,
                    });
                    showToast('Student registered successfully!', 'success');
                }
                setTimeout(() => {
                    window.location.href = '/students/';
                }, 450);
            } catch (err) {
                if (err.data) {
                    displayBackendErrors(form, err.data);
                } else {
                    showPageAlert(err.message || 'Failed to save student record.', 'error');
                }
            } finally {
                setButtonLoading(submitBtn, false);
            }
        });

        const quickPatchBtn = document.getElementById('quick-patch-btn');
        if (quickPatchBtn && mode === 'edit' && studentId) {
            quickPatchBtn.addEventListener('click', async () => {
                hidePageAlert();
                clearFormErrors(form);
                const quickDept = document.getElementById('quick-department');
                const quickStatus = document.getElementById('quick-status');
                const patchPayload = {
                    department: Number(quickDept.value),
                    student_status: quickStatus.value,
                };

                setButtonLoading(quickPatchBtn, true, 'Updating...');
                try {
                    const updated = await apiRequest(`/students/${studentId}/`, {
                        method: 'PATCH',
                        body: patchPayload,
                    });
                    form.department.value = String(updated.department);
                    form.student_status.value = updated.student_status;
                    if (updated.department_is_active && inactiveWarning) {
                        inactiveWarning.hidden = true;
                    }
                    updateProfileSummary(updated);
                    showToast('Student department/status updated via PATCH!', 'success');
                } catch (err) {
                    if (err.data) {
                        displayBackendErrors(form, err.data);
                    } else {
                        showPageAlert(err.message || 'Quick update failed.', 'error');
                    }
                } finally {
                    setButtonLoading(quickPatchBtn, false);
                }
            });
        }

        loadFormData();
    }

    document.addEventListener('DOMContentLoaded', () => {
        const listEl = document.querySelector('[data-screen="student-list"]');
        if (listEl) initStudentList();

        const formEl = document.querySelector('[data-screen="student-form"]');
        if (formEl) initStudentForm(formEl);
    });
})();
