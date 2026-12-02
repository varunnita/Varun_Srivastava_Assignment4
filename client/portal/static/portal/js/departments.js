/**
 * Department List & Add/Edit Department screen controllers using Fetch API.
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

    /* ---------------- Department List Screen ---------------- */
    function initDepartmentList() {
        const filterForm = document.getElementById('department-filter-form');
        const searchInput = document.getElementById('dept-search-input');
        const statusSelect = document.getElementById('dept-status-filter');
        const resetBtn = document.getElementById('dept-reset-btn');
        const loadingEl = document.getElementById('dept-loading');
        const emptyEl = document.getElementById('dept-empty');
        const tableWrap = document.getElementById('dept-table-wrap');
        const tbody = document.getElementById('department-table-body');

        const viewModal = document.getElementById('dept-view-modal');
        const viewClose = document.getElementById('dept-view-close');
        const viewDone = document.getElementById('dept-view-done');

        function closeViewModal() {
            if (viewModal) viewModal.hidden = true;
        }

        if (viewClose) viewClose.addEventListener('click', closeViewModal);
        if (viewDone) viewDone.addEventListener('click', closeViewModal);

        async function fetchDepartments() {
            hidePageAlert();
            loadingEl.hidden = false;
            emptyEl.hidden = true;
            tableWrap.hidden = true;

            const params = new URLSearchParams();
            const q = searchInput.value.trim();
            const active = statusSelect.value;
            if (q) params.set('search', q);
            if (active) params.set('is_active', active);

            const queryStr = params.toString() ? `?${params.toString()}` : '';

            try {
                const departments = await apiRequest(`/departments/${queryStr}`);
                if (!departments || departments.length === 0) {
                    emptyEl.hidden = false;
                    return;
                }

                tbody.innerHTML = departments
                    .map(
                        (dept) => `
                        <tr>
                            <td><span class="code-chip">${escapeHtml(dept.department_code)}</span></td>
                            <td><strong>${escapeHtml(dept.department_name)}</strong></td>
                            <td>${escapeHtml(dept.hod_name)}</td>
                            <td>${escapeHtml(dept.email)}</td>
                            <td>${escapeHtml(dept.contact_number)}</td>
                            <td class="num-col">
                                <a href="/students/?department=${encodeURIComponent(dept.id)}" class="count-link" title="View students in this department">
                                    ${escapeHtml(dept.student_count)}
                                </a>
                            </td>
                            <td>${renderStatusBadge(dept.is_active)}</td>
                            <td class="actions-col">
                                <div class="table-actions">
                                    <button type="button" class="btn btn-secondary btn-sm" data-action="view" data-id="${escapeHtml(dept.id)}">View</button>
                                    <a href="/departments/${encodeURIComponent(dept.id)}/edit/" class="btn btn-secondary btn-sm">Edit</a>
                                    <button type="button" class="btn btn-ghost-danger btn-sm" data-action="delete" data-id="${escapeHtml(dept.id)}" data-name="${escapeHtml(dept.department_name)}">Delete</button>
                                </div>
                            </td>
                        </tr>
                    `
                    )
                    .join('');

                tableWrap.hidden = false;
            } catch (err) {
                showPageAlert(err.message || 'Failed to load departments.', 'error');
            } finally {
                loadingEl.hidden = true;
            }
        }

        async function openDepartmentView(deptId) {
            const detailsEl = document.getElementById('dept-view-details');
            const titleEl = document.getElementById('dept-view-title');
            const subtitleEl = document.getElementById('dept-view-subtitle');
            const editLink = document.getElementById('dept-view-edit-link');
            const filterLink = document.getElementById('dept-view-filter-link');
            const stuLoading = document.getElementById('dept-students-loading');
            const stuEmpty = document.getElementById('dept-students-empty');
            const stuWrap = document.getElementById('dept-students-table-wrap');
            const stuBody = document.getElementById('dept-students-body');

            detailsEl.innerHTML = '';
            stuBody.innerHTML = '';
            stuLoading.hidden = false;
            stuEmpty.hidden = true;
            stuWrap.hidden = true;
            viewModal.hidden = false;

            try {
                const [dept, students] = await Promise.all([
                    apiRequest(`/departments/${deptId}/`),
                    apiRequest(`/departments/${deptId}/students/`),
                ]);

                titleEl.textContent = dept.department_name;
                subtitleEl.textContent = `Code: ${dept.department_code} • Established ${dept.established_date}`;
                editLink.href = `/departments/${dept.id}/edit/`;
                filterLink.href = `/students/?department=${dept.id}`;

                detailsEl.innerHTML = `
                    <div>
                        <div class="detail-item-label">Head of Department</div>
                        <div class="detail-item-value">${escapeHtml(dept.hod_name)}</div>
                    </div>
                    <div>
                        <div class="detail-item-label">Status</div>
                        <div class="detail-item-value">${renderStatusBadge(dept.is_active)}</div>
                    </div>
                    <div>
                        <div class="detail-item-label">Email</div>
                        <div class="detail-item-value">${escapeHtml(dept.email)}</div>
                    </div>
                    <div>
                        <div class="detail-item-label">Contact Number</div>
                        <div class="detail-item-value">${escapeHtml(dept.contact_number)}</div>
                    </div>
                    <div style="grid-column: 1 / -1;">
                        <div class="detail-item-label">Description</div>
                        <div class="detail-item-value">${escapeHtml(dept.description || 'No description provided.')}</div>
                    </div>
                `;

                if (!students || students.length === 0) {
                    stuEmpty.hidden = false;
                } else {
                    stuBody.innerHTML = students
                        .map(
                            (stu) => `
                            <tr>
                                <td><span class="code-chip">${escapeHtml(stu.roll_number)}</span></td>
                                <td>${escapeHtml(stu.full_name)}</td>
                                <td>${escapeHtml(stu.course_name)}</td>
                                <td>${renderStatusBadge(stu.student_status)}</td>
                                <td class="actions-col">
                                    <a href="/students/${encodeURIComponent(stu.id)}/" class="btn btn-secondary btn-sm">Profile</a>
                                </td>
                            </tr>
                        `
                        )
                        .join('');
                    stuWrap.hidden = false;
                }
            } catch (err) {
                closeViewModal();
                showPageAlert(err.message || 'Could not load department details.', 'error');
            } finally {
                stuLoading.hidden = true;
            }
        }

        function handleDeleteDepartment(deptId, deptName) {
            openConfirmModal({
                title: 'Delete Department',
                message: `Are you sure you want to delete "${deptName}"? Departments with linked students cannot be deleted.`,
                confirmLabel: 'Delete Department',
                onConfirm: async () => {
                    try {
                        await apiRequest(`/departments/${deptId}/`, { method: 'DELETE' });
                        showToast(`Department "${deptName}" deleted successfully.`, 'success');
                        await fetchDepartments();
                    } catch (err) {
                        showPageAlert(err.message || 'Unable to delete department.', 'error');
                        showToast(err.message || 'Delete blocked.', 'error');
                    }
                },
            });
        }

        tbody.addEventListener('click', (event) => {
            const btn = event.target.closest('button[data-action]');
            if (!btn) return;
            const action = btn.dataset.action;
            const id = btn.dataset.id;
            if (action === 'view') {
                openDepartmentView(id);
            } else if (action === 'delete') {
                handleDeleteDepartment(id, btn.dataset.name || 'this department');
            }
        });

        filterForm.addEventListener('submit', (event) => {
            event.preventDefault();
            fetchDepartments();
        });

        statusSelect.addEventListener('change', fetchDepartments);

        resetBtn.addEventListener('click', () => {
            searchInput.value = '';
            statusSelect.value = '';
            fetchDepartments();
        });

        fetchDepartments();
    }

    /* ---------------- Add / Edit Department Screen ---------------- */
    function initDepartmentForm(container) {
        const mode = container.dataset.mode;
        const deptId = container.dataset.departmentId;
        const form = document.getElementById('department-form');
        const loadingEl = document.getElementById('dept-form-loading');
        const submitBtn = document.getElementById('dept-submit-btn');

        async function loadExistingDepartment() {
            try {
                const dept = await apiRequest(`/departments/${deptId}/`);
                form.department_name.value = dept.department_name || '';
                form.department_code.value = dept.department_code || '';
                form.established_date.value = dept.established_date || '';
                form.is_active.checked = Boolean(dept.is_active);
                form.hod_name.value = dept.hod_name || '';
                form.email.value = dept.email || '';
                form.contact_number.value = dept.contact_number || '';
                form.description.value = dept.description || '';
                form.hidden = false;
            } catch (err) {
                showPageAlert(err.message || 'Department record could not be loaded.', 'error');
            } finally {
                loadingEl.hidden = true;
            }
        }

        function validateClientSide() {
            clearFormErrors(form);
            hidePageAlert();
            let valid = true;

            const name = form.department_name.value.trim();
            const code = form.department_code.value.trim().toUpperCase();
            const hod = form.hod_name.value.trim();
            const email = form.email.value.trim();
            const phone = form.contact_number.value.trim();
            const estDate = form.established_date.value;

            if (!name) {
                setFieldError(form, 'department_name', 'Department name is required.');
                valid = false;
            }
            if (!code || code.length > 10) {
                setFieldError(form, 'department_code', 'Department code is required (max 10 chars).');
                valid = false;
            }
            if (!hod) {
                setFieldError(form, 'hod_name', 'HOD name is required.');
                valid = false;
            }
            if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                setFieldError(form, 'email', 'Enter a valid email address.');
                valid = false;
            }
            if (!/^\d{10}$/.test(phone)) {
                setFieldError(form, 'contact_number', 'Contact number must be exactly 10 digits.');
                valid = false;
            }
            if (!estDate) {
                setFieldError(form, 'established_date', 'Established date is required.');
                valid = false;
            }

            if (!valid) {
                showPageAlert('Please fix the validation errors before submitting.', 'error');
            }
            return valid;
        }

        form.addEventListener('submit', async (event) => {
            event.preventDefault();
            if (!validateClientSide()) return;

            const payload = {
                department_name: form.department_name.value.trim(),
                department_code: form.department_code.value.trim().toUpperCase(),
                hod_name: form.hod_name.value.trim(),
                email: form.email.value.trim(),
                contact_number: form.contact_number.value.trim(),
                established_date: form.established_date.value,
                is_active: form.is_active.checked,
                description: form.description.value.trim(),
            };

            setButtonLoading(submitBtn, true, mode === 'edit' ? 'Saving...' : 'Creating...');

            try {
                if (mode === 'edit') {
                    await apiRequest(`/departments/${deptId}/`, {
                        method: 'PUT',
                        body: payload,
                    });
                    showToast('Department updated successfully!', 'success');
                } else {
                    await apiRequest('/departments/', {
                        method: 'POST',
                        body: payload,
                    });
                    showToast('Department created successfully!', 'success');
                }
                setTimeout(() => {
                    window.location.href = '/departments/';
                }, 450);
            } catch (err) {
                if (err.data) {
                    displayBackendErrors(form, err.data);
                } else {
                    showPageAlert(err.message || 'Failed to save department.', 'error');
                }
            } finally {
                setButtonLoading(submitBtn, false);
            }
        });

        if (mode === 'edit' && deptId) {
            loadExistingDepartment();
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        const listEl = document.querySelector('[data-screen="department-list"]');
        if (listEl) initDepartmentList();

        const formEl = document.querySelector('[data-screen="department-form"]');
        if (formEl) initDepartmentForm(formEl);
    });
})();
