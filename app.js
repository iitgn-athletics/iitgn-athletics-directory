const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxAAhP2eZf6cxXATEfeafHSqQQO2CwtGajk6UENCfd1tSo7MwhvKoMsBZQFPKOTNQYS/exec';

const AVATAR_COLORS = [
  '#c23b22',
  '#1d4ed8',
  '#15803d',
  '#7c2d12',
  '#6d28d9',
  '#0f766e',
  '#b45309',
  '#334155',
];

const state = {
  members: [],
  medalsEntries: [],
  updatedAt: '',
  activeStatus: 'current',
  activeDiscipline: 'all',
  activeBatch: 'all',
  searchQuery: '',
  photoBase64: '',
  photoDataUrl: '',
};

const dom = {};

document.addEventListener('DOMContentLoaded', () => {
  cacheDom();
  bindEvents();
  loadDirectory();
  if (window.location.hash === '#add-profile' && dom.modal && dom.form) {
    openProfileModal();
  }
});

function cacheDom() {
  dom.meta = document.getElementById('directory-meta');
  dom.heroCurrentCount = document.getElementById('hero-current-count');
  dom.heroAlumniCount = document.getElementById('hero-alumni-count');
  dom.heroSpotlight = document.getElementById('hero-medal-spotlight');
  dom.openModalBtn = document.getElementById('open-submit-modal');
  dom.tabs = Array.from(document.querySelectorAll('.tab-btn'));
  dom.countCurrent = document.getElementById('count-current');
  dom.countAlumni = document.getElementById('count-alumni');
  dom.countAll = document.getElementById('count-all');
  dom.countMedals = document.getElementById('count-medals');
  dom.searchInput = document.getElementById('search-input');
  dom.batchFilter = document.getElementById('batch-filter');
  dom.disciplineChips = Array.from(document.querySelectorAll('#discipline-chips .chip-btn'));
  dom.loadingState = document.getElementById('loading-state');
  dom.grid = document.getElementById('directory-grid');
  dom.emptyState = document.getElementById('empty-state');
  dom.clearFiltersBtn = document.getElementById('clear-filters');
  dom.medalsGrid = document.getElementById('medals-grid');
  dom.medalsEmpty = document.getElementById('medals-empty');

  dom.modal = document.getElementById('profile-modal');
  dom.closeModalBtn = document.getElementById('close-submit-modal');
  dom.cancelModalBtn = document.getElementById('cancel-submit-modal');
  dom.form = document.getElementById('profile-form');
  dom.submitBtn = document.getElementById('submit-profile-btn');
  dom.formStatus = document.getElementById('form-status');
  dom.photoInput = document.getElementById('field-photo');
  dom.photoPreview = document.getElementById('photo-preview');
  dom.medalRows = document.getElementById('medal-rows');
  dom.addMedalRowBtn = document.getElementById('add-medal-row');
  dom.lightbox = document.getElementById('photo-lightbox');
  dom.lightboxImg = document.getElementById('lightbox-img');
  dom.lightboxCaption = document.getElementById('lightbox-caption');
  dom.closeLightboxBtn = document.getElementById('close-lightbox');

  dom.openMedalModalBtn = document.getElementById('open-medal-modal');
  dom.medalModal = document.getElementById('medal-modal');
  dom.closeMedalModalBtn = document.getElementById('close-medal-modal');
  dom.cancelMedalModalBtn = document.getElementById('cancel-medal-modal');
  dom.medalForm = document.getElementById('medal-form');
  dom.medalEditId = document.getElementById('medal-edit-id');
  dom.medalTier = document.getElementById('medal-field-tier');
  dom.medalYear = document.getElementById('medal-field-year');
  dom.medalEvent = document.getElementById('medal-field-event');
  dom.medalMeet = document.getElementById('medal-field-meet');
  dom.medalSummary = document.getElementById('medal-field-summary');
  dom.relayLegRows = document.getElementById('relay-leg-rows');
  dom.addLegRowBtn = document.getElementById('add-leg-row');
  dom.medalPhotoInput = document.getElementById('medal-field-photo');
  dom.medalPhotoStatus = document.getElementById('medal-photo-status');
  dom.medalVideoFile = document.getElementById('medal-field-video-file');
  dom.medalVideoStatus = document.getElementById('medal-video-status');
  dom.medalVideoUrl = document.getElementById('medal-field-video-url');
  dom.medalFormStatus = document.getElementById('medal-form-status');
  dom.submitMedalBtn = document.getElementById('submit-medal-btn');
}

function bindEvents() {
  dom.tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      state.activeStatus = tab.dataset.status || 'current';
      updateTabUI();
      renderCards();
    });
  });

  if (dom.searchInput) {
    dom.searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value.trim().toLowerCase();
      renderCards();
    });
  }

  if (dom.batchFilter) {
    dom.batchFilter.addEventListener('change', (e) => {
      state.activeBatch = e.target.value;
      renderCards();
    });
  }

  dom.disciplineChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      state.activeDiscipline = chip.dataset.discipline || 'all';
      updateDisciplineUI();
      renderCards();
    });
  });

  if (dom.clearFiltersBtn) {
    dom.clearFiltersBtn.addEventListener('click', () => {
      state.searchQuery = '';
      state.activeDiscipline = 'all';
      state.activeBatch = 'all';
      if (dom.searchInput) dom.searchInput.value = '';
      if (dom.batchFilter) dom.batchFilter.value = 'all';
      updateDisciplineUI();
      renderCards();
    });
  }

  if (dom.openModalBtn && dom.modal && dom.form) {
    dom.openModalBtn.addEventListener('click', openProfileModal);
  }
  if (dom.closeModalBtn && dom.modal) {
    dom.closeModalBtn.addEventListener('click', () => dom.modal.close());
  }
  if (dom.cancelModalBtn && dom.modal) {
    dom.cancelModalBtn.addEventListener('click', () => dom.modal.close());
  }
  if (dom.closeLightboxBtn && dom.lightbox) {
    dom.closeLightboxBtn.addEventListener('click', () => dom.lightbox.close());
  }

  if (dom.modal) attachLightDismissFallback(dom.modal);
  if (dom.lightbox) attachLightDismissFallback(dom.lightbox);
  if (dom.medalModal) attachLightDismissFallback(dom.medalModal);

  if (dom.photoInput) dom.photoInput.addEventListener('change', handlePhotoSelect);
  if (dom.addMedalRowBtn) dom.addMedalRowBtn.addEventListener('click', () => addMedalRow());
  if (dom.form) dom.form.addEventListener('submit', handleFormSubmit);

  if (dom.openMedalModalBtn && dom.medalModal && dom.medalForm) {
    dom.openMedalModalBtn.addEventListener('click', () => openMedalModal(null));
  }
  if (dom.closeMedalModalBtn && dom.medalModal) {
    dom.closeMedalModalBtn.addEventListener('click', () => dom.medalModal.close());
  }
  if (dom.cancelMedalModalBtn && dom.medalModal) {
    dom.cancelMedalModalBtn.addEventListener('click', () => dom.medalModal.close());
  }
  if (dom.addLegRowBtn) {
    dom.addLegRowBtn.addEventListener('click', () => addRelayLegRow());
  }
  if (dom.medalForm) {
    const medalMediaState = {
      _podiumPhotoBase64: '',
      _podiumPhotoDataUrl: '',
      _videoBase64: '',
      _videoExt: 'mp4',
    };
    dom.medalForm._mediaState = medalMediaState;
    attachPodiumPhotoPicker(dom.medalPhotoInput, dom.medalPhotoStatus, medalMediaState, dom.medalFormStatus);
    attachVideoClipPicker(dom.medalVideoFile, dom.medalVideoStatus, medalMediaState, dom.medalFormStatus);
    dom.medalForm.addEventListener('submit', handleMedalFormSubmit);
  }

  window.addEventListener('hashchange', () => {
    if (window.location.hash === '#add-profile' && dom.modal && dom.form && !dom.modal.open) {
      openProfileModal();
    }
  });
}

function attachLightDismissFallback(dialog) {
  if ('closedBy' in HTMLDialogElement.prototype) return;
  let pointerDownOutside = false;
  dialog.addEventListener('pointerdown', (e) => {
    pointerDownOutside = isOutsideDialog(e, dialog);
  });
  dialog.addEventListener('pointerup', (e) => {
    if (pointerDownOutside && isOutsideDialog(e, dialog)) {
      dialog.close();
    }
    pointerDownOutside = false;
  });
}

function isOutsideDialog(event, dialog) {
  if (event.target === dialog) {
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  }
  return false;
}

