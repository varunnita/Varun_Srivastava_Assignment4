/**
 * Centralized Fetch API client & shared UI helpers for StudentManagementClient.
 * Uses JavaScript Fetch API consistently for GET, POST, PUT, PATCH, and DELETE.
 */
(function (window) {
    'use strict';

    const apiBase = (document.body.dataset.apiBase || 'http://127.0.0.1:8000/api').replace(/\/+$/, '');

    function escapeHtml(value) {
        if (value === null || value === undefined) return '';
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function setApiStatus(isOnline) {
        const dot = document.getElementById('api-status-dot');
        if (!dot) return;
        dot.classList.remove('online', 'offline');
        dot.classList.add(isOnline ? 'online' : 'offline');
        dot.title = isOnline ? 'Connected to REST API' : 'Unable to reach REST API';
    }

    async function apiRequest(endpoint, options = {}) {
        const url = `${apiBase}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
        const fetchOptions = {
            method: options.method || 'GET',
            headers: {
                'Accept': 'application/json',
                ...(options.body ? { 'Content-Type': 'application/json' } : {}),
                ...(options.headers || {}),
            },
        };

        if (options.body !== undefined) {
            fetchOptions.body = typeof options.body === 'string'
                ? options.body
                : JSON.stringify(options.body);
        }

        let response;
        try {
            response = await fetch(url, fetchOptions);
        } catch (networkErr) {
            setApiStatus(false);
            const err = new Error(
                'Unable to reach the backend REST API. Ensure StudentManagementProject is running at ' + apiBase
            );
            err.isNetworkError = true;
            throw err;
        }

        setApiStatus(true);

        if (response.status === 204) {
            return null;
        }

        let data = null;
        const contentType = response.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
            try {
                data = await response.json();
            } catch (_) {
                data = null;
            }
        } else {
            const text = await response.text();
            data = text ? { detail: text } : null;
        }

        if (!response.ok) {
            const message =
                (data && (data.detail || data.non_field_errors?.[0])) ||
                `Request failed with status ${response.status}.`;
            const err = new Error(message);
            err.status = response.status;
            err.data = data;
            throw err;
        }

        return data;
    }

    function showToast(message, type = 'success') {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;
        container.appendChild(toast);

        setTimeout(() => {
            toast.remove();
        }, 4200);
    }

    function showPageAlert(message, type = 'error') {
        const banner = document.getElementById('page-alert');
        if (!banner) return;
        banner.className = `alert-banner alert-${type}`;
        banner.textContent = '';

        const textSpan = document.createElement('span');
        textSpan.textContent = message;
        banner.appendChild(textSpan);

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'icon-btn';
        closeBtn.setAttribute('aria-label', 'Dismiss message');
        closeBtn.innerHTML = '&times;';
        closeBtn.addEventListener('click', () => {
            banner.hidden = true;
        });
        banner.appendChild(closeBtn);
        banner.hidden = false;
    }

    function hidePageAlert() {
        const banner = document.getElementById('page-alert');
        if (banner) {
            banner.hidden = true;
            banner.textContent = '';
        }
    }

    function clearFormErrors(form) {
        if (!form) return;
        form.querySelectorAll('.field-error').forEach((el) => {
            el.textContent = '';
        });
        form.querySelectorAll('.is-invalid').forEach((el) => {
            el.classList.remove('is-invalid');
        });
    }

    function setFieldError(form, fieldName, message) {
        if (!form) return;
        const input = form.querySelector(`[name="${fieldName}"]`);
        const errEl = form.querySelector(`[data-error-for="${fieldName}"]`);
        if (input) input.classList.add('is-invalid');
        if (errEl) errEl.textContent = message;
    }

    function displayBackendErrors(form, errData) {
        if (!errData || typeof errData !== 'object') {
            showPageAlert('Validation failed. Please check the form fields.', 'error');
            return;
        }
        let hasFieldErrors = false;
        Object.entries(errData).forEach(([field, messages]) => {
            const msgText = Array.isArray(messages) ? messages.join(' ') : String(messages);
            if (field === 'detail' || field === 'non_field_errors') {
                showPageAlert(msgText, 'error');
            } else {
                const errEl = form && form.querySelector(`[data-error-for="${field}"]`);
                if (errEl) {
                    setFieldError(form, field, msgText);
                    hasFieldErrors = true;
                } else {
                    showPageAlert(`${field}: ${msgText}`, 'error');
                }
            }
        });
        if (hasFieldErrors) {
            showPageAlert('Please fix the highlighted validation errors below.', 'error');
        }
    }

    function setButtonLoading(btn, isLoading, loadingText = 'Saving...') {
        if (!btn) return;
        if (isLoading) {
            btn.dataset.originalText = btn.textContent;
            btn.textContent = loadingText;
            btn.disabled = true;
        } else {
            btn.textContent = btn.dataset.originalText || btn.textContent;
            btn.disabled = false;
        }
    }

    function renderStatusBadge(statusValue) {
        const normalized = String(statusValue || '').toLowerCase();
        if (normalized === 'active' || statusValue === true) {
            return '<span class="badge badge-active">Active</span>';
        }
        if (normalized === 'graduated') {
            return '<span class="badge badge-graduated">Graduated</span>';
        }
        return '<span class="badge badge-inactive">Inactive</span>';
    }

    function openConfirmModal({ title, message, confirmLabel = 'Delete', onConfirm }) {
        const modal = document.getElementById('confirm-modal');
        const titleEl = document.getElementById('confirm-modal-title');
        const msgEl = document.getElementById('confirm-modal-message');
        const confirmBtn = document.getElementById('confirm-modal-confirm');
        const cancelBtn = document.getElementById('confirm-modal-cancel');
        const closeBtn = document.getElementById('confirm-modal-close');
        if (!modal) return;

        titleEl.textContent = title || 'Confirm Action';
        msgEl.textContent = message || 'Are you sure you want to proceed?';
        confirmBtn.textContent = confirmLabel;
        confirmBtn.disabled = false;
        modal.hidden = false;

        const cleanup = () => {
            modal.hidden = true;
            confirmBtn.replaceWith(confirmBtn.cloneNode(true));
            cancelBtn.replaceWith(cancelBtn.cloneNode(true));
            closeBtn.replaceWith(closeBtn.cloneNode(true));
        };

        confirmBtn.addEventListener('click', async () => {
            setButtonLoading(confirmBtn, true, 'Working...');
            try {
                await onConfirm();
                cleanup();
            } catch (_) {
                cleanup();
            }
        });
        cancelBtn.addEventListener('click', cleanup);
        closeBtn.addEventListener('click', cleanup);
    }

    // Mobile sidebar navigation drawer
    document.addEventListener('DOMContentLoaded', () => {
        const sidebar = document.getElementById('app-sidebar');
        const backdrop = document.getElementById('sidebar-backdrop');
        const toggleBtn = document.getElementById('sidebar-toggle-btn');
        const closeBtn = document.getElementById('sidebar-close-btn');

        function closeSidebar() {
            if (sidebar) sidebar.classList.remove('open');
            if (backdrop) backdrop.hidden = true;
        }

        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => {
                if (sidebar) sidebar.classList.add('open');
                if (backdrop) backdrop.hidden = false;
            });
        }
        if (closeBtn) closeBtn.addEventListener('click', closeSidebar);
        if (backdrop) backdrop.addEventListener('click', closeSidebar);
    });

    window.AppApi = {
        apiBase,
        apiRequest,
        escapeHtml,
        showToast,
        showPageAlert,
        hidePageAlert,
        clearFormErrors,
        setFieldError,
        displayBackendErrors,
        setButtonLoading,
        renderStatusBadge,
        openConfirmModal,
    };
})(window);
