/**
 * Dashboard screen controller - loads live KPI totals and department breakdown via Fetch API.
 */
(function () {
    'use strict';

    const { apiRequest, escapeHtml, renderStatusBadge, showPageAlert, hidePageAlert } = window.AppApi;

    async function loadDashboard() {
        const loadingEl = document.getElementById('dashboard-loading');
        const emptyEl = document.getElementById('dashboard-empty');
        const tableWrap = document.getElementById('dashboard-table-wrap');
        const tbody = document.getElementById('dashboard-breakdown-body');

        hidePageAlert();
        loadingEl.hidden = false;
        emptyEl.hidden = true;
        tableWrap.hidden = true;

        try {
            const summary = await apiRequest('/dashboard/summary/');

            document.getElementById('kpi-total-departments').textContent = summary.total_departments;
            document.getElementById('kpi-dept-split').textContent =
                `${summary.active_departments} Active / ${summary.inactive_departments} Inactive`;
            document.getElementById('kpi-total-students').textContent = summary.total_students;
            document.getElementById('kpi-active-students').textContent = summary.active_students;
            document.getElementById('kpi-inactive-students').textContent = summary.inactive_students;
            document.getElementById('kpi-graduated-badge').textContent =
                `${summary.graduated_students} Graduated`;

            const rows = summary.department_breakdown || [];
            if (rows.length === 0) {
                emptyEl.hidden = false;
                return;
            }

            tbody.innerHTML = rows
                .map(
                    (dept) => `
                    <tr>
                        <td><span class="code-chip">${escapeHtml(dept.department_code)}</span></td>
                        <td><strong>${escapeHtml(dept.department_name)}</strong></td>
                        <td>${renderStatusBadge(dept.is_active)}</td>
                        <td class="num-col"><strong>${escapeHtml(dept.student_count)}</strong></td>
                        <td class="num-col">${escapeHtml(dept.active_count)}</td>
                        <td class="num-col">${escapeHtml(dept.inactive_count)}</td>
                        <td class="num-col">${escapeHtml(dept.graduated_count)}</td>
                        <td class="actions-col">
                            <div class="table-actions">
                                <a href="/students/?department=${encodeURIComponent(dept.id)}" class="btn btn-secondary btn-sm">View Students</a>
                                <a href="/departments/${encodeURIComponent(dept.id)}/edit/" class="btn btn-secondary btn-sm">Edit</a>
                            </div>
                        </td>
                    </tr>
                `
                )
                .join('');

            tableWrap.hidden = false;
        } catch (err) {
            showPageAlert(err.message || 'Failed to load dashboard summary.', 'error');
        } finally {
            loadingEl.hidden = true;
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        loadDashboard();
        const refreshBtn = document.getElementById('refresh-dashboard-btn');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', loadDashboard);
        }
    });
})();