async function loadDirectory() {
  const needsDirectory = Boolean(dom.grid);
  try {
    const [dirRes, medalsRes] = await Promise.all([
      fetch('data.json', { cache: 'no-cache' }).catch(() => null),
      fetch('medals.json', { cache: 'no-cache' }).catch(() => null),
    ]);

    if (medalsRes && medalsRes.ok) {
      const medalsData = await medalsRes.json();
      state.medalsEntries = Array.isArray(medalsData.entries) ? medalsData.entries : [];
    } else {
      state.medalsEntries = [];
    }

    if (dirRes && dirRes.ok) {
      const data = await dirRes.json();
      state.updatedAt = data.updatedAt || '';
      state.members = sortMembers(Array.isArray(data.members) ? data.members : []);
    } else if (needsDirectory) {
      throw new Error(`HTTP ${dirRes ? dirRes.status : 'unknown'}`);
    }

    if (needsDirectory) {
      refreshDirectoryUI();
      renderHeroSpotlight();
      applyAthleteDeepLink();
    }

    renderMedalsSection();
  } catch (err) {
    if (dom.meta) dom.meta.textContent = 'Could not load directory data.';
    if (dom.emptyState) dom.emptyState.hidden = false;
  } finally {
    if (dom.loadingState) dom.loadingState.hidden = true;
  }
}

function refreshDirectoryUI() {
  updateMetaAndCounts();
  populateBatchDropdown();
  updateTabUI();
  updateDisciplineUI();
  renderCards();
}

function updateMetaAndCounts() {
  const total = state.members.length;
  const currentCount = state.members.filter((m) => m.status === 'current').length;
  const alumniCount = state.members.filter((m) => m.status === 'alumni').length;

  if (dom.countCurrent) dom.countCurrent.textContent = String(currentCount);
  if (dom.countAlumni) dom.countAlumni.textContent = String(alumniCount);
  if (dom.countAll) dom.countAll.textContent = String(total);
  if (dom.heroCurrentCount) dom.heroCurrentCount.textContent = String(currentCount);
  if (dom.heroAlumniCount) dom.heroAlumniCount.textContent = String(alumniCount);

  if (dom.meta) {
    const updatedPart = state.updatedAt ? ` · Updated ${state.updatedAt}` : '';
    dom.meta.textContent = `${total} ${total === 1 ? 'athlete' : 'athletes'}${updatedPart}`;
  }
}

function populateBatchDropdown() {
  const previous = state.activeBatch;
  const batches = Array.from(
    new Set(state.members.map((m) => Number(m.batch)).filter((b) => Number.isFinite(b) && b > 0))
  ).sort((a, b) => b - a);

  dom.batchFilter.innerHTML = '';
  const defaultOpt = document.createElement('option');
  defaultOpt.value = 'all';
  defaultOpt.textContent = 'All Graduation Years';
  dom.batchFilter.appendChild(defaultOpt);

  batches.forEach((batch) => {
    const opt = document.createElement('option');
    opt.value = String(batch);
    opt.textContent = `Batch ${batch}`;
    dom.batchFilter.appendChild(opt);
  });

  if (previous !== 'all' && batches.includes(Number(previous))) {
    dom.batchFilter.value = previous;
  } else {
    state.activeBatch = 'all';
    dom.batchFilter.value = 'all';
  }
}

function updateTabUI() {
  dom.tabs.forEach((tab) => {
    const isActive = tab.dataset.status === state.activeStatus;
    tab.classList.toggle('is-active', isActive);
    tab.setAttribute('aria-selected', String(isActive));
  });
}

function updateDisciplineUI() {
  dom.disciplineChips.forEach((chip) => {
    const isActive = chip.dataset.discipline === state.activeDiscipline;
    chip.classList.toggle('is-active', isActive);
    chip.setAttribute('aria-pressed', String(isActive));
  });
}

function getFilteredMembers() {
  return state.members.filter((member) => {
    if (state.activeStatus !== 'all' && member.status !== state.activeStatus) {
      return false;
    }
    if (state.activeBatch !== 'all' && String(member.batch) !== state.activeBatch) {
      return false;
    }
    if (state.activeDiscipline !== 'all') {
      const cats = Array.isArray(member.categories) ? member.categories : [];
      if (!cats.includes(state.activeDiscipline)) {
        return false;
      }
    }
    if (state.searchQuery) {
      const medalSearch = getMemberMedalItems(member)
        .map((m) => m.text)
        .join(' ');
      const haystack = [
        member.name || '',
        member.events || '',
        Array.isArray(member.categories) ? member.categories.join(' ') : '',
        member.batch ? String(member.batch) : '',
        medalSearch,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(state.searchQuery)) {
        return false;
      }
    }
    return true;
  });
}

function renderCards() {
  const filtered = getFilteredMembers();
  dom.grid.innerHTML = '';

  if (filtered.length === 0) {
    dom.emptyState.hidden = false;
    return;
  }

  dom.emptyState.hidden = true;
  const fragment = document.createDocumentFragment();
  filtered.forEach((member) => {
    fragment.appendChild(createAthleteCard(member));
  });
  dom.grid.appendChild(fragment);
}

function createAthleteCard(member) {
  const card = document.createElement('article');
  const slug = slugifyName(member.name);
  if (slug) {
    card.id = `card-${slug}`;
  }
  const medalItems = getMemberMedalItems(member);
  card.className = medalItems.length > 0 ? 'athlete-card athlete-card--medalist' : 'athlete-card';

  const header = document.createElement('div');
  header.className = 'card-header';

  const avatarWrap = document.createElement('div');
  avatarWrap.className = 'avatar-wrap';

  if (member.photo) {
    const src = member.photo.startsWith('data:') ? member.photo : `assets/photos/${member.photo}`;
    const photoBtn = document.createElement('button');
    photoBtn.type = 'button';
    photoBtn.className = 'avatar-btn';
    photoBtn.setAttribute('aria-label', `Enlarge photo of ${member.name}`);

    const img = document.createElement('img');
    img.className = 'avatar-img';
    img.loading = 'lazy';
    img.width = 128;
    img.height = 128;
    img.alt = `${member.name} photo`;
    img.src = src;
    img.addEventListener('error', () => {
      avatarWrap.replaceChildren(createInitialsAvatar(member.name));
    });

    photoBtn.addEventListener('click', () => {
      dom.lightboxImg.src = img.currentSrc || src;
      dom.lightboxImg.alt = `${member.name} photo`;
      dom.lightboxCaption.textContent = member.name || '';
      dom.lightbox.showModal();
    });

    photoBtn.appendChild(img);
    avatarWrap.appendChild(photoBtn);
  } else {
    avatarWrap.appendChild(createInitialsAvatar(member.name));
  }

  const identity = document.createElement('div');
  identity.className = 'card-identity';

  const nameEl = document.createElement('h3');
  nameEl.className = 'athlete-name';
  nameEl.textContent = member.name || 'Unnamed Athlete';

  const pill = document.createElement('span');
  const isAlumni = member.status === 'alumni';
  pill.className = `status-pill ${isAlumni ? 'status-pill--alumni' : 'status-pill--current'}`;
  pill.textContent = formatCollegeYears(member);

  identity.append(nameEl, pill);
  header.append(avatarWrap, identity);
  card.appendChild(header);

  const branch = String(member.program || '').includes(',')
    ? String(member.program).split(',').slice(1).join(',').trim()
    : '';
  if (branch) {
    const branchEl = document.createElement('p');
    branchEl.className = 'card-branch';
    branchEl.textContent = branch;
    card.appendChild(branchEl);
  }

  const cats = Array.isArray(member.categories) ? member.categories : [];
  if (cats.length > 0) {
    const badgeRow = document.createElement('div');
    badgeRow.className = 'badge-row';
    cats.forEach((cat) => {
      const badge = document.createElement('span');
      badge.className = 'discipline-badge';
      badge.textContent = cat;
      badgeRow.appendChild(badge);
    });
    card.appendChild(badgeRow);
  }

  if (member.events) {
    const eventsEl = document.createElement('p');
    eventsEl.className = 'card-events';
    eventsEl.textContent = member.events;
    card.appendChild(eventsEl);
  }

  if (member.pb) {
    const pbEl = document.createElement('p');
    pbEl.className = 'card-pb';
    pbEl.textContent = `PB: ${member.pb}`;
    card.appendChild(pbEl);
  }

  if (medalItems.length > 0) {
    const medalsWrap = document.createElement('div');
    medalsWrap.className = 'medal-highlights-list';
    medalItems.forEach((item) => {
      const tierClass = /silver/i.test(item.text)
        ? 'medal-highlight--silver'
        : /bronze/i.test(item.text)
          ? 'medal-highlight--bronze'
          : '';
      const medalEl = document.createElement(item.entryId ? 'a' : 'div');
      medalEl.className = `medal-highlight ${item.entryId ? 'medal-highlight--link' : ''} ${tierClass}`.trim();
      if (item.entryId) {
        medalEl.href = `medals.html#${encodeURIComponent(item.entryId)}`;
        medalEl.setAttribute(
          'aria-label',
          `${item.text} — view ${item.hasVideo ? 'video and medal details' : 'medal details'}`
        );
      }
      medalEl.appendChild(createSvgIcon('medal'));
      const labelSpan = document.createElement('span');
      labelSpan.className = 'medal-highlight-text';
      labelSpan.textContent = `Inter-IIT: ${item.text}`;
      medalEl.appendChild(labelSpan);
      if (item.entryId) {
        const cue = document.createElement('span');
        cue.className = 'medal-highlight-cue';
        cue.textContent = item.hasVideo ? 'Watch' : 'View';
        medalEl.appendChild(cue);
      }
      medalsWrap.appendChild(medalEl);
    });
    card.appendChild(medalsWrap);
  }

  const actions = buildCardActions(member);
  if (actions) {
    card.appendChild(actions);
  }

  return card;
}

