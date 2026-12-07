const API_BASE = '/api/internships';

const state = {
  page: 1,
  limit: 6,
  search: '',
  domain: '',
  mode: '',
  selectedInternship: null,
  lastFocusedElement: null,
};

const els = {
  searchInput: document.getElementById('search-input'),
  domainFilter: document.getElementById('domain-filter'),
  modeFilter: document.getElementById('mode-filter'),
  clearBtn: document.getElementById('clear-filters-btn'),
  resultsSummary: document.getElementById('results-summary'),
  stateBanner: document.getElementById('state-banner'),
  grid: document.getElementById('internship-grid'),
  paginationNav: document.getElementById('pagination-nav'),
  prevPageBtn: document.getElementById('prev-page-btn'),
  nextPageBtn: document.getElementById('next-page-btn'),
  pageIndicator: document.getElementById('page-indicator'),
  modal: document.getElementById('detail-modal'),
  modalPanel: document.querySelector('.modal-panel'),
  modalId: document.getElementById('modal-id'),
  modalTitle: document.getElementById('modal-title'),
  modalBody: document.getElementById('modal-body'),
  closeModalBtn: document.getElementById('close-modal-btn'),
  applyClosedNotice: document.getElementById('apply-closed-notice'),
  applyForm: document.getElementById('apply-form'),
  applicantName: document.getElementById('applicant-name'),
  applicantEmail: document.getElementById('applicant-email'),
  formFeedback: document.getElementById('form-feedback'),
  submitAppBtn: document.getElementById('submit-app-btn'),
};

function showBanner(message, { showRetry = false } = {}) {
  els.stateBanner.innerHTML = '';
  const p = document.createElement('p');
  p.textContent = message;
  els.stateBanner.appendChild(p);

  if (showRetry) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-primary';
    btn.textContent = 'Retry';
    btn.addEventListener('click', () => fetchInternships());
    els.stateBanner.appendChild(btn);
  }

  els.stateBanner.hidden = false;
}

function hideBanner() {
  els.stateBanner.hidden = true;
  els.stateBanner.innerHTML = '';
}

function createCard(item) {
  const card = document.createElement('article');
  card.className = 'card';

  const top = document.createElement('div');
  top.className = 'card-top';

  const idBadge = document.createElement('span');
  idBadge.className = 'badge-id';
  idBadge.textContent = item.id;

  const statusBadge = document.createElement('span');
  statusBadge.className = `status-badge ${item.applications_open ? 'status-open' : 'status-closed'}`;
  statusBadge.textContent = item.applications_open ? 'Open for Applications' : 'Applications Closed';

  top.append(idBadge, statusBadge);

  const title = document.createElement('h2');
  title.textContent = item.title;

  const meta = document.createElement('ul');
  meta.className = 'meta-list';
  const metaItems = [
    `Domain: ${item.domain}`,
    `Mode: ${item.mode}`,
    item.location ? `Location: ${item.location}` : null,
    item.duration_weeks ? `Duration: ${item.duration_weeks} weeks` : null,
    item.openings !== null && item.openings !== undefined ? `Openings: ${item.openings}` : null,
  ].filter(Boolean);

  for (const text of metaItems) {
    const li = document.createElement('li');
    li.textContent = text;
    meta.appendChild(li);
  }

  card.append(top, title, meta);

  if (Array.isArray(item.skills) && item.skills.length > 0) {
    const skillsWrap = document.createElement('div');
    skillsWrap.className = 'skills-list';
    for (const skill of item.skills) {
      const chip = document.createElement('span');
      chip.className = 'skill-chip';
      chip.textContent = skill;
      skillsWrap.appendChild(chip);
    }
    card.appendChild(skillsWrap);
  }

  const actions = document.createElement('div');
  actions.className = 'card-actions';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn btn-primary';
  btn.textContent = item.applications_open ? 'View Details & Apply' : 'View Details';
  btn.addEventListener('click', () => openModal(item, btn));
  actions.appendChild(btn);

  card.appendChild(actions);
  return card;
}

async function fetchInternships() {
  els.grid.innerHTML = '';
  els.paginationNav.hidden = true;
  els.resultsSummary.textContent = 'Loading internships…';
  showBanner('Loading internships…');

  const params = new URLSearchParams({
    page: String(state.page),
    limit: String(state.limit),
  });
  if (state.search) params.set('search', state.search);
  if (state.domain) params.set('domain', state.domain);
  if (state.mode) params.set('mode', state.mode);

  try {
    const response = await fetch(`${API_BASE}?${params.toString()}`);
    const payload = await response.json();

    if (!response.ok || payload.status !== 'success') {
      throw new Error(payload.errors?.[0]?.message || 'Failed to load internships.');
    }

    const items = payload.data || [];
    const pagination = payload.pagination;

    els.resultsSummary.textContent = `${pagination.totalRecords} internship${pagination.totalRecords === 1 ? '' : 's'} found`;

    if (items.length === 0) {
      showBanner('No internships match your current search or filters.');
      return;
    }

    hideBanner();
    for (const item of items) {
      els.grid.appendChild(createCard(item));
    }

    if (pagination.totalPages > 1) {
      els.paginationNav.hidden = false;
      els.pageIndicator.textContent = `Page ${pagination.currentPage} of ${pagination.totalPages}`;
      els.prevPageBtn.disabled = pagination.currentPage <= 1;
      els.nextPageBtn.disabled = pagination.currentPage >= pagination.totalPages;
    }
  } catch (err) {
    els.resultsSummary.textContent = 'Unable to load internships';
    showBanner(err.message || 'Network error while loading internships.', { showRetry: true });
  }
}

