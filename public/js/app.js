/* ============================================================================
   CWAAP Config Mapper – Front-end Logic (vanilla JS)
   ============================================================================ */
(function () {
  'use strict';

  const API = '';            // same origin

  /* ── State ── */
  let allFields      = [];   // { key, label, category }
  let selectedFields  = new Set();
  let expandedCats    = new Set();
  let searchTerm      = '';

  /* ── DOM refs ── */
  const $  = (sel) => document.querySelector(sel);
  const $$ = (sel) => [...document.querySelectorAll(sel)];

  /* ── Category icons ── */
  function catIcon(cat) {
    const map = {
      'Basic Info': '📋', 'Network': '🌐', 'Security': '🛡️',
      'SSL / TLS': '🔒', 'Settings': '⚙️', 'Advanced': '🔧'
    };
    return map[cat] || '📄';
  }

  /* ── Init ── */
  document.addEventListener('DOMContentLoaded', () => {
    fetchFields();
    attachListeners();
  });

  /* ── Fetch available fields from server ── */
  async function fetchFields() {
    try {
      const res = await fetch(API + '/api/fields');
      const data = await res.json();
      // server returns { fields: [...], categories: {...} }
      allFields = (data.fields || []).map(f => ({
        key: f.key,
        label: f.label,
        category: f.category
      }));
      // select all by default
      allFields.forEach(f => selectedFields.add(f.key));
      // expand all categories by default
      [...new Set(allFields.map(f => f.category))].forEach(c => expandedCats.add(c));
      renderFields();
    } catch (err) {
      console.error('Failed to load fields', err);
      const container = $('#field-categories');
      if (container) container.innerHTML = '<div style="padding:40px;text-align:center;color:#ee3124">Failed to load fields. Is the server running?</div>';
    }
  }

  /* ── Render field categories ── */
  function renderFields() {
    const container = $('#field-categories');
    if (!container) return;
    const lowerSearch = searchTerm.toLowerCase();

    // group by category (preserve order)
    const cats = {};
    allFields.forEach(f => {
      if (lowerSearch && !f.label.toLowerCase().includes(lowerSearch) && !f.key.toLowerCase().includes(lowerSearch)) return;
      if (!cats[f.category]) cats[f.category] = [];
      cats[f.category].push(f);
    });

    if (Object.keys(cats).length === 0) {
      container.innerHTML = '<div style="padding:40px;text-align:center;color:#555">No fields match your search.</div>';
      updateCounter();
      return;
    }

    let html = '';
    for (const [cat, fields] of Object.entries(cats)) {
      const expanded = expandedCats.has(cat);
      const checkedCount = fields.filter(f => selectedFields.has(f.key)).length;
      html += `
        <div class="field-category">
          <div class="category-header" data-cat="${cat}">
            <div class="category-left">
              <span class="expand-icon ${expanded ? 'expanded' : ''}">▶</span>
              <span class="category-icon">${catIcon(cat)}</span>
              <span class="category-name">${cat}</span>
            </div>
            <span class="category-count">${checkedCount}/${fields.length}</span>
          </div>
          ${expanded ? `
          <div class="category-fields">
            ${fields.map(f => `
              <label class="field-item">
                <span class="checkbox-wrapper">
                  <input type="checkbox" value="${f.key}" ${selectedFields.has(f.key) ? 'checked' : ''} data-field>
                  <span class="checkmark"></span>
                </span>
                <span class="field-label">${f.label}</span>
              </label>
            `).join('')}
          </div>` : ''}
        </div>`;
    }

    container.innerHTML = html;
    updateCounter();

    // show/hide search clear button
    const clearBtn = $('#search-clear');
    if (clearBtn) clearBtn.style.display = searchTerm ? 'block' : 'none';

    // category header clicks (expand / collapse)
    container.querySelectorAll('.category-header').forEach(el => {
      el.addEventListener('click', () => {
        const cat = el.dataset.cat;
        expandedCats.has(cat) ? expandedCats.delete(cat) : expandedCats.add(cat);
        renderFields();
      });
    });

    // checkbox change
    container.querySelectorAll('[data-field]').forEach(cb => {
      cb.addEventListener('change', () => {
        cb.checked ? selectedFields.add(cb.value) : selectedFields.delete(cb.value);
        updateCounter();
        // live update category count
        const catDiv = cb.closest('.field-category');
        if (catDiv) {
          const hdr = catDiv.querySelector('.category-count');
          const checkboxes = catDiv.querySelectorAll('[data-field]');
          const total = checkboxes.length;
          const checked = [...checkboxes].filter(c => c.checked).length;
          if (hdr) hdr.textContent = `${checked}/${total}`;
        }
      });
    });
  }

  function updateCounter() {
    const counter = $('#field-count');
    if (counter) counter.textContent = `${selectedFields.size} / ${allFields.length}`;
    const summaryVal = $('#summary-fields');
    if (summaryVal) summaryVal.textContent = selectedFields.size;
    const btnExport = $('#btn-export');
    const btnPreview = $('#btn-preview');
    if (btnExport) btnExport.disabled = selectedFields.size === 0;
    if (btnPreview) btnPreview.disabled = selectedFields.size === 0;
  }

  /* ── Attach event listeners ── */
  function attachListeners() {
    // search
    const searchInput = $('#field-search');
    if (searchInput) searchInput.addEventListener('input', (e) => { searchTerm = e.target.value; renderFields(); });
    const searchClear = $('#search-clear');
    if (searchClear) searchClear.addEventListener('click', () => { searchTerm = ''; if (searchInput) searchInput.value = ''; renderFields(); });

    // select / deselect all
    const btnAll = $('#btn-select-all');
    if (btnAll) btnAll.addEventListener('click', () => { allFields.forEach(f => selectedFields.add(f.key)); renderFields(); });
    const btnNone = $('#btn-deselect-all');
    if (btnNone) btnNone.addEventListener('click', () => { selectedFields.clear(); renderFields(); });

    // password visibility toggle
    const pwToggle = $('#pw-toggle');
    const pwInput = $('#password');
    if (pwToggle && pwInput) {
      pwToggle.addEventListener('click', () => {
        const isPassword = pwInput.type === 'password';
        pwInput.type = isPassword ? 'text' : 'password';
        pwToggle.textContent = isPassword ? '🙈' : '👁️';
      });
    }

    // export & preview
    const btnExport = $('#btn-export');
    if (btnExport) btnExport.addEventListener('click', handleExport);
    const btnPreview = $('#btn-preview');
    if (btnPreview) btnPreview.addEventListener('click', handlePreview);

    // close modal
    const modalClose = $('#modal-close');
    if (modalClose) modalClose.addEventListener('click', closePreview);
    const modal = $('#preview-modal');
    if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closePreview(); });
  }

  /* ── Credentials ── */
  function getCredentials() {
    return {
      username: ($('#username') || {}).value || '',
      password: ($('#password') || {}).value || '',
      tenantName: ($('#tenant') || {}).value || 'ALL',
      appNameFilter: ($('#app-filter') || {}).value || 'ALL'
    };
  }

  function validateCredentials() {
    const creds = getCredentials();
    if (!creds.username || !creds.password) {
      showStatus('error', 'Please enter your Cloud WAF username and password.');
      return null;
    }
    return creds;
  }

  /* ── Export CSV ── */
  async function handleExport() {
    const creds = validateCredentials();
    if (!creds) return;
    const fields = [...selectedFields];
    if (fields.length === 0) { showStatus('error', 'Select at least one field.'); return; }

    showStatus('loading', 'Connecting to Cloud WAF and exporting data…');
    disableActions(true);

    try {
      const res = await fetch(API + '/api/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...creds, selectedFields: fields })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Export failed' }));
        throw new Error(err.error || 'Export failed');
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `CWAAP_Config_${new Date().toISOString().slice(0,10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showStatus('success', 'CSV exported successfully!');
    } catch (err) {
      showStatus('error', err.message);
    } finally {
      disableActions(false);
    }
  }

  /* ── Preview ── */
  async function handlePreview() {
    const creds = validateCredentials();
    if (!creds) return;
    const fields = [...selectedFields];
    if (fields.length === 0) { showStatus('error', 'Select at least one field.'); return; }

    showStatus('loading', 'Fetching preview…');
    disableActions(true);

    try {
      const res = await fetch(API + '/api/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...creds, selectedFields: fields })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Preview failed' }));
        throw new Error(err.error || 'Preview failed');
      }

      const data = await res.json();
      renderPreview(data);
      showStatus('success', `Preview loaded – showing ${data.preview.length} of ${data.totalApps} applications.`);
    } catch (err) {
      showStatus('error', err.message);
    } finally {
      disableActions(false);
    }
  }

  function renderPreview(data) {
    const thead = $('#preview-thead');
    const tbody = $('#preview-tbody');
    if (!thead || !tbody) return;

    // data.headers = [{key, label}, ...], data.preview = [row, ...]
    const headers = data.headers || [];
    const rows = data.preview || [];

    thead.innerHTML = '<tr>' + headers.map(h => `<th>${escHtml(h.label || h.key)}</th>`).join('') + '</tr>';
    tbody.innerHTML = rows.map(row =>
      '<tr>' + headers.map(h => `<td title="${escHtml(String(row[h.key] ?? ''))}">${escHtml(String(row[h.key] ?? ''))}</td>`).join('') + '</tr>'
    ).join('');

    const modal = $('#preview-modal');
    if (modal) modal.style.display = 'flex';
  }

  function closePreview() {
    const modal = $('#preview-modal');
    if (modal) modal.style.display = 'none';
  }

  /* ── Status messages ── */
  function showStatus(type, msg) {
    const el = $('#status');
    if (!el) return;
    if (type === 'loading') {
      el.innerHTML = `<div class="progress-text"><span class="spinner"></span> ${escHtml(msg)}</div>`;
    } else {
      el.innerHTML = `<div class="status-message ${type}">${type === 'success' ? '✅' : '❌'} ${escHtml(msg)}</div>`;
      if (type === 'success') setTimeout(() => { el.innerHTML = ''; }, 6000);
    }
  }

  function disableActions(disabled) {
    const btnExport  = $('#btn-export');
    const btnPreview = $('#btn-preview');
    if (btnExport)  btnExport.disabled  = disabled;
    if (btnPreview) btnPreview.disabled = disabled;
  }

  function escHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
})();