function formatCollegeYears(member) {
  const prog = String(member.program || '').trim();
  const baseProg = prog.split(',')[0].trim();
  const end = Number(member.batch);
  if (!Number.isFinite(end)) return baseProg || (member.status === 'alumni' ? 'Alumni' : 'Current Team');

  let duration = 0;
  if (/^btech$/i.test(baseProg)) duration = 4;
  else if (/^(btech dual major|btech-mtech dual degree|phd)$/i.test(baseProg)) duration = 5;
  else if (/^(mtech|msc|ma)$/i.test(baseProg)) duration = 2;

  const yearSpan = duration ? `${end - duration}-${end}` : String(end);
  return baseProg ? `${baseProg} ${yearSpan}` : `Batch ${end}`;
}

function createInitialsAvatar(name) {
  const el = document.createElement('div');
  el.className = 'avatar-fallback';
  el.setAttribute('aria-hidden', 'true');
  el.textContent = getInitials(name);
  el.style.backgroundColor = getAvatarColor(name);
  return el;
}

function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getAvatarColor(name) {
  let hash = 0;
  const str = String(name || '');
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

function formatPhoneDisplay(e164) {
  const m = /^\+91(\d{5})(\d{5})$/.exec(e164);
  return m ? `+91 ${m[1]} ${m[2]}` : e164;
}

function buildCardActions(member) {
  const phone = normalizePhoneE164(member.phone || '');
  const linkedin = safeHttpUrl(member.linkedin || '');
  const instagram = normalizeInstagramUrl(member.instagram || '');
  if (!phone && !linkedin && !instagram) {
    return null;
  }

  const row = document.createElement('div');
  row.className = 'card-actions';

  if (phone) {
    const phoneEl = document.createElement('span');
    phoneEl.className = 'contact-phone';
    phoneEl.textContent = formatPhoneDisplay(phone);
    row.appendChild(phoneEl);
  }

  if (linkedin) {
    const liLink = document.createElement('a');
    liLink.className = 'action-btn action-btn--icon';
    liLink.href = linkedin;
    liLink.target = '_blank';
    liLink.rel = 'noopener noreferrer';
    liLink.title = 'LinkedIn';
    liLink.setAttribute('aria-label', `LinkedIn profile for ${member.name}`);
    liLink.appendChild(createSvgIcon('linkedin'));
    row.appendChild(liLink);
  }

  if (instagram) {
    const igLink = document.createElement('a');
    igLink.className = 'action-btn action-btn--icon';
    igLink.href = instagram;
    igLink.target = '_blank';
    igLink.rel = 'noopener noreferrer';
    igLink.title = 'Instagram';
    igLink.setAttribute('aria-label', `Instagram profile for ${member.name}`);
    igLink.appendChild(createSvgIcon('instagram'));
    row.appendChild(igLink);
  }

  return row;
}

function createSvgIcon(type) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  const path = document.createElementNS(ns, 'path');
  if (type === 'whatsapp') {
    path.setAttribute(
      'd',
      'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z'
    );
  } else if (type === 'phone') {
    path.setAttribute(
      'd',
      'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z'
    );
  } else if (type === 'medal') {
    path.setAttribute(
      'd',
      'M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15M11 12 5.12 2.2M13 12l5.88-9.8M8 7h8'
    );
    const circle = document.createElementNS(ns, 'circle');
    circle.setAttribute('cx', '12');
    circle.setAttribute('cy', '17');
    circle.setAttribute('r', '5');
    svg.append(path, circle);
    return svg;
  } else if (type === 'instagram') {
    const rect = document.createElementNS(ns, 'rect');
    rect.setAttribute('x', '2');
    rect.setAttribute('y', '2');
    rect.setAttribute('width', '20');
    rect.setAttribute('height', '20');
    rect.setAttribute('rx', '5');
    rect.setAttribute('ry', '5');
    const circle = document.createElementNS(ns, 'circle');
    circle.setAttribute('cx', '12');
    circle.setAttribute('cy', '12');
    circle.setAttribute('r', '4');
    const dot = document.createElementNS(ns, 'circle');
    dot.setAttribute('cx', '17.5');
    dot.setAttribute('cy', '6.5');
    dot.setAttribute('r', '0.5');
    svg.append(rect, circle, dot);
    return svg;
  } else {
    path.setAttribute(
      'd',
      'M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2z'
    );
    const circle = document.createElementNS(ns, 'circle');
    circle.setAttribute('cx', '4');
    circle.setAttribute('cy', '4');
    circle.setAttribute('r', '2');
    svg.appendChild(circle);
  }

  svg.appendChild(path);
  return svg;
}

function safeHttpUrl(raw) {
  if (!raw) return '';
  const trimmed = raw.trim();
  const candidate = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    return '';
  }
  return '';
}

function normalizeInstagramUrl(raw) {
  if (!raw) return '';
  const trimmed = String(raw).trim();
  if (!trimmed) return '';
  if (/^@?[a-zA-Z0-9._]{1,30}$/.test(trimmed)) {
    const handle = trimmed.replace(/^@/, '');
    return `https://www.instagram.com/${encodeURIComponent(handle)}/`;
  }
  if (!trimmed.includes('.')) return '';
  return safeHttpUrl(trimmed);
}