function openModal(item, triggerEl) {
  state.selectedInternship = item;
  state.lastFocusedElement = triggerEl || document.activeElement;

  els.modalId.textContent = item.id;
  els.modalTitle.textContent = item.title;
  els.modalBody.innerHTML = '';

  const details = [
    ['Domain', item.domain],
    ['Work Mode', item.mode],
    ['Status', item.applications_open ? 'Open for Applications' : 'Applications Closed'],
    ['Duration', item.duration_weeks ? `${item.duration_weeks} weeks` : 'Not specified'],
    ['Location', item.location || 'Not specified'],
    ['Openings', item.openings !== null && item.openings !== undefined ? String(item.openings) : 'Not specified'],
    ['Skills', Array.isArray(item.skills) && item.skills.length > 0 ? item.skills.join(', ') : 'Not specified'],
  ];

  for (const [label, value] of details) {
    const row = document.createElement('div');
    const strong = document.createElement('strong');
    strong.textContent = `${label}: `;
    row.append(strong, document.createTextNode(value));
    els.modalBody.appendChild(row);
  }

  els.formFeedback.hidden = true;
  els.formFeedback.textContent = '';
  els.formFeedback.className = 'form-feedback';
  els.applyForm.reset();

  if (item.applications_open) {
    els.applyClosedNotice.hidden = true;
    els.applyForm.hidden = false;
  } else {
    els.applyClosedNotice.hidden = false;
    els.applyForm.hidden = true;
  }

  els.modal.hidden = false;
  els.modalPanel.focus();
}

function closeModal() {
  els.modal.hidden = true;
  state.selectedInternship = null;
  if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === 'function') {
    state.lastFocusedElement.focus();
  }
}

els.closeModalBtn.addEventListener('click', closeModal);
els.modal.addEventListener('click', (e) => {
  if (e.target === els.modal) closeModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !els.modal.hidden) {
    closeModal();
  }
});

els.applyForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!state.selectedInternship) return;

  const name = els.applicantName.value.trim();
  const email = els.applicantEmail.value.trim();

  els.formFeedback.hidden = true;
  els.submitAppBtn.disabled = true;
  els.submitAppBtn.textContent = 'Submitting…';

  try {
    const response = await fetch(`${API_BASE}/${encodeURIComponent(state.selectedInternship.id)}/applications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ applicant_name: name, applicant_email: email }),
    });

    const payload = await response.json();

    if (
      response.status !== 201 ||
      payload.status !== 'success' ||
      !payload.data?.id ||
      payload.data.internship_id !== state.selectedInternship.id
    ) {
      const msg = payload.errors?.map((err) => err.message).join(' ') || 'Application could not be submitted.';
      els.formFeedback.className = 'form-feedback error';
      els.formFeedback.textContent = msg;
      els.formFeedback.hidden = false;
      return;
    }

    els.formFeedback.className = 'form-feedback success';
    els.formFeedback.textContent = `Application submitted successfully for ${state.selectedInternship.title}!`;
    els.formFeedback.hidden = false;
    els.applyForm.reset();
  } catch {
    els.formFeedback.className = 'form-feedback error';
    els.formFeedback.textContent = 'Network error while submitting application. Please try again.';
    els.formFeedback.hidden = false;
  } finally {
    els.submitAppBtn.disabled = false;
    els.submitAppBtn.textContent = 'Submit Application';
  }
});

let searchTimer;
els.searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.search = els.searchInput.value.trim();
    state.page = 1;
    fetchInternships();
  }, 250);
});

els.domainFilter.addEventListener('change', () => {
  state.domain = els.domainFilter.value;
  state.page = 1;
  fetchInternships();
});

els.modeFilter.addEventListener('change', () => {
  state.mode = els.modeFilter.value;
  state.page = 1;
  fetchInternships();
});

els.clearBtn.addEventListener('click', () => {
  els.searchInput.value = '';
  els.domainFilter.value = '';
  els.modeFilter.value = '';
  state.search = '';
  state.domain = '';
  state.mode = '';
  state.page = 1;
  fetchInternships();
});

els.prevPageBtn.addEventListener('click', () => {
  if (state.page > 1) {
    state.page -= 1;
    fetchInternships();
  }
});

els.nextPageBtn.addEventListener('click', () => {
  state.page += 1;
  fetchInternships();
});

fetchInternships();