function normalizePhoneE164(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `+91${digits.slice(1)}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  return '';
}

function openProfileModal() {
  dom.form.reset();
  dom.medalRows.innerHTML = '';
  resetPhotoState();
  clearFormStatus();
  dom.modal.showModal();
}

function addMedalRow() {
  const row = document.createElement('div');
  row.className = 'medal-row';

  const tierSelect = document.createElement('select');
  tierSelect.setAttribute('aria-label', 'Medal');
  ['Gold', 'Silver', 'Bronze'].forEach((tier) => {
    const opt = document.createElement('option');
    opt.value = tier;
    opt.textContent = tier;
    tierSelect.appendChild(opt);
  });

  const eventInput = document.createElement('input');
  eventInput.type = 'text';
  eventInput.setAttribute('aria-label', 'Medal event');
  eventInput.placeholder = 'Event (e.g. 4x100m Relay)';

  const yearInput = document.createElement('input');
  yearInput.type = 'text';
  yearInput.inputMode = 'numeric';
  yearInput.maxLength = 4;
  yearInput.setAttribute('aria-label', 'Medal year');
  yearInput.placeholder = 'Year (2026)';

  const perfInput = document.createElement('input');
  perfInput.type = 'text';
  perfInput.className = 'medal-row-perf';
  perfInput.setAttribute('aria-label', 'Performance timing or distance');
  perfInput.placeholder = 'Timing / distance (optional, e.g. 43.55s or 6.85m)';

  const removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'btn btn-secondary btn-sm medal-row-remove';
  removeBtn.textContent = 'Remove';
  removeBtn.addEventListener('click', () => row.remove());

  const mediaWrap = document.createElement('div');
  mediaWrap.className = 'medal-row-media';

  const photoField = document.createElement('label');
  photoField.className = 'medal-media-field';
  photoField.textContent = 'Podium photo (optional)';
  const photoInput = document.createElement('input');
  photoInput.type = 'file';
  photoInput.accept = 'image/*';
  photoInput.dataset.role = 'podium-photo';
  const photoStatus = document.createElement('span');
  photoStatus.className = 'medal-media-status';
  attachPodiumPhotoPicker(photoInput, photoStatus, row, dom.formStatus);
  photoField.append(photoInput, photoStatus);

  const videoFileField = document.createElement('label');
  videoFileField.className = 'medal-media-field';
  videoFileField.textContent = 'Video clip (optional, max 12 MB)';
  const videoInput = document.createElement('input');
  videoInput.type = 'file';
  videoInput.accept = 'video/*';
  videoInput.dataset.role = 'medal-video-file';
  const videoStatus = document.createElement('span');
  videoStatus.className = 'medal-media-status';
  attachVideoClipPicker(videoInput, videoStatus, row, dom.formStatus);
  videoFileField.append(videoInput, videoStatus);

  const videoUrlField = document.createElement('label');
  videoUrlField.className = 'medal-media-field medal-media-field--full';
  videoUrlField.textContent = 'Or video link (Google Drive / YouTube, optional)';
  const videoUrlInput = document.createElement('input');
  videoUrlInput.type = 'text';
  videoUrlInput.inputMode = 'url';
  videoUrlInput.autocapitalize = 'none';
  videoUrlInput.autocorrect = 'off';
  videoUrlInput.spellcheck = false;
  videoUrlInput.dataset.role = 'medal-video-url';
  videoUrlInput.placeholder = 'https://drive.google.com/... or https://youtu.be/...';
  videoUrlField.appendChild(videoUrlInput);

  mediaWrap.append(photoField, videoFileField, videoUrlField);
  row.append(tierSelect, eventInput, yearInput, perfInput, removeBtn, mediaWrap);
  dom.medalRows.appendChild(row);
  eventInput.focus();
}

function collectMedalsInput() {
  const rows = Array.from(dom.medalRows.querySelectorAll('.medal-row'));
  const formatted = [];
  const entries = [];

  for (const row of rows) {
    const tier = row.querySelector('select').value;
    const inputs = row.querySelectorAll('input');
    const eventName = inputs[0].value.trim();
    const yearRaw = inputs[1].value.trim();
    const perf = inputs[2].value.trim();
    const videoUrlRaw = row.querySelector('input[data-role="medal-video-url"]').value.trim();

    if (!eventName && !yearRaw && !perf && !videoUrlRaw && !row._podiumPhotoBase64 && !row._videoBase64) {
      continue;
    }

    const yearNum = Number.parseInt(yearRaw, 10);
    if (!eventName || !Number.isFinite(yearNum) || yearNum < 2008 || yearNum > 2035) {
      return {
        error: 'Please enter both Event and a valid Year (2008–2035) for each Inter-IIT medal, or remove the row.',
      };
    }

    let videoUrl = '';
    if (videoUrlRaw) {
      videoUrl = safeHttpUrl(videoUrlRaw);
      if (!videoUrl || !videoUrlRaw.includes('.')) {
        return { error: 'Please enter a valid video link (e.g. Google Drive or YouTube URL).' };
      }
    }

    const details = perf ? `${yearNum}, ${perf}` : String(yearNum);
    formatted.push(`${tier}: ${eventName} (${details})`);
    entries.push({
      medal: tier,
      event: perf ? `${eventName} (${perf})` : eventName,
      year: yearNum,
      podiumPhotoBase64: row._podiumPhotoBase64 || '',
      podiumPhotoDataUrl: row._podiumPhotoDataUrl || '',
      videoUrl,
      videoBase64: row._videoBase64 || '',
      videoExt: row._videoExt || 'mp4',
    });
  }

  return { value: formatted.join('; '), entries };
}

function setStatusBox(el, message, type) {
  if (!el) return;
  el.textContent = message;
  el.classList.remove('is-error', 'is-success');
  if (type === 'error') el.classList.add('is-error');
  if (type === 'success') el.classList.add('is-success');
  el.hidden = false;
}

function clearStatusBox(el) {
  if (!el) return;
  el.textContent = '';
  el.classList.remove('is-error', 'is-success');
  el.hidden = true;
}

function setFormStatus(message, type) {
  setStatusBox(dom.formStatus, message, type);
}

function clearFormStatus() {
  clearStatusBox(dom.formStatus);
}

function attachPodiumPhotoPicker(inputEl, statusEl, targetObj, statusBoxEl) {
  if (!inputEl) return;
  inputEl.addEventListener('change', async () => {
    const file = inputEl.files && inputEl.files[0];
    targetObj._podiumPhotoBase64 = '';
    targetObj._podiumPhotoDataUrl = '';
    if (statusEl) statusEl.textContent = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      inputEl.value = '';
      setStatusBox(statusBoxEl, 'Please select a valid podium image file.', 'error');
      return;
    }
    try {
      const dataUrl = await compressImageJpeg(file, 960, 180 * 1024, false);
      targetObj._podiumPhotoDataUrl = dataUrl;
      targetObj._podiumPhotoBase64 = dataUrl.replace(/^data:image\/jpeg;base64,/, '');
      if (statusEl) statusEl.textContent = `Ready: ${file.name}`;
      clearStatusBox(statusBoxEl);
    } catch {
      inputEl.value = '';
      setStatusBox(statusBoxEl, 'Could not process that podium photo.', 'error');
    }
  });
}

function attachVideoClipPicker(inputEl, statusEl, targetObj, statusBoxEl) {
  if (!inputEl) return;
  inputEl.addEventListener('change', () => {
    const file = inputEl.files && inputEl.files[0];
    targetObj._videoBase64 = '';
    targetObj._videoExt = '';
    if (statusEl) statusEl.textContent = '';
    if (!file) return;
    const maxBytes = 12 * 1024 * 1024;
    if (file.size > maxBytes) {
      inputEl.value = '';
      setStatusBox(
        statusBoxEl,
        'Video clip is over 12 MB — upload it to Google Drive or YouTube and paste the link below.',
        'error'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      targetObj._videoBase64 = commaIdx >= 0 ? result.slice(commaIdx + 1) : '';
      const extMatch = /\.([a-zA-Z0-9]+)$/.exec(file.name);
      targetObj._videoExt = extMatch ? extMatch[1].toLowerCase() : 'mp4';
      if (statusEl) statusEl.textContent = `Ready: ${file.name}`;
      clearStatusBox(statusBoxEl);
    };
    reader.onerror = () => {
      inputEl.value = '';
      setStatusBox(statusBoxEl, 'Could not read that video file.', 'error');
    };
    reader.readAsDataURL(file);
  });
}

function openMedalModal(entry, entryId) {
  if (!dom.medalModal || !dom.medalForm) return;
  dom.medalForm.reset();
  dom.relayLegRows.innerHTML = '';
  const mediaState = dom.medalForm._mediaState;
  mediaState._podiumPhotoBase64 = '';
  mediaState._podiumPhotoDataUrl = '';
  mediaState._videoBase64 = '';
  mediaState._videoExt = 'mp4';
  if (dom.medalPhotoStatus) dom.medalPhotoStatus.textContent = '';
  if (dom.medalVideoStatus) dom.medalVideoStatus.textContent = '';
  clearStatusBox(dom.medalFormStatus);

  if (entry) {
    dom.medalEditId.value = entryId || entry.id || '';
    dom.medalTier.value = entry.medal || 'Gold';
    dom.medalYear.value = entry.year ? String(entry.year) : '';
    dom.medalEvent.value = entry.event || '';
    dom.medalMeet.value = entry.meet || '';
    dom.medalSummary.value = entry.summary || '';
    const rawVideo = String(entry.video || '').trim();
    dom.medalVideoUrl.value = /^https?:\/\//i.test(rawVideo) ? rawVideo : '';
    if (entry.podiumPhoto && dom.medalPhotoStatus) {
      dom.medalPhotoStatus.textContent = `Current: ${entry.podiumPhoto}`;
    }
    if (rawVideo && !/^https?:\/\//i.test(rawVideo) && dom.medalVideoStatus) {
      dom.medalVideoStatus.textContent = `Current: ${rawVideo}`;
    }

    const legs = Array.isArray(entry.legs) ? entry.legs : [];
    if (legs.length > 0) {
      legs.forEach((l) => addRelayLegRow(l.leg, l.athlete, l.note));
    } else if (Array.isArray(entry.winners)) {
      entry.winners.forEach((w) => addRelayLegRow('', w, ''));
    } else {
      addRelayLegRow();
    }
  } else {
    dom.medalEditId.value = '';
    addRelayLegRow('Leg 1', '', '');
  }

  dom.medalModal.showModal();
}

function addRelayLegRow(legVal = '', athleteVal = '', noteVal = '') {
  const row = document.createElement('div');
  row.className = 'leg-input-row';

  const legInput = document.createElement('input');
  legInput.type = 'text';
  legInput.setAttribute('aria-label', 'Leg or role');
  legInput.placeholder = `Leg ${dom.relayLegRows.children.length + 1}`;
  legInput.value = legVal || '';

  const athleteInput = document.createElement('input');
  athleteInput.type = 'text';
  athleteInput.setAttribute('aria-label', 'Athlete full name');
  athleteInput.placeholder = 'Athlete full name';
  athleteInput.value = athleteVal || '';

  const noteInput = document.createElement('input');
  noteInput.type = 'text';
  noteInput.setAttribute('aria-label', 'Split or note');
  noteInput.placeholder = 'Split / note';
  noteInput.value = noteVal || '';

  const removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'btn btn-secondary btn-sm';
  removeBtn.textContent = 'Remove';
  removeBtn.addEventListener('click', () => row.remove());

  row.append(legInput, athleteInput, noteInput, removeBtn);
  dom.relayLegRows.appendChild(row);
}

async function handleMedalFormSubmit(event) {
  event.preventDefault();
  clearStatusBox(dom.medalFormStatus);

  const formData = new FormData(dom.medalForm);
  if (String(formData.get('website') || '').trim()) {
    setStatusBox(dom.medalFormStatus, 'Saved! Medal highlight will appear shortly.', 'success');
    return;
  }

  const editId = String(dom.medalEditId.value || '').trim();
  const medal = String(dom.medalTier.value || 'Gold').trim();
  const yearNum = Number.parseInt(String(dom.medalYear.value || '').trim(), 10);
  const eventName = String(dom.medalEvent.value || '').trim();
  const meet = String(dom.medalMeet.value || '').trim() || (Number.isFinite(yearNum) ? `Inter-IIT Sports Meet ${yearNum}` : '');
  const summary = String(dom.medalSummary.value || '').trim();
  const videoUrlRaw = String(dom.medalVideoUrl.value || '').trim();

  if (!Number.isFinite(yearNum) || yearNum < 2008 || yearNum > 2035) {
    setStatusBox(dom.medalFormStatus, 'Please enter a valid Year (2008–2035).', 'error');
    return;
  }
  if (!eventName) {
    setStatusBox(dom.medalFormStatus, 'Event name is required.', 'error');
    return;
  }

  let videoUrl = '';
  if (videoUrlRaw) {
    videoUrl = safeHttpUrl(videoUrlRaw);
    if (!videoUrl || !videoUrlRaw.includes('.')) {
      setStatusBox(dom.medalFormStatus, 'Please enter a valid video URL (Google Drive or YouTube).', 'error');
      return;
    }
  }

  const legs = [];
  Array.from(dom.relayLegRows.querySelectorAll('.leg-input-row')).forEach((row, idx) => {
    const inputs = row.querySelectorAll('input');
    const leg = inputs[0].value.trim() || `Leg ${idx + 1}`;
    const athlete = inputs[1].value.trim();
    const note = inputs[2].value.trim();
    if (athlete) {
      legs.push(note ? { leg, athlete, note } : { leg, athlete });
    }
  });

  if (legs.length === 0) {
    setStatusBox(dom.medalFormStatus, 'Please add at least one athlete name.', 'error');
    return;
  }

  const mediaState = dom.medalForm._mediaState;
  const entryPayload = {
    id: editId,
    medal,
    year: yearNum,
    event: eventName,
    meet,
    summary,
    legs,
    podiumPhotoBase64: mediaState._podiumPhotoBase64,
    videoBase64: mediaState._videoBase64,
    videoExt: mediaState._videoExt || 'mp4',
    videoUrl,
  };

  if (APPS_SCRIPT_URL.startsWith('REPLACE_WITH_')) {
    const previewEntry = {
      id: editId || slugifyName(`inter-iit-${yearNum}-${eventName}`),
      medal,
      year: yearNum,
      event: eventName,
      meet,
      summary,
      legs,
      podiumPhoto: mediaState._podiumPhotoDataUrl || '',
      video: videoUrl || '',
    };
    upsertLocalMedalEntry(previewEntry);
    renderMedalsSection();
    setStatusBox(dom.medalFormStatus, 'Demo mode: Medal preview updated locally.', 'success');
    return;
  }

  dom.submitMedalBtn.disabled = true;
  setStatusBox(dom.medalFormStatus, 'Saving medal highlight...', 'info');

  try {
    const res = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'upsertMedal',
        entry: entryPayload,
        website: '',
      }),
    });
    const result = await res.json();
    if (!res.ok || !result.ok) {
      throw new Error(result.error || result.message || `Request failed (${res.status})`);
    }

    const existing = editId ? state.medalsEntries.find((e, i) => getMedalEntryId(e, i) === editId) : null;
    upsertLocalMedalEntry({
      id: result.entryId || editId || slugifyName(`inter-iit-${yearNum}-${eventName}`),
      medal,
      year: yearNum,
      event: eventName,
      meet,
      summary,
      legs,
      podiumPhoto: mediaState._podiumPhotoDataUrl || (existing ? existing.podiumPhoto || '' : ''),
      video: videoUrl || (existing ? existing.video || '' : ''),
    });
    renderMedalsSection();
    setStatusBox(dom.medalFormStatus, 'Saved! Changes will publish live in ~30 seconds.', 'success');
  } catch (err) {
    setStatusBox(
      dom.medalFormStatus,
      `Could not save medal: ${err instanceof Error ? err.message : 'Unknown error'}`,
      'error'
    );
  } finally {
    dom.submitMedalBtn.disabled = false;
  }
}

function upsertLocalMedalEntry(entry) {
  const idx = state.medalsEntries.findIndex((e, i) => getMedalEntryId(e, i) === entry.id);
  if (idx >= 0) {
    state.medalsEntries[idx] = { ...state.medalsEntries[idx], ...entry };
  } else {
    state.medalsEntries.unshift(entry);
  }
}

async function handlePhotoSelect(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) {
    resetPhotoState();
    return;
  }
  if (!file.type.startsWith('image/')) {
    resetPhotoState();
    setFormStatus('Please select a valid image file.', 'error');
    return;
  }

  try {
    const dataUrl = await compressImageJpeg(file, 400, 60 * 1024, true);
    state.photoDataUrl = dataUrl;
    state.photoBase64 = dataUrl.replace(/^data:image\/jpeg;base64,/, '');
    dom.photoPreview.src = dataUrl;
    dom.photoPreview.hidden = false;
    clearFormStatus();
  } catch {
    resetPhotoState();
    setFormStatus('Could not process that image. Please try another photo.', 'error');
  }
}

function resetPhotoState() {
  state.photoBase64 = '';
  state.photoDataUrl = '';
  if (dom.photoPreview) {
    dom.photoPreview.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
    dom.photoPreview.hidden = true;
  }
}

function compressImageJpeg(file, maxDim, maxBytes, squareCrop) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let sx = 0;
      let sy = 0;
      let sw = img.naturalWidth;
      let sh = img.naturalHeight;
      let dw = maxDim;
      let dh = maxDim;

      if (squareCrop) {
        const side = Math.min(sw, sh);
        sx = (sw - side) / 2;
        sy = sh > sw ? (sh - side) * 0.25 : (sh - side) / 2;
        sw = side;
        sh = side;
      } else {
        const scale = Math.min(1, maxDim / Math.max(sw, sh));
        dw = Math.max(1, Math.round(sw * scale));
        dh = Math.max(1, Math.round(sh * scale));
      }

      const canvas = document.createElement('canvas');
      canvas.width = dw;
      canvas.height = dh;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas 2D unavailable'));
        return;
      }

      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
      let dataUrl = canvas.toDataURL('image/jpeg', 0.8);
      const approxBytes = Math.ceil((dataUrl.length - 'data:image/jpeg;base64,'.length) * 0.75);
      if (approxBytes > maxBytes) {
        dataUrl = canvas.toDataURL('image/jpeg', 0.65);
      }
      resolve(dataUrl);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Image load failed'));
    };
    img.src = objectUrl;
  });
}

async function handleFormSubmit(event) {
  event.preventDefault();
  clearFormStatus();

  const formData = new FormData(dom.form);
  const honeypot = String(formData.get('website') || '').trim();
  if (honeypot) {
    setFormStatus('Saved! Your profile will appear on the site in ~30 seconds.', 'success');
    return;
  }

  const name = String(formData.get('name') || '').trim();
  const status = String(formData.get('status') || '').trim();
  const batch = Number.parseInt(String(formData.get('batch') || ''), 10);
  const rawProgram = String(formData.get('program') || '').trim();
  const rawBranch = String(formData.get('branch') || '').trim();
  const categories = formData.getAll('categories').map((v) => String(v).trim()).filter(Boolean);
  const events = String(formData.get('events') || '').trim();
  const pb = String(formData.get('pb') || '').trim();
  const rawPhone = String(formData.get('phone') || '').trim();
  const showPhone = formData.get('showPhone') !== null;
  const rawLinkedin = String(formData.get('linkedin') || '').trim();
  const linkedin = rawLinkedin ? safeHttpUrl(rawLinkedin) : '';
  if (rawLinkedin && (!linkedin || !rawLinkedin.includes('.'))) {
    setFormStatus('Please enter a valid LinkedIn URL (e.g. https://www.linkedin.com/in/username).', 'error');
    return;
  }
  const rawInstagram = String(formData.get('instagram') || '').trim();
  const instagram = rawInstagram ? normalizeInstagramUrl(rawInstagram) : '';
  if (rawInstagram && !instagram) {
    setFormStatus('Please enter a valid Instagram URL or @username.', 'error');
    return;
  }
  const medalsResult = collectMedalsInput();
  if (medalsResult.error) {
    setFormStatus(medalsResult.error, 'error');
    return;
  }
  const medals = medalsResult.value;
  const medalEntries = medalsResult.entries;

  if (!name) {
    setFormStatus('Full Name is required.', 'error');
    return;
  }
  if (!['current', 'alumni'].includes(status)) {
    setFormStatus('Please select Current Team or Alumni.', 'error');
    return;
  }
  if (!Number.isFinite(batch) || batch < 2008 || batch > 2035) {
    setFormStatus('Please enter a valid Graduation Year (2008–2035).', 'error');
    return;
  }
  const normalizedPhone = normalizePhoneE164(rawPhone);
  if (rawPhone && !normalizedPhone) {
    setFormStatus('Please enter a valid 10-digit Indian phone number.', 'error');
    return;
  }

  const existingIdx = findMatchingMemberIndex(name, batch, normalizedPhone);
  const existingMember = existingIdx >= 0 ? state.members[existingIdx] : null;
  if (!existingMember && categories.length === 0) {
    setFormStatus('Please select at least one discipline.', 'error');
    return;
  }
  if (!existingMember && !events) {
    setFormStatus('Events are required.', 'error');
    return;
  }

  const existingProgParts = String(existingMember?.program || '').split(',');
  const existingBaseProg = existingProgParts[0].trim();
  const existingBranch = existingProgParts.slice(1).join(',').trim();
  const baseProgram = rawProgram || (rawBranch ? existingBaseProg : '');
  const branch = rawBranch || (rawProgram ? existingBranch : '');
  const program = [baseProgram, branch].filter(Boolean).join(', ');

  const payload = {
    name,
    status,
    batch,
    program,
    categories,
    events,
    pb,
    medals,
    medalEntries: medalEntries.map((entry) => ({
      medal: entry.medal,
      event: entry.event,
      year: entry.year,
      podiumPhotoBase64: entry.podiumPhotoBase64,
      videoUrl: entry.videoUrl,
      videoBase64: entry.videoBase64,
      videoExt: entry.videoExt,
    })),
    phone: normalizedPhone,
    showPhone,
    linkedin,
    instagram,
    photoBase64: state.photoBase64,
    website: '',
  };

  if (APPS_SCRIPT_URL.startsWith('REPLACE_WITH_')) {
    const localMember = {
      name,
      status,
      batch,
      program,
      categories,
      events,
      pb,
      medals,
      photo: state.photoDataUrl || '',
      linkedin: safeHttpUrl(linkedin),
      instagram,
    };
    if (showPhone && normalizedPhone) {
      localMember.phone = normalizedPhone;
    }

    upsertLocalMember(localMember);
    state.activeStatus = status;
    refreshDirectoryUI();
    dom.form.reset();
    dom.medalRows.innerHTML = '';
    resetPhotoState();
    setFormStatus(
      'Demo mode: Apps Script URL not configured yet. Profile added locally for preview.',
      'success'
    );
    return;
  }

  dom.submitBtn.disabled = true;
  setFormStatus('Saving profile...', 'info');

  try {
    const res = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    });
    const result = await res.json();
    if (!res.ok || !result.ok) {
      throw new Error(result.message || `Request failed (${res.status})`);
    }
    dom.form.reset();
    dom.medalRows.innerHTML = '';
    resetPhotoState();
    setFormStatus('Saved! Your profile will appear on the site in ~30 seconds.', 'success');
  } catch (err) {
    setFormStatus(
      `Could not save profile: ${err instanceof Error ? err.message : 'Unknown error'}`,
      'error'
    );
  } finally {
    dom.submitBtn.disabled = false;
  }
}

function findMatchingMemberIndex(name, batch, phone) {
  return state.members.findIndex((existing) => {
    if (phone && existing.phone && existing.phone === phone) {
      return true;
    }
    return (
      existing.name.trim().toLowerCase() === name.trim().toLowerCase() &&
      Number(existing.batch) === Number(batch)
    );
  });
}

function upsertLocalMember(member) {
  const idx = findMatchingMemberIndex(member.name, member.batch, member.phone);

  if (idx >= 0) {
    const prev = state.members[idx];
    const merged = { ...prev };
    Object.keys(member).forEach((key) => {
      const val = member[key];
      const isEmpty = Array.isArray(val) ? val.length === 0 : !val;
      if (!isEmpty) {
        merged[key] = val;
      }
    });
    state.members[idx] = merged;
  } else {
    state.members.push(member);
  }
  state.members = sortMembers(state.members);
}

function effectiveStatus(status, batch) {
  const now = new Date();
  // Graduation is in June; from July (month index >= 6) onward, that year's batch is alumni.
  const gradCutoff = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  if (Number.isFinite(Number(batch)) && Number(batch) <= gradCutoff) {
    return 'alumni';
  }
  return status === 'alumni' ? 'alumni' : 'current';
}

function slugifyName(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function findMemberByName(name) {
  const target = String(name || '').trim().toLowerCase();
  if (!target) return null;
  return state.members.find((m) => String(m.name || '').trim().toLowerCase() === target) || null;
}

function getMedalEntryId(entry, index) {
  if (entry.id) return String(entry.id).trim();
  const base = slugifyName(`${entry.year || ''}-${entry.event || ''}`);
  return base ? `${base}-${index}` : `medal-${index}`;
}

function formatMedalEntryText(entry) {
  const medal = String(entry.medal || 'Medal').trim();
  const event = String(entry.event || 'Inter-IIT').trim();
  const year = entry.year ? String(entry.year).trim() : '';
  const suffix = year && !event.includes(year) ? ` (${year})` : '';
  return `${medal}: ${event}${suffix}`;
}

function entryIncludesAthlete(entry, athleteName) {
  const target = String(athleteName || '').trim().toLowerCase();
  if (!target) return false;
  const legs = Array.isArray(entry.legs) ? entry.legs : [];
  if (legs.some((l) => String(l.athlete || '').trim().toLowerCase() === target)) {
    return true;
  }
  const winners = Array.isArray(entry.winners) ? entry.winners : [];
  return winners.some((w) => String(w || '').trim().toLowerCase() === target);
}

function medalTextMatchesEntry(text, entry) {
  if (!entry) return false;
  const lower = String(text || '').toLowerCase();
  const medal = String(entry.medal || '').trim().toLowerCase();
  const year = entry.year ? String(entry.year).trim() : '';
  const eventStem = String(entry.event || '')
    .replace(/\([^)]*\)/g, '')
    .trim()
    .toLowerCase();
  if (medal && !lower.includes(medal)) return false;
  if (year && !lower.includes(year)) return false;
  return Boolean(eventStem && lower.includes(eventStem));
}

function isRelayEventText(text) {
  return /\b(relay|4x\d+|medley)\b/i.test(String(text || ''));
}

function parseMedalString(rawText) {
  const raw = String(rawText || '').trim();
  const match = /^(gold|silver|bronze)\s*:\s*([^(]+?)(?:\s*\(([^)]+)\))?$/i.exec(raw);
  if (!match) return null;
  const medal = match[1].charAt(0).toUpperCase() + match[1].slice(1).toLowerCase();
  const eventBase = match[2].trim();
  const inner = match[3] || '';
  const yearMatch = /\b(20\d{2})\b/.exec(inner);
  if (!yearMatch) return null;
  const year = Number(yearMatch[1]);
  const perf = inner
    .replace(yearMatch[1], '')
    .replace(/^[\s,|]+|[\s,|]+$/g, '')
    .trim();
  return {
    medal,
    year,
    eventBase,
    eventStem: eventBase.toLowerCase(),
    perf,
    isRelay: isRelayEventText(eventBase),
  };
}

function getCombinedMedalEntries() {
  const combined = state.medalsEntries.map((entry, idx) => ({
    ...entry,
    id: getMedalEntryId(entry, idx),
    legs: Array.isArray(entry.legs) ? entry.legs.map((l) => ({ ...l })) : [],
    winners: Array.isArray(entry.winners) ? [...entry.winners] : [],
  }));

  const autoRelayMap = new Map();

  state.members.forEach((member) => {
    formatMedalsList(member.medals).forEach((rawText) => {
      const existing = combined.find((e) => medalTextMatchesEntry(rawText, e));
      if (existing) {
        if (isRelayEventText(existing.event) && !entryIncludesAthlete(existing, member.name)) {
          existing.legs.push({
            leg: `Leg ${existing.legs.length + 1}`,
            athlete: member.name,
          });
        }
        return;
      }

      const parsed = parseMedalString(rawText);
      if (!parsed || !parsed.isRelay) return;

      const key = `${parsed.medal.toLowerCase()}-${parsed.year}-${parsed.eventStem}`;
      if (!autoRelayMap.has(key)) {
        autoRelayMap.set(key, {
          id: slugifyName(`inter-iit-${parsed.year}-${parsed.eventStem}`),
          year: parsed.year,
          medal: parsed.medal,
          event: parsed.perf ? `${parsed.eventBase} (${parsed.perf})` : parsed.eventBase,
          meet: `Inter-IIT Sports Meet ${parsed.year}`,
          legs: [],
        });
      }
      const group = autoRelayMap.get(key);
      if (parsed.perf && !group.event.includes(parsed.perf)) {
        group.event = `${parsed.eventBase} (${parsed.perf})`;
      }
      if (!entryIncludesAthlete(group, member.name)) {
        group.legs.push({
          leg: `Leg ${group.legs.length + 1}`,
          athlete: member.name,
        });
      }
    });
  });

  const autoEntries = Array.from(autoRelayMap.values()).sort((a, b) => (Number(b.year) || 0) - (Number(a.year) || 0));
  return [...combined, ...autoEntries];
}

function getMemberMedalItems(member) {
  const items = [];
  const allEntries = getCombinedMedalEntries();

  // 1. Auto-inherit medals from medals.json & auto-clubbed relay entries listing this athlete
  allEntries.forEach((entry, idx) => {
    if (entryIncludesAthlete(entry, member.name)) {
      items.push({
        text: formatMedalEntryText(entry),
        entryId: entry.id,
        hasVideo: Boolean(entry.video),
        _entryIdx: idx,
      });
    }
  });

  // 2. Merge sheet-sourced member.medals without duplicating linked entries
  formatMedalsList(member.medals).forEach((rawText) => {
    const existingItem = items.find(
      (it) => it._entryIdx !== undefined && medalTextMatchesEntry(rawText, allEntries[it._entryIdx])
    );
    if (existingItem) {
      existingItem.text = rawText;
      return;
    }

    let linkedIdx = -1;
    allEntries.forEach((entry, idx) => {
      if (linkedIdx === -1 && medalTextMatchesEntry(rawText, entry)) {
        linkedIdx = idx;
      }
    });

    items.push({
      text: rawText,
      entryId: linkedIdx >= 0 ? allEntries[linkedIdx].id : '',
      hasVideo: linkedIdx >= 0 ? Boolean(allEntries[linkedIdx].video) : false,
    });
  });

  return items;
}

function createAthleteNameNode(name) {
  const cleanName = String(name || '').trim();
  const member = findMemberByName(cleanName);
  if (!member) {
    const span = document.createElement('span');
    span.className = 'relay-leg-name';
    span.textContent = cleanName;
    return span;
  }

  const slug = slugifyName(member.name);
  const link = document.createElement('a');
  link.className = 'relay-leg-link';
  link.href = `index.html?athlete=${encodeURIComponent(slug)}#card-${slug}`;
  link.textContent = cleanName;
  if (dom.grid) {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      focusAthleteBySlug(slug);
    });
  }
  return link;
}

function focusAthleteBySlug(slug) {
  if (!slug || !dom.grid) return;
  const member = state.members.find((m) => slugifyName(m.name) === slug);
  if (!member) return;

  state.activeStatus = member.status;
  state.activeDiscipline = 'all';
  state.activeBatch = 'all';
  state.searchQuery = '';
  if (dom.searchInput) dom.searchInput.value = '';
  if (dom.batchFilter) dom.batchFilter.value = 'all';
  refreshDirectoryUI();

  const card = document.getElementById(`card-${slug}`);
  if (!card) return;
  dom.grid.querySelectorAll('.athlete-card.is-targeted').forEach((el) => {
    el.classList.remove('is-targeted');
  });
  card.classList.add('is-targeted');
  card.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function applyAthleteDeepLink() {
  const params = new URLSearchParams(window.location.search);
  let targetSlug = slugifyName(params.get('athlete') || '');
  if (!targetSlug && window.location.hash.startsWith('#card-')) {
    targetSlug = slugifyName(window.location.hash.slice('#card-'.length));
  }
  if (targetSlug) {
    focusAthleteBySlug(targetSlug);
  }
}

function formatMedalsList(medals) {
  if (Array.isArray(medals)) {
    return medals.map((m) => String(m).trim()).filter(Boolean);
  }
  return String(medals || '')
    .split(/[;|]+/)
    .map((m) => m.trim())
    .filter(Boolean);
}

function parseEmbedVideoUrl(videoSrc) {
  let parsed;
  try {
    parsed = new URL(videoSrc);
  } catch {
    return '';
  }
  const host = parsed.hostname.toLowerCase();
  if (host === 'youtu.be' || host.endsWith('.youtu.be')) {
    const id = parsed.pathname.split('/').filter(Boolean)[0] || '';
    if (/^[a-zA-Z0-9_-]{6,32}$/.test(id)) {
      return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`;
    }
  }
  if (host === 'youtube.com' || host.endsWith('.youtube.com') || host === 'youtube-nocookie.com') {
    const parts = parsed.pathname.split('/').filter(Boolean);
    let id = '';
    if (parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live') {
      id = parts[1] || '';
    } else {
      id = parsed.searchParams.get('v') || '';
    }
    if (/^[a-zA-Z0-9_-]{6,32}$/.test(id)) {
      return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`;
    }
  }
  if (host === 'drive.google.com') {
    const fileMatch = /^\/file\/d\/([a-zA-Z0-9_-]+)/.exec(parsed.pathname);
    const id = (fileMatch && fileMatch[1]) || parsed.searchParams.get('id') || '';
    if (/^[a-zA-Z0-9_-]{10,120}$/.test(id)) {
      return `https://drive.google.com/file/d/${encodeURIComponent(id)}/preview`;
    }
  }
  return '';
}

function createExternalLinkIcon() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3');
  svg.appendChild(path);
  return svg;
}

/**
 * Render an inline player (<video> or YouTube/Drive iframe) together with a new-tab link.
 */
function createMedalVideoBlock(entry, videoClass) {
  const videoSrc = String((entry && entry.video) || '').trim();
  if (!videoSrc) return null;

  const isExternalHttp = /^https?:\/\//i.test(videoSrc);
  const isSafeRelative = !isExternalHttp && !/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(videoSrc) && !videoSrc.startsWith('//');
  const safeUrl = isExternalHttp ? safeHttpUrl(videoSrc) : (isSafeRelative ? videoSrc : '');
  if (!safeUrl) return null;

  const wrap = document.createElement('div');
  wrap.className = 'medal-video-wrap';

  const isDirectVideo = /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(safeUrl) || isSafeRelative;
  const embedUrl = !isDirectVideo ? parseEmbedVideoUrl(safeUrl) : '';

  if (isDirectVideo) {
    const video = document.createElement('video');
    video.className = videoClass;
    video.controls = true;
    video.playsInline = true;
    video.preload = 'metadata';
    if (entry.podiumPhoto) {
      video.poster = entry.podiumPhoto;
    }
    video.src = safeUrl;
    wrap.appendChild(video);
  } else if (embedUrl) {
    const frame = document.createElement('iframe');
    frame.className = `${videoClass} medal-video-embed`;
    frame.src = embedUrl;
    frame.title = `${entry.event || 'Inter-IIT Medal'} video`;
    frame.loading = 'lazy';
    frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen';
    frame.allowFullscreen = true;
    wrap.appendChild(frame);
  }

  const newTabLink = document.createElement('a');
  newTabLink.className = 'action-btn video-newtab-btn';
  newTabLink.href = safeUrl;
  newTabLink.target = '_blank';
  newTabLink.rel = 'noopener noreferrer';
  const label = document.createElement('span');
  label.textContent = (isDirectVideo || embedUrl) ? 'Open Video in New Tab' : 'Watch Performance Video';
  newTabLink.append(createExternalLinkIcon(), label);
  wrap.appendChild(newTabLink);

  return wrap;
}

function renderHeroSpotlight() {
  if (!dom.heroSpotlight || state.medalsEntries.length === 0) {
    return;
  }

  const entry = state.medalsEntries[0];
  const frag = document.createDocumentFragment();

  const head = document.createElement('div');
  head.className = 'medal-card-head';

  const medalRaw = String(entry.medal || 'Medal').trim();
  const tierClass = /silver/i.test(medalRaw)
    ? 'medal-tier-pill--silver'
    : /bronze/i.test(medalRaw)
      ? 'medal-tier-pill--bronze'
      : '';
  const tierPill = document.createElement('span');
  tierPill.className = `medal-tier-pill ${tierClass}`.trim();
  tierPill.textContent = medalRaw;
  head.appendChild(tierPill);

  const meetText = String(entry.meet || entry.year || '').trim();
  if (meetText) {
    const meetEl = document.createElement('span');
    meetEl.className = 'medal-meet';
    meetEl.textContent = meetText;
    head.appendChild(meetEl);
  }
  frag.appendChild(head);

  const title = document.createElement('h2');
  title.className = 'spotlight-title';
  title.textContent = entry.event || 'Inter-IIT Medal';
  frag.appendChild(title);

  const spotlightVideo = createMedalVideoBlock(entry, 'spotlight-video');
  if (spotlightVideo) {
    frag.appendChild(spotlightVideo);
  }

  if (entry.summary) {
    const summary = document.createElement('p');
    summary.className = 'medal-summary';
    summary.textContent = entry.summary;
    frag.appendChild(summary);
  }

  const legs = Array.isArray(entry.legs) ? entry.legs : [];
  if (legs.length > 0) {
    const list = document.createElement('ol');
    list.className = 'relay-legs';
    legs.forEach((item, index) => {
      const li = document.createElement('li');
      li.className = 'relay-leg-row';

      const legLabel = document.createElement('span');
      legLabel.className = 'relay-leg-num';
      legLabel.textContent = item.leg || `Leg ${index + 1}`;

      li.append(legLabel, createAthleteNameNode(item.athlete));
      list.appendChild(li);
    });
    frag.appendChild(list);
  }

  const link = document.createElement('a');
  link.href = 'medals.html';
  link.className = 'spotlight-link';
  link.textContent = 'All Inter-IIT Medals';
  frag.appendChild(link);

  dom.heroSpotlight.replaceChildren(frag);
}

function renderMedalsSection() {
  const entries = getCombinedMedalEntries();
  if (dom.countMedals) {
    dom.countMedals.textContent = String(entries.length);
  }
  if (!dom.medalsGrid) {
    return;
  }
  dom.medalsGrid.innerHTML = '';

  if (entries.length === 0) {
    if (dom.medalsEmpty) dom.medalsEmpty.hidden = false;
    return;
  }

  if (dom.medalsEmpty) dom.medalsEmpty.hidden = true;
  const frag = document.createDocumentFragment();

  entries.forEach((entry, entryIndex) => {
    const card = document.createElement('article');
    card.className = 'medal-card';
    const entryId = getMedalEntryId(entry, entryIndex);
    card.id = entryId;

    const head = document.createElement('div');
    head.className = 'medal-card-head';

    const medalRaw = String(entry.medal || 'Medal').trim();
    const tierClass = /silver/i.test(medalRaw)
      ? 'medal-tier-pill--silver'
      : /bronze/i.test(medalRaw)
        ? 'medal-tier-pill--bronze'
        : '';
    const tierPill = document.createElement('span');
    tierPill.className = `medal-tier-pill ${tierClass}`.trim();
    tierPill.appendChild(createSvgIcon('medal'));
    tierPill.appendChild(document.createTextNode(medalRaw));
    head.appendChild(tierPill);

    const headRight = document.createElement('div');
    headRight.className = 'medal-card-head-right';

    const meetStr = String(entry.meet || '').trim();
    const yearStr = entry.year ? String(entry.year).trim() : '';
    const meetText = meetStr && yearStr && !meetStr.includes(yearStr)
      ? `${meetStr} · ${yearStr}`
      : (meetStr || yearStr);
    if (meetText) {
      const meetEl = document.createElement('span');
      meetEl.className = 'medal-meet';
      meetEl.textContent = meetText;
      headRight.appendChild(meetEl);
    }

    if (dom.medalModal) {
      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn btn-secondary btn-sm medal-edit-btn';
      editBtn.textContent = 'Edit';
      editBtn.setAttribute('aria-label', `Edit ${entry.event || 'medal'} details`);
      editBtn.addEventListener('click', () => openMedalModal(entry, entryId));
      headRight.appendChild(editBtn);
    }

    head.appendChild(headRight);
    card.appendChild(head);

    const title = document.createElement('h3');
    title.className = 'medal-event-title';
    title.textContent = entry.event || 'Inter-IIT Event';
    card.appendChild(title);

    if (entry.podiumPhoto) {
      const photoBtn = document.createElement('button');
      photoBtn.type = 'button';
      photoBtn.className = 'medal-podium-btn';
      photoBtn.setAttribute('aria-label', `Enlarge podium photo for ${entry.event || 'medalists'}`);

      const img = document.createElement('img');
      img.className = 'medal-podium-img';
      img.loading = 'lazy';
      img.src = entry.podiumPhoto;
      img.alt = `${entry.event || 'Inter-IIT'} podium photo`;
      photoBtn.addEventListener('click', () => {
        dom.lightboxImg.src = img.currentSrc || entry.podiumPhoto;
        dom.lightboxImg.alt = img.alt;
        dom.lightboxCaption.textContent = `${medalRaw} — ${entry.event || ''}`.trim();
        dom.lightbox.showModal();
      });

      photoBtn.appendChild(img);
      card.appendChild(photoBtn);
    }

    const medalVideo = createMedalVideoBlock(entry, 'medal-video');
    if (medalVideo) {
      card.appendChild(medalVideo);
    }

    if (entry.summary) {
      const summary = document.createElement('p');
      summary.className = 'medal-summary';
      summary.textContent = entry.summary;
      card.appendChild(summary);
    }

    const legs = Array.isArray(entry.legs) ? entry.legs : [];
    if (legs.length > 0) {
      const list = document.createElement('ul');
      list.className = 'relay-legs';
      legs.forEach((item, index) => {
        const li = document.createElement('li');
        li.className = 'relay-leg-row';

        const legLabel = document.createElement('span');
        legLabel.className = 'relay-leg-num';
        legLabel.textContent = item.leg || `Leg ${index + 1}`;

        li.append(legLabel, createAthleteNameNode(item.athlete));
        if (item.note) {
          const noteEl = document.createElement('span');
          noteEl.className = 'relay-leg-note';
          noteEl.textContent = item.note;
          li.appendChild(noteEl);
        }
        list.appendChild(li);
      });
      card.appendChild(list);
    } else if (Array.isArray(entry.winners) && entry.winners.length > 0) {
      const winnersEl = document.createElement('p');
      winnersEl.className = 'card-pb medal-winners-line';
      winnersEl.appendChild(document.createTextNode('Medalists: '));
      entry.winners.forEach((winner, wIdx) => {
        if (wIdx > 0) winnersEl.appendChild(document.createTextNode(', '));
        winnersEl.appendChild(createAthleteNameNode(winner));
      });
      card.appendChild(winnersEl);
    }

    frag.appendChild(card);
  });

  dom.medalsGrid.appendChild(frag);
}

function sortMembers(members) {
  return members
    .map((m) => ({ ...m, status: effectiveStatus(m.status, m.batch) }))
    .sort((a, b) => {
      const statusOrder = (s) => (s === 'current' ? 0 : 1);
      const diffStatus = statusOrder(a.status) - statusOrder(b.status);
      if (diffStatus !== 0) return diffStatus;

      const diffBatch = (Number(b.batch) || 0) - (Number(a.batch) || 0);
      if (diffBatch !== 0) return diffBatch;

      return String(a.name || '').localeCompare(String(b.name || ''));
    });
}
