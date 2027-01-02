/* Personal overview and shared navigation; private records remain in the planner. */
(() => {
  const icon = name => {
    const paths = {
      menu: 'M4 6h16M4 12h16M4 18h16',
      close: 'm6 6 12 12M6 18 18 6',
      palette: 'M12 3a9 9 0 1 0 0 18h1.5a1.5 1.5 0 0 0 1.1-2.5 1.5 1.5 0 0 1 1.1-2.5H17a4 4 0 0 0 4-4 9 9 0 0 0-9-9zM7 10h.01M9 6h.01M14 6h.01M17 10h.01',
      bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4',
      search: 'm21 21-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
      book: 'M12 5C8 2 4 3 3 4v15c3-2 6-1 9 1 3-2 6-3 9-1V4c-3-2-6-1-9 1v15',
      bookOpen: 'M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z',
      cap: 'M22 10 12 5 2 10l10 5 10-5zM6 12v5c3 2.5 9 2.5 12 0v-5M22 10v6',
      calendar: 'M4 5h16v16H4zM8 3v4M16 3v4M4 10h16',
      check: 'M5 12l4 4L19 6',
      checkBox: 'M4 4h16v16H4zM8.5 12l2.5 2.5L15.5 9.5',
      home: 'm3 10 9-7 9 7M5 9v12h14V9M9 21v-7h6v7',
      group: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 4a4 4 0 0 1 0 8M22 21v-2a4 4 0 0 0-3-4M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
      chart: 'M4 3v18h17M8 16v-4M13 16V8M18 16V5',
      user: 'M20 21v-2a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5v2M16 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
      grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
      compass: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM16.24 7.76l-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z',
      clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
      fileText: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h6',
      pen: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z',
      target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12.2v-.4',
      award: 'M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM8.5 13 7 21l5-3 5 3-1.5-8',
      activity: 'M22 12h-4l-3 9L9 3l-3 9H2',
      play: 'M6 4l14 8-14 8V4z',
      layers: 'M12 2 2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
      rotate: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5',
      board: 'M3 4h18v12H3zM8 20h8M12 16v4M7 9h4M7 12h10',
      wallet: 'M2 5h20v14H2zM16 12h2M2 10h20',
      sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41',
      settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z',
      download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
      shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
      chevron: 'm9 18 6-6-6-6',
      info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01',
    };
    return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name] || paths.grid}"/></svg>`;
  };

  // Full original sidebar toolset restored with original names, organized into live collapsible groups.
  const sections = [
    {
      id: 'core',
      label: 'Workspace',
      collapsible: false,
      links: [
        ['dashboard', 'Home', 'home'],
        ['academicworld', 'Academic World', 'compass'],
        ['academics', 'My Timetable', 'calendar'],
        ['classes', 'My Classes', 'clock'],
        ['daytodo', 'My day to-do', 'checkBox'],
      ],
    },
    {
      id: 'study',
      label: 'Study & library',
      collapsible: true,
      defaultOpen: true,
      links: [
        ['learning', 'Learning Studio', 'target'],
        ['revision', 'Revision room', 'rotate'],
        ['questions', 'Past questions', 'fileText'],
        ['visualboard', 'Visual Study Board', 'board'],
        ['youtube', 'Learning videos', 'play'],
        ['notebook', 'Class Notebook', 'pen'],
        ['library', 'Academic Library', 'bookOpen'],
        ['subjects', 'My Subjects', 'book'],
        ['resources', 'Modules & resources', 'layers'],
        ['study', 'Study Together', 'group'],
      ],
    },
    {
      id: 'pbl',
      label: 'PBL Centre',
      collapsible: true,
      defaultOpen: false,
      links: [
        ['pbl', 'PBL Overview', 'group'],
        ['cases', 'PBL Case journals', 'fileText'],
        ['calendar', 'PBL timetable & roles', 'calendar'],
        ['roletimetable', 'Role schedule', 'clock'],
        ['pblrotation', 'Role rotation', 'rotate'],
        ['secretary', 'Secretary minutes', 'pen'],
        ['tasks', 'Tasks & research', 'checkBox'],
        ['guide', 'PBL field guide', 'info'],
      ],
    },
    {
      id: 'progress',
      label: 'Progress & tracking',
      collapsible: true,
      defaultOpen: false,
      links: [
        ['progress', 'My Progress', 'chart'],
        ['assignments', 'Assignments & exams', 'check'],
        ['examtracker', 'Exam results & resits', 'award'],
        ['attendance', 'Attendance tracker', 'calendar'],
        ['countdown', 'Revision countdown', 'clock'],
        ['weaktopics', 'Topics to strengthen', 'target'],
        ['practicallog', 'Practical skills log', 'activity'],
        ['performance', 'Semester performance', 'chart'],
      ],
    },
    {
      id: 'personal',
      label: 'Personal planning',
      collapsible: true,
      defaultOpen: false,
      links: [
        ['goals', 'Academic Goals', 'award'],
        ['weekend', 'Weekend review', 'sun'],
        ['finance', 'Personal finance', 'wallet'],
      ],
    },
  ];
  const hubs = [
    { parent: 'academics', links: [['academics', 'My Timetable'], ['classes', 'My Classes'], ['study', 'Study Together']] },
    { parent: 'daytodo', links: [['daytodo', 'My day to-do'], ['tasks', 'Tasks & research'], ['assignments', 'Assignments & exams']] },
    { parent: 'learning', links: [['learning', 'Learning Studio'], ['revision', 'Revision room'], ['questions', 'Past questions'], ['visualboard', 'Visual Study Board'], ['youtube', 'Learning videos']] },
    { parent: 'library', links: [['library', 'Academic Library'], ['subjects', 'My Subjects'], ['resources', 'Modules & resources']] },
    { parent: 'pbl', links: [['pbl', 'PBL Overview'], ['cases', 'PBL Case journals'], ['calendar', 'PBL timetable & roles'], ['roletimetable', 'Role schedule'], ['pblrotation', 'Role rotation'], ['secretary', 'Secretary minutes'], ['guide', 'PBL field guide']] },
    { parent: 'progress', links: [['progress', 'My Progress'], ['examtracker', 'Exam results & resits'], ['attendance', 'Attendance tracker'], ['countdown', 'Revision countdown'], ['weaktopics', 'Topics to strengthen'], ['practicallog', 'Practical skills log'], ['performance', 'Semester performance']] },
    { parent: 'goals', links: [['goals', 'Academic Goals'], ['weekend', 'Weekend review'], ['finance', 'Personal finance'], ['academicworld', 'Academic World']] },
    { parent: 'settings', links: [['settings', 'Settings & backup'], ['backup', 'Backup & restore']] },
  ];

  function sidebarGroupState() {
    if (!db.settings) db.settings = {};
    if (!db.settings.sidebarGroups || typeof db.settings.sidebarGroups !== 'object') {
      db.settings.sidebarGroups = {};
    }
    return db.settings.sidebarGroups;
  }
  function isGroupOpen(section) {
    if (!section.collapsible) return true;
    const saved = sidebarGroupState()[section.id];
    if (typeof saved === 'boolean') return saved;
    return Boolean(section.defaultOpen);
  }
  function sectionForPage(slug) {
    const target = slug === 'workspace' ? 'cases' : slug;
    return sections.find(sec => sec.links.some(([s]) => s === target)) || null;
  }

  const sidebar = $('#sidebar');
  const brand = sidebar.querySelector('.brand');
  brand.innerHTML = `<div class="sb-brand-copy"><b>My Medical School</b></div><button class="icon-btn drawer-close" aria-label="Close menu">${icon('close')}</button>`;
  sidebar.querySelectorAll('.side-label,.side-note,.side-foot').forEach(el => el.remove());

  const primaryNav = sidebar.querySelector('.nav:not(.legacy-account)');
  primaryNav.setAttribute('aria-label', 'Main navigation');
  primaryNav.innerHTML = sections.map(section => {
    const open = isGroupOpen(section);
    const itemsHtml = section.links.map(([slug, title, mark]) => `<button type="button" class="sb-item" data-page="${slug}">${icon(mark)}<span class="sb-item-text">${esc(title)}</span><span class="sb-count" data-sb-count="${slug}" hidden></span></button>`).join('');
    if (!section.collapsible) {
      return `<div class="nav-section sb-section sb-core" data-sb-section="${section.id}"><div class="sb-items">${itemsHtml}</div></div>`;
    }
    return `<div class="nav-section sb-section${open ? ' is-open' : ''}" data-sb-section="${section.id}">
      <button type="button" class="sb-group-toggle" data-sb-toggle="${section.id}" aria-expanded="${open ? 'true' : 'false'}">
        <span class="sb-group-label">${esc(section.label)}</span>
        <span class="sb-group-meta"><span class="sb-group-dot" data-sb-group-count="${section.id}" hidden></span><span class="sb-chevron" aria-hidden="true">${icon('chevron')}</span></span>
      </button>
      <div class="sb-items"${open ? '' : ' hidden'}>${itemsHtml}</div>
    </div>`;
  }).join('');

  const accountNav = sidebar.querySelector('.legacy-account');
  accountNav.insertAdjacentHTML('afterbegin', `<button type="button" class="sb-item" data-open-profile>${icon('user')}<span class="sb-item-text">Profile</span></button>`);
  accountNav.querySelector('form').insertAdjacentHTML('beforebegin', `<button type="button" class="sb-item" data-page="settings">${icon('settings')}<span class="sb-item-text">Settings &amp; backup</span></button><button type="button" class="sb-item" data-page="backup">${icon('download')}<span class="sb-item-text">Backup &amp; restore</span></button>`);
  const examLink = accountNav.querySelector('a[href="/exam-prep"]');
  if (examLink) {
    examLink.className = 'sb-item legacy-account-link';
    examLink.setAttribute('aria-label', 'Exam Prep');
    examLink.innerHTML = `${icon('book')}<span class="sb-item-text">Exam Prep</span>`;
    primaryNav.querySelector('.sb-core .sb-items').children[0].after(examLink);
  }
  const liveLink = accountNav.querySelector('a[href="/live-assessments"]');
  if (liveLink) {
    liveLink.className = 'sb-item legacy-account-link';
    liveLink.setAttribute('aria-label', 'Live Assessments');
    liveLink.innerHTML = `${icon('calendar')}<span class="sb-item-text">Live Assessments</span>`;
    if (examLink) examLink.after(liveLink);
  }
  const adminLink = accountNav.querySelector('a[href="/admin"], a[href="/admin/roster"]');
  if (adminLink) {
    adminLink.setAttribute('href', '/admin');
    adminLink.innerHTML = `${icon('shield')}<span class="sb-item-text">Admin Console</span>`;
  }
  sidebar.append(accountNav);

  primaryNav.addEventListener('click', event => {
    const toggle = event.target.closest('[data-sb-toggle]');
    if (!toggle) return;
    event.preventDefault();
    const id = toggle.dataset.sbToggle;
    const secEl = toggle.closest('.sb-section');
    const itemsWrap = secEl?.querySelector('.sb-items');
    const next = toggle.getAttribute('aria-expanded') !== 'true';
    sidebarGroupState()[id] = next;
    save();
    secEl?.classList.toggle('is-open', next);
    toggle.setAttribute('aria-expanded', next ? 'true' : 'false');
    if (itemsWrap) itemsWrap.hidden = !next;
  });

  function syncSidebarLive() {
    const today = isoToday();
    const counts = {
      daytodo: (db.dayTodos || []).filter(t => !t.done && (t.date || today) <= today).length,
      tasks: (db.tasks || []).filter(t => !t.done).length,
      assignments: (db.assignmentItems || []).filter(a => a.status !== 'Completed').length,
      revision: (db.reviews || []).filter(r => !r.completed && r.next && r.next <= today).length,
      cases: (db.cases || []).length,
      countdown: (db.examSchedule || []).filter(e => e.date && e.date >= today).length,
      weaktopics: (db.weakTopics || []).filter(t => t.status !== 'Mastered').length,
      goals: (db.academicGoals || []).filter(g => !g.done).length,
    };
    const timer = typeof lsTimerState === 'function' ? lsTimerState() : null;
    const isRunning = Boolean(timer?.running);

    primaryNav.querySelectorAll('[data-sb-count]').forEach(el => {
      const key = el.dataset.sbCount;
      if (key === 'learning' && isRunning && typeof lsClockText === 'function' && typeof lsSecondsLeft === 'function') {
        el.textContent = lsClockText(lsSecondsLeft());
        el.className = 'sb-count is-live';
        el.hidden = false;
        return;
      }
      const n = counts[key] || 0;
      el.className = 'sb-count';
      if (n > 0) {
        el.textContent = n > 99 ? '99+' : String(n);
        el.hidden = false;
      } else {
        el.textContent = '';
        el.hidden = true;
      }
    });

    const groupTotals = {
      study: (counts.revision || 0) + (isRunning ? 1 : 0),
      pbl: counts.tasks || 0,
      progress: (counts.assignments || 0) + (counts.weaktopics || 0),
      personal: counts.goals || 0,
    };
    primaryNav.querySelectorAll('[data-sb-group-count]').forEach(el => {
      const n = groupTotals[el.dataset.sbGroupCount] || 0;
      if (n > 0) {
        el.textContent = n > 99 ? '99+' : String(n);
        el.hidden = false;
      } else {
        el.textContent = '';
        el.hidden = true;
      }
    });
  }

  function ensureActiveGroupExpanded() {
    const activeSec = sectionForPage(page);
    if (!activeSec || !activeSec.collapsible) return;
    const secEl = primaryNav.querySelector(`[data-sb-section="${activeSec.id}"]`);
    const itemsWrap = secEl?.querySelector('.sb-items');
    const toggle = secEl?.querySelector('.sb-group-toggle');
    if (secEl && !secEl.classList.contains('is-open')) {
      secEl.classList.add('is-open');
      if (itemsWrap) itemsWrap.hidden = false;
      if (toggle) toggle.setAttribute('aria-expanded', 'true');
      sidebarGroupState()[activeSec.id] = true;
    }
  }

  const menu = $('#menuBtn');
  const mobile = matchMedia('(max-width:1024px)');
  menu.innerHTML = icon('menu');
  menu.setAttribute('aria-controls', 'sidebar');
  menu.setAttribute('aria-label', 'Toggle sidebar');

  function updateSidebar() {
    const expanded = mobile.matches ? sidebar.classList.contains('open') : !db.settings.sidebarCollapsed;
    document.documentElement.classList.toggle('sidebar-collapsed', !!db.settings.sidebarCollapsed);
    sidebar.inert = !expanded;
    menu.setAttribute('aria-expanded', String(expanded));
    menu.hidden = expanded;
    document.querySelector('.main').inert = mobile.matches && expanded;
    document.querySelector('.mobile-dock').inert = mobile.matches && expanded;
    if (mobile.matches && expanded) {
      sidebar.setAttribute('role', 'dialog');
      sidebar.setAttribute('aria-modal', 'true');
      sidebar.setAttribute('aria-label', 'Navigation');
    } else {
      sidebar.removeAttribute('role');
      sidebar.removeAttribute('aria-modal');
      sidebar.removeAttribute('aria-label');
    }
  }
  openDrawer = function () {
    if (mobile.matches) {
      sidebar.classList.add('open');
      $('#drawerBackdrop').classList.add('show');
      document.body.classList.add('drawer-open');
    } else {
      db.settings.sidebarCollapsed = false;
      save();
    }
    updateSidebar();
    brand.querySelector('button').focus();
  };
  // Navigating closes a mobile drawer, but leaves the desktop sidebar in place.
  closeDrawer = function () {
    const hadFocus = sidebar.contains(document.activeElement);
    sidebar.classList.remove('open');
    $('#drawerBackdrop').classList.remove('show');
    document.body.classList.remove('drawer-open');
    updateSidebar();
    if (mobile.matches && hadFocus) menu.focus();
  };
  function toggleSidebar() {
    if (mobile.matches) {
      if (sidebar.classList.contains('open')) closeDrawer(); else openDrawer();
    } else {
      db.settings.sidebarCollapsed = !db.settings.sidebarCollapsed;
      save();
      updateSidebar();
      if (db.settings.sidebarCollapsed) menu.focus(); else brand.querySelector('button').focus();
    }
  }
  menu.onclick = toggleSidebar;
  brand.querySelector('button').onclick = () => {
    if (mobile.matches) closeDrawer();
    else { db.settings.sidebarCollapsed = true; save(); updateSidebar(); menu.focus(); }
  };
  $('#drawerBackdrop').onclick = closeDrawer;
  mobile.addEventListener('change', closeDrawer);
  document.addEventListener('keydown', event => {
    if (!mobile.matches || !sidebar.classList.contains('open')) return;
    if (event.key === 'Escape') { closeDrawer(); menu.focus(); }
    if (event.key === 'Tab') {
      const controls = [...sidebar.querySelectorAll('button,a[href]')].filter(el => !el.disabled);
      const first = controls[0], last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });

  const dock = $('.mobile-dock');
  dock.setAttribute('aria-label', 'Mobile navigation');
  const dockItems = [
    ['dashboard', 'Home', 'home'],
    ['academics', 'Timetable', 'calendar'],
    ['learning', 'Study', 'bookOpen'],
    ['pbl', 'PBL', 'group'],
    ['exam-prep', 'Exam Prep', 'cap'],
  ];
  dock.innerHTML = dockItems.map(([slug, title, mark]) => `<button type="button" data-page="${slug}">${icon(mark)}<small>${title}</small></button>`).join('');
  const examDockButton = dock.querySelector('[data-page="exam-prep"]');
  examDockButton.removeAttribute('data-page');
  examDockButton.onclick = () => location.assign('/exam-prep');
  updateSidebar();

  const theme = document.createElement('button');
  theme.className = 'icon-btn';
  theme.id = 'homeTheme';
  theme.setAttribute('aria-label', 'Choose theme');
  theme.setAttribute('aria-haspopup', 'dialog');
  theme.innerHTML = icon('palette');
  theme.onclick = () => window.mmsThemes.open();
  $('.top-right').prepend(theme);
  const topbarSearchWrap = document.createElement('div');
  topbarSearchWrap.className = 'topbar-search-wrap';
  topbarSearchWrap.innerHTML = `<label class="topbar-search" for="homeSearch">${icon('search')}<input id="homeSearch" type="search" placeholder="Search workspace" aria-label="Search your workspace" autocomplete="off"></label><div id="homeSearchResults" class="topbar-search-results" aria-live="polite"></div>`;
  $('.top-right').before(topbarSearchWrap);
  const topbarSearchInput = topbarSearchWrap.querySelector('#homeSearch');
  const topbarSearchResults = topbarSearchWrap.querySelector('#homeSearchResults');
  function closeTopbarSearch(clearValue) {
    if (clearValue) topbarSearchInput.value = '';
    topbarSearchResults.innerHTML = '';
  }
  topbarSearchInput.oninput = () => {
    const query = topbarSearchInput.value.trim().toLowerCase();
    const routes = [...sections.flatMap(s => s.links), ...hubs.flatMap(h => h.links), ['notebook', 'Class notebook']];
    const seen = new Set();
    const matches = query ? routes.filter(([slug, title]) => {
      if (seen.has(slug) || !title.toLowerCase().includes(query)) return false;
      seen.add(slug);
      return true;
    }).slice(0, 6) : [];
    topbarSearchResults.innerHTML = matches.map(([slug, title]) => `<button type="button" data-page="${slug}">${esc(title)}<span aria-hidden="true">→</span></button>`).join('') || (query ? '<p>No matching pages. Try “notes”, “tasks” or “PBL”.</p>' : '');
  };
  topbarSearchInput.addEventListener('keydown', event => {
    if (event.key === 'Escape') { closeTopbarSearch(true); topbarSearchInput.blur(); }
  });
  topbarSearchResults.addEventListener('click', event => {
    if (event.target.closest('button[data-page]')) {
      closeTopbarSearch(true);
      topbarSearchInput.blur();
    }
  });
  document.addEventListener('click', event => {
    if (!topbarSearchWrap.contains(event.target)) closeTopbarSearch(false);
  });
  $('.avatar')?.remove();
  const notifState = { filter: 'all', showRead: false };
  const notifIconMap = {
    alert: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/></svg>',
    calendar: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    check: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="m8 12 3 3 5-6"/></svg>',
    clock: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    users: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    book: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    wallet: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M16 12h2M2 10h20"/></svg>',
  };

  function getReadNotifs() {
    if (!db.settings) db.settings = {};
    if (!db.settings.readNotifications || typeof db.settings.readNotifications !== 'object') {
      db.settings.readNotifications = {};
    }
    return db.settings.readNotifications;
  }

  function collectNotifications() {
    const today = isoToday();
    const soon = addDaysIso(today, 3);
    const weekAhead = addDaysIso(today, 7);
    const readMap = getReadNotifs();
    const list = [];
    const seen = new Set();
    const push = item => {
      if (!item || !item.key || seen.has(item.key)) return;
      seen.add(item.key);
      list.push({ ...item, read: Boolean(readMap[item.key]) });
    };

    // Day to-dos (overdue or today)
    (db.dayTodos || []).forEach(t => {
      if (t.done || !t.title) return;
      const d = t.date || today;
      if (d < today) {
        push({
          key: `todo:${t.id}:${d}`,
          bucket: 'overdue',
          icon: 'alert',
          title: t.title,
          source: 'My day',
          meta: `Overdue · ${fmt(d)}`,
          page: 'daytodo',
          sortKey: `0_${d}`,
        });
      } else if (d === today) {
        push({
          key: `todo:${t.id}:${d}`,
          bucket: 'today',
          icon: 'check',
          title: t.title,
          source: 'My day',
          meta: t.time ? `Today · ${t.time}` : 'Today · To-do',
          page: 'daytodo',
          sortKey: `1_${t.time || '23:59'}`,
        });
      }
    });

    // PBL research tasks (overdue, today, next 3 days)
    (db.tasks || []).forEach(t => {
      if (t.done || !t.due) return;
      if (t.due < today) {
        push({
          key: `task:${t.id}:${t.due}`,
          bucket: 'overdue',
          icon: 'alert',
          title: t.title,
          source: 'Research task',
          meta: `Overdue · Due ${fmt(t.due)}`,
          page: 'tasks',
          sortKey: `0_${t.due}`,
        });
      } else if (t.due === today) {
        push({
          key: `task:${t.id}:${t.due}`,
          bucket: 'today',
          icon: 'users',
          title: t.title,
          source: 'Research task',
          meta: 'Due today · PBL task',
          page: 'tasks',
          sortKey: '1_09:00',
        });
      } else if (t.due <= soon) {
        push({
          key: `task:${t.id}:${t.due}`,
          bucket: 'upcoming',
          icon: 'clock',
          title: t.title,
          source: 'Research task',
          meta: `Due ${fmt(t.due)}`,
          page: 'tasks',
          sortKey: `2_${t.due}`,
        });
      }
    });

    // Assignments & exams (overdue, today, next 3 days)
    (db.assignmentItems || []).forEach(a => {
      if (a.status === 'Completed' || !a.due) return;
      const kind = a.type || 'Assignment';
      if (a.due < today) {
        push({
          key: `asgn:${a.id}:${a.due}`,
          bucket: 'overdue',
          icon: 'alert',
          title: a.title,
          source: kind,
          meta: `Overdue · ${kind} · Due ${fmt(a.due)}`,
          page: 'assignments',
          sortKey: `0_${a.due}`,
        });
      } else if (a.due === today) {
        push({
          key: `asgn:${a.id}:${a.due}`,
          bucket: 'today',
          icon: 'calendar',
          title: a.title,
          source: kind,
          meta: `Due today · ${kind}`,
          page: 'assignments',
          sortKey: '1_08:00',
        });
      } else if (a.due <= soon) {
        push({
          key: `asgn:${a.id}:${a.due}`,
          bucket: 'upcoming',
          icon: 'calendar',
          title: a.title,
          source: kind,
          meta: `${kind} · Due ${fmt(a.due)}`,
          page: 'assignments',
          sortKey: `2_${a.due}`,
        });
      }
    });

    // Spaced revision queue (due today or overdue)
    (db.reviews || []).forEach(r => {
      if (r.completed || !r.next) return;
      if (r.next <= today) {
        push({
          key: `rev:${r.id}:${r.next}`,
          bucket: r.next < today ? 'overdue' : 'today',
          icon: 'book',
          title: r.topic || 'Revision item',
          source: 'Spaced revision',
          meta: r.next < today ? `Overdue · ${r.module || 'Study'}` : `Due today · ${r.module || 'Study'}`,
          page: 'learning',
          sortKey: r.next < today ? `0_${r.next}` : '1_10:00',
        });
      }
    });

    // Today's & tomorrow's scheduled classes / events
    const tomorrow = addDaysIso(today, 1);
    const activities = typeof v6allActivities === 'function' ? v6allActivities() : [];
    activities.forEach(ev => {
      const d = ev.date || ev.due;
      if (!d || ev.source === 'Assignment' || ev.type === 'Assignment' || ev.type === 'Exam') return;
      if (d === today) {
        push({
          key: `ev:${ev.id || ev.title}:${d}`,
          bucket: 'today',
          icon: /pbl/i.test(String(ev.type || ev.source || '')) ? 'users' : 'calendar',
          title: ev.title,
          source: ev.type || ev.source || 'Schedule',
          meta: [ev.time || 'Today', ev.venue || ev.module || ''].filter(Boolean).join(' · '),
          page: /pbl/i.test(String(ev.type || ev.source || '')) ? 'calendar' : 'academics',
          sortKey: `1_${ev.time || '12:00'}`,
        });
      } else if (d === tomorrow) {
        push({
          key: `ev:${ev.id || ev.title}:${d}`,
          bucket: 'upcoming',
          icon: /pbl/i.test(String(ev.type || ev.source || '')) ? 'users' : 'calendar',
          title: ev.title,
          source: ev.type || ev.source || 'Schedule',
          meta: ['Tomorrow', ev.time || '', ev.venue || ev.module || ''].filter(Boolean).join(' · '),
          page: /pbl/i.test(String(ev.type || ev.source || '')) ? 'calendar' : 'academics',
          sortKey: `2_${d}_${ev.time || '12:00'}`,
        });
      }
    });

    // Recurring payments due within 7 days
    (db.recurringPayments || []).forEach(r => {
      const d = r.nextDate || r.due;
      if (!d || d > weekAhead) return;
      const bucket = d < today ? 'overdue' : d === today ? 'today' : 'upcoming';
      push({
        key: `pay:${r.id}:${d}`,
        bucket,
        icon: 'wallet',
        title: r.title,
        source: 'Payment',
        meta: bucket === 'overdue' ? `Payment overdue · ${fmt(d)}` : bucket === 'today' ? 'Payment due today' : `Payment due ${fmt(d)}`,
        page: 'finance',
        sortKey: bucket === 'overdue' ? `0_${d}` : bucket === 'today' ? '1_18:00' : `2_${d}`,
      });
    });

    return list.sort((a, b) => Number(a.read) - Number(b.read) || a.sortKey.localeCompare(b.sortKey));
  }

  function syncNotifyBadge() {
    const btn = $('#notifyBtn');
    if (!btn) return;
    const all = collectNotifications();
    const unread = all.filter(x => !x.read).length;
    btn.classList.add('notif-trigger');
    btn.setAttribute('aria-label', unread ? `Notifications (${unread} unread)` : 'Notifications');
    btn.innerHTML = icon('bell') + (unread ? `<span class="notif-badge" aria-hidden="true">${unread > 9 ? '9+' : unread}</span>` : '');
  }

  function renderNotificationsDialog() {
    const all = collectNotifications();
    const unreadAll = all.filter(x => !x.read).length;
    const counts = {
      all: all.length,
      overdue: all.filter(x => x.bucket === 'overdue').length,
      today: all.filter(x => x.bucket === 'today').length,
      upcoming: all.filter(x => x.bucket === 'upcoming').length,
    };
    const filtered = all.filter(item => {
      if (notifState.filter !== 'all' && item.bucket !== notifState.filter) return false;
      if (!notifState.showRead && item.read) return false;
      return true;
    });
    const readCount = all.filter(x => x.read).length;
    const perm = 'Notification' in window ? Notification.permission : 'unsupported';
    const permLabel = perm === 'granted' ? 'Browser alerts on' : perm === 'denied' ? 'Blocked in browser settings' : perm === 'unsupported' ? 'Not supported in this browser' : 'Browser alerts off';

    const notifDialog = (() => {
      let el = document.getElementById('notifDialog');
      if (!el) {
        el = document.createElement('dialog');
        el.id = 'notifDialog';
        el.className = 'notif-dialog';
        el.setAttribute('aria-label', 'Notifications');
        el.addEventListener('click', event => {
          if (event.target === el) el.close();
        });
        document.body.appendChild(el);
      }
      return el;
    })();

    notifDialog.innerHTML = `<div class="notif-center">
      <div class="notif-head">
        <div class="notif-head-copy">
          <h2>Notifications</h2>
          <p>${unreadAll ? `${unreadAll} unread ${unreadAll === 1 ? 'reminder' : 'reminders'}` : 'All caught up'}</p>
        </div>
        <button type="button" class="notif-close" id="closeNotices" aria-label="Close notifications">${icon('close')}</button>
      </div>
      <div class="notif-tabs" role="tablist" aria-label="Filter notifications">
        ${[['all', 'All'], ['overdue', 'Overdue'], ['today', 'Today'], ['upcoming', 'Soon']].map(([key, label]) => `
          <button type="button" role="tab" aria-selected="${notifState.filter === key ? 'true' : 'false'}" class="notif-tab${notifState.filter === key ? ' is-active' : ''}" data-notif-filter="${key}">
            <span>${label}</span>${counts[key] ? `<small>${counts[key] > 99 ? '99+' : counts[key]}</small>` : ''}
          </button>
        `).join('')}
      </div>
      ${(unreadAll > 0 || readCount > 0) ? `<div class="notif-toolbar">
        ${readCount > 0 ? `<button type="button" class="notif-text-btn" data-notif-show-read>${notifState.showRead ? 'Hide read' : `Show read (${readCount})`}</button>` : '<span></span>'}
        <div class="notif-toolbar-right">
          ${unreadAll > 0 ? '<button type="button" class="notif-text-btn is-accent" data-notif-mark-all>Mark all read</button>' : ''}
          ${readCount > 0 ? '<button type="button" class="notif-text-btn" data-notif-reset-read>Restore all</button>' : ''}
        </div>
      </div>` : ''}
      <div class="notif-list">
        ${filtered.length ? filtered.map(item => `<div class="notif-item is-${item.bucket}${item.read ? ' is-read' : ''}">
          <button type="button" class="notif-item-main" data-notif-open="${esc(item.key)}" data-notif-page="${esc(item.page)}">
            <span class="notif-item-icon">${notifIconMap[item.icon] || notifIconMap.calendar}</span>
            <span class="notif-item-copy">
              <b>${esc(item.title)}</b>
              <small>${esc(item.meta)}</small>
            </span>
          </button>
          ${!item.read ? `<button type="button" class="notif-mark-btn" data-notif-read="${esc(item.key)}" aria-label="Mark ${esc(item.title)} as read" title="Mark read">${icon('check')}</button>` : '<span class="notif-read-label">Read</span>'}
        </div>`).join('') : `<div class="notif-empty">
          <b>${notifState.filter === 'all' ? 'You’re all caught up' : `No ${notifState.filter === 'upcoming' ? 'upcoming' : notifState.filter} reminders`}</b>
          <p>${readCount && !notifState.showRead ? 'Earlier items are marked read.' : 'Upcoming classes, tasks, revisions and payments appear here automatically.'}</p>
        </div>`}
      </div>
      <div class="notif-foot">
        <div class="notif-perm-copy">
          <b>${permLabel}</b>
          <small>${perm === 'granted' ? 'Due reminders notify while this app is open.' : perm === 'denied' ? 'Allow notifications in your browser site settings.' : 'Get timely alerts for classes, tasks and revisions.'}</small>
        </div>
        ${perm === 'default' ? '<button type="button" class="button primary notif-enable-btn" id="enableNotices">Enable alerts</button>' : ''}
      </div>
    </div>`;

    notifDialog.querySelector('#closeNotices').onclick = () => notifDialog.close();
    notifDialog.querySelector('#enableNotices')?.addEventListener('click', () => {
      if (!('Notification' in window)) return;
      Notification.requestPermission().then(p => {
        notify(p === 'granted' ? 'Browser alerts enabled.' : 'Permission not granted.');
        renderNotificationsDialog();
      });
    });
    notifDialog.querySelectorAll('[data-notif-filter]').forEach(btn => {
      btn.onclick = () => {
        notifState.filter = btn.dataset.notifFilter;
        renderNotificationsDialog();
      };
    });
    notifDialog.querySelector('[data-notif-show-read]')?.addEventListener('click', () => {
      notifState.showRead = !notifState.showRead;
      renderNotificationsDialog();
    });
    notifDialog.querySelector('[data-notif-mark-all]')?.addEventListener('click', () => {
      const readMap = getReadNotifs();
      all.forEach(item => { readMap[item.key] = true; });
      save();
      syncNotifyBadge();
      renderNotificationsDialog();
      notify('All notifications marked read.');
    });
    notifDialog.querySelector('[data-notif-reset-read]')?.addEventListener('click', () => {
      db.settings.readNotifications = {};
      save();
      syncNotifyBadge();
      renderNotificationsDialog();
    });
    notifDialog.querySelectorAll('[data-notif-read]').forEach(btn => {
      btn.onclick = () => {
        getReadNotifs()[btn.dataset.notifRead] = true;
        save();
        syncNotifyBadge();
        renderNotificationsDialog();
      };
    });
    notifDialog.querySelectorAll('[data-notif-open]').forEach(btn => {
      btn.onclick = () => {
        getReadNotifs()[btn.dataset.notifOpen] = true;
        save();
        syncNotifyBadge();
        notifDialog.close();
        const targetPage = btn.dataset.notifPage;
        if (targetPage) {
          page = targetPage;
          render();
          window.scrollTo(0, 0);
        }
      };
    });
    return notifDialog;
  }

  // Upgrade toast to prevent overlap/flicker and add accessible live announcement.
  let __toastTimer;
  notify = function (message) {
    const t = $('#toast');
    if (!t) return;
    t.setAttribute('role', 'status');
    t.setAttribute('aria-live', 'polite');
    t.textContent = String(message || '');
    t.classList.add('show');
    clearTimeout(__toastTimer);
    __toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
  };

  syncNotifyBadge();
  $('#notifyBtn').onclick = () => {
    notifState.filter = 'all';
    notifState.showRead = false;
    const dlg = renderNotificationsDialog();
    if (!dlg.open) dlg.showModal();
  };

  const arrowIcon = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>`;
  const chevronIcon = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>`;
  const checkSvg = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5 10 17.5 19.5 7"/></svg>`;
  const gearSvg = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;
  const plusSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`;
  const trashSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>`;
  const wsIcon = name => {
    const paths = {
      notes: 'M12 5C8 2 4 3 3 4v15c3-2 6-1 9 1 3-2 6-3 9-1V4c-3-2-6-1-9 1v15',
      library: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z',
      study: 'M12 6v6l4 2M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z',
      timetable: 'M4 5h16v16H4zM8 3v4M16 3v4M4 10h16',
    };
    return `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name] || paths.notes}"/></svg>`;
  };
  function addDaysIso(baseIso, offset) {
    const d = new Date(baseIso + 'T12:00:00');
    d.setDate(d.getDate() + offset);
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  }
  // Populate realistic fictional classroom data once for Demo accounts so the command center is alive out of the box.
  function seedDemoWorkspace() {
    if (!/^Demo\b/i.test(String(plannerAccountName || ''))) return;
    if (db.settings.demoSampleSeeded) return;
    const hasData = (db.academicEvents || []).length || (db.dayTodos || []).length || (db.tasks || []).length || (db.events || []).length || (db.assignmentItems || []).length;
    if (hasData) { db.settings.demoSampleSeeded = true; save(); return; }
    const today = isoToday();
    const tomorrow = addDaysIso(today, 1);
    const myName = db.profile.name || plannerAccountName;
    db.profile.pblIdentity = myName;
    db.academicEvents = [
      { id: 'demo-ev-1', title: 'Gross Anatomy Lecture', type: 'Lecture', date: today, time: '08:30', venue: 'Theatre 2', module: 'Anatomy' },
      { id: 'demo-ev-2', title: 'Cardiopulmonary PBL', type: 'PBL', date: today, time: '11:00', venue: 'Seminar Room 4', module: 'Cardiopulmonary' },
      { id: 'demo-ev-3', title: 'Renal Physiology Review', type: 'Study block', date: today, time: '15:30', venue: 'Main Library', module: 'Physiology' },
    ];
    db.dayTodos = [
      { id: 'demo-todo-1', title: 'Review brachial plexus branches', date: today, time: '14:00', done: false },
      { id: 'demo-todo-2', title: 'Prepare ECG rhythm notes', date: today, time: '18:00', done: false },
      { id: 'demo-todo-3', title: 'Download histology lab slides', date: today, time: '', done: true },
    ];
    db.assignmentItems = [
      { id: 'demo-asg-1', title: 'Upload histology lab diagram', type: 'Assignment', module: 'Histology', due: tomorrow, status: 'In progress', scope: 'Labelled epithelial tissue slides' },
    ];
    db.events = [
      {
        id: 'demo-pbl-1',
        title: 'Case 4 · Acute Chest Pain',
        type: 'Meeting 1',
        date: today,
        time: '11:00',
        location: 'Seminar Room 4',
        role: 'Chairperson',
        supervisor: 'Dr. K. Asante',
        assignments: {
          Chairperson: myName,
          'General Secretary': 'Ama Boateng',
          Timekeeper: 'Kojo Mensah',
          Scribe: 'Efua Owusu',
          Member: '',
        },
      },
    ];
    db.tasks = [
      { id: 'demo-task-1', title: 'Outline differential diagnosis for chest pain', category: 'Research', due: today, done: false, priority: 'High' },
      { id: 'demo-task-2', title: 'Summarise troponin & ECG timeline', category: 'Research', due: tomorrow, done: false, priority: 'Normal' },
      { id: 'demo-task-3', title: 'Review coronary artery supply', category: 'Reading', due: today, done: true, priority: 'Normal' },
    ];
    db.settings.demoSampleSeeded = true;
    save();
  }
  seedDemoWorkspace();

  function formatShortDue(dueDate, todayIso) {
    if (!dueDate) return '';
    if (dueDate === todayIso) return 'Today';
    const d = new Date(dueDate + 'T12:00:00');
    const t = new Date(todayIso + 'T12:00:00');
    const diff = Math.round((d - t) / 86400000);
    if (diff === 1) return 'Tomorrow';
    if (diff < 0) return 'Overdue';
    return fmt(dueDate);
  }
  function checkRowMarkup({ kind, id, title, meta, dueTag, overdue, done, destination }) {
    return `<div class="cmd-check-row${done ? ' is-done' : ''}">
      <button type="button" class="cmd-check-btn${done ? ' is-checked' : ''}${overdue && !done ? ' is-overdue' : ''}" role="checkbox" aria-checked="${done ? 'true' : 'false'}" data-toggle-kind="${kind}" data-toggle-id="${esc(id)}" aria-label="${done ? 'Mark incomplete' : 'Mark complete'}: ${esc(title)}">
        <span class="cmd-check-box" aria-hidden="true">${checkSvg}</span>
      </button>
      <button type="button" class="cmd-row-link" data-page="${destination}">
        <span class="cmd-row-copy">
          <b>${esc(title)}</b>
          ${meta ? `<small>${esc(meta)}</small>` : ''}
        </span>
        ${dueTag ? `<span class="cmd-due-tag${overdue && !done ? ' is-overdue' : ''}">${esc(dueTag)}</span>` : ''}
      </button>
    </div>`;
  }
  function initialsFor(name) {
    const parts = String(name || '')
      .replace(/^(dr|prof|mr|mrs|ms|miss)\.?\s+/i, '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  function pblCommandCard(todayIso) {
    const meetings = pblAllMeetings();
    const next = meetings
      .filter(e => (e.date || '') >= todayIso)
      .sort((a, b) => ((a.date || '') + ' ' + (a.time || '')).localeCompare((b.date || '') + ' ' + (b.time || '')))[0];
    const info = next ? pblMyRoleForMeeting(next) : null;
    const role = info?.role || 'Not assigned';
    const otherRoles = (info?.allocations || []).filter(([r]) => r !== role);
    const supervisor = next ? pblMeetingAssignments(next).supervisor : '';
    const rosterEntries = [
      ...otherRoles.map(([r, n]) => ({ role: r, name: n })),
      ...(supervisor ? [{ role: 'Supervisor', name: supervisor }] : []),
    ];
    const pblTasks = (db.tasks || []).slice().sort((a, b) => {
      if (Boolean(a.done) !== Boolean(b.done)) return a.done ? 1 : -1;
      return (a.due || '9999').localeCompare(b.due || '9999');
    });
    const openCount = pblTasks.filter(t => !t.done).length;
    const doneCount = pblTasks.length - openCount;
    const taskPct = pblTasks.length ? Math.round((doneCount / pblTasks.length) * 100) : 0;
    const headerMeta = next
      ? [next.type || '', `Week ${pblWeekNumber(next.date)}`].filter(Boolean).join(' · ')
      : '';
    const sessionMeta = next
      ? [formatShortDue(next.date, todayIso) || fmt(next.date), next.time || '', next.location || ''].filter(Boolean)
      : [];

    const sessionColumn = next
      ? `<div class="pbl-cc-session">
          <div class="pbl-cc-spotlight">
            <div class="pbl-cc-case">
              <h3 class="pbl-cc-case-title">${esc(next.title)}</h3>
              ${sessionMeta.length ? `<p class="pbl-cc-case-meta">${sessionMeta.map(item => `<span>${esc(item)}</span>`).join('<span class="cmd-sep" aria-hidden="true">·</span>')}</p>` : ''}
            </div>
            <div class="pbl-cc-role-band">
              <div class="pbl-cc-role-copy">
                <span class="pbl-cc-role-label">Your role</span>
                <strong class="pbl-cc-role-value">${esc(role)}</strong>
              </div>
              <button type="button" class="cmd-inline-btn is-accent" data-role="${esc(next.id)}">My briefing</button>
            </div>
          </div>
          <div class="pbl-cc-roster">
            <div class="pbl-cc-roster-head">
              <h4>Team roles</h4>
              <button type="button" class="link-btn" data-page="roletimetable">Schedule <span aria-hidden="true">›</span></button>
            </div>
            ${rosterEntries.length
              ? `<div class="pbl-roster-grid">${rosterEntries.map((entry, idx) => `<div class="pbl-roster-card"><span class="pbl-avatar" data-tone="${idx % 4}" aria-hidden="true">${esc(initialsFor(entry.name))}</span><span class="pbl-roster-copy"><b>${esc(entry.name)}</b><small>${esc(entry.role)}</small></span></div>`).join('')}</div>`
              : `<div class="cmd-empty cmd-empty-compact"><p class="cmd-empty-title">No other roles assigned</p></div>`}
          </div>
        </div>`
      : `<div class="pbl-cc-session pbl-cc-session-empty">
          <div class="cmd-empty">
            <p class="cmd-empty-title">No PBL meeting scheduled</p>
            <button type="button" class="cmd-empty-action" data-page="calendar">+ Schedule meeting</button>
          </div>
        </div>`;

    const taskRows = pblTasks.slice(0, 4).map(t => checkRowMarkup({
      kind: 'task',
      id: t.id,
      title: t.title,
      meta: t.category || '',
      dueTag: formatShortDue(t.due, todayIso),
      overdue: Boolean(t.due && t.due < todayIso),
      done: Boolean(t.done),
      destination: 'tasks',
    })).join('');

    return `<section class="surface home-card home-pbl cmd-pbl-card" aria-labelledby="homePblTitle">
      <div class="pbl-cc-head">
        <div class="cmd-head-title">
          <h2 id="homePblTitle">PBL Command Centre</h2>
          ${headerMeta ? `<span class="cmd-count-inline">${esc(headerMeta)}</span>` : ''}
        </div>
        <button type="button" class="pbl-cc-open" data-page="pbl">Open PBL</button>
      </div>
      <div class="pbl-cc-grid">
        ${sessionColumn}
        <div class="pbl-cc-tasks">
          <div class="cmd-subhead">
            <div class="cmd-subhead-title">
              <h3>PBL tasks</h3>
              ${pblTasks.length ? `<span class="cmd-count-inline">${openCount === 0 ? 'All done' : `${openCount} left`}</span>` : ''}
            </div>
            <button type="button" class="link-btn" data-page="tasks">Manage <span aria-hidden="true">›</span></button>
          </div>
          ${pblTasks.length ? `<div class="cmd-progress-row" aria-label="${doneCount} of ${pblTasks.length} PBL tasks done"><div class="cmd-progress-track" aria-hidden="true"><span class="cmd-progress-fill" style="width:${taskPct}%"></span></div><span class="cmd-progress-pct">${taskPct}%</span></div>` : ''}
          ${taskRows
            ? `<div class="cmd-list">${taskRows}</div>${pblTasks.length > 4 ? `<button type="button" class="cmd-more-link" data-page="tasks">+${pblTasks.length - 4} more tasks →</button>` : ''}`
            : `<div class="cmd-empty cmd-empty-compact">
                <p class="cmd-empty-title">No PBL tasks yet</p>
                <button type="button" class="cmd-inline-btn" data-page="tasks">+ Add task</button>
              </div>`}
        </div>
      </div>
    </section>`;
  }
  function getMedicalWordData() {
    const template = document.createElement('template');
    template.innerHTML = v25MedicalWordCard();
    const word = template.content;
    return {
      term: word.querySelector('h3')?.textContent?.trim() || 'Homeostasis',
      pronunciation: word.querySelector('.medical-pronunciation')?.textContent?.trim() || '',
      meaning: word.querySelector('.medical-definition')?.textContent?.trim() || '',
      clinical: word.querySelector('.medical-word-clinical span')?.textContent?.trim() || '',
      date: word.querySelector('.medical-word-date')?.textContent?.trim() || '',
    };
  }
  const wordDialog = document.createElement('dialog');
  wordDialog.id = 'wordPreviewDialog';
  wordDialog.className = 'word-preview-dialog';
  wordDialog.setAttribute('aria-labelledby', 'wordPreviewTerm');
  document.body.append(wordDialog);
  wordDialog.addEventListener('click', event => {
    if (event.target === wordDialog || event.target.classList.contains('word-card-stage')) wordDialog.close();
  });
  function openWordPreview() {
    const data = getMedicalWordData();
    const closeIcon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg>`;
    const pulseIcon = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h4l2.5-6 4 12 2.5-6H21"/></svg>`;
    wordDialog.innerHTML = `<div class="word-card-stage">
      <div class="word-card-back" aria-hidden="true"></div>
      <article class="word-card-sheet">
        <header class="word-sheet-head">
          <div class="word-sheet-meta">
            <span>Word of the Day</span>${data.date ? `<span aria-hidden="true">·</span><span>${esc(data.date)}</span>` : ''}
          </div>
          <button type="button" class="icon-btn word-sheet-close" id="closeWordPreview" aria-label="Close Word of the Day">${closeIcon}</button>
        </header>
        <div class="word-sheet-body">
          <div class="word-sheet-title">
            <h2 id="wordPreviewTerm">${esc(data.term)}</h2>
            ${data.pronunciation ? `<p class="word-sheet-pron">${esc(data.pronunciation)}</p>` : ''}
          </div>
          <p class="word-sheet-meaning">${esc(data.meaning)}</p>
          <section class="word-sheet-why" aria-labelledby="wordWhyTitle">
            <h3 id="wordWhyTitle"><span class="word-why-ico" aria-hidden="true">${pulseIcon}</span>Why It Matters</h3>
            <p>${esc(data.clinical)}</p>
          </section>
          <div class="word-sheet-foot">
            <button type="button" class="button primary word-sheet-done" id="doneWordPreview">Got it</button>
          </div>
        </div>
      </article>
    </div>`;
    wordDialog.showModal();
    wordDialog.querySelector('#closeWordPreview').onclick = () => wordDialog.close();
    wordDialog.querySelector('#doneWordPreview').onclick = () => wordDialog.close();
    wordDialog.querySelector('#closeWordPreview').focus();
  }
  function medicalWord() {
    const data = getMedicalWordData();
    return `<button type="button" class="word-trigger-card" data-open-word aria-haspopup="dialog" aria-label="Word of the Day: ${esc(data.term)}">
      <span class="word-trigger-copy">
        <span class="word-trigger-label">Word of the Day</span>
        <strong class="word-trigger-term">${esc(data.term)}</strong>
      </span>
      <span class="word-trigger-arrow" aria-hidden="true">${arrowIcon}</span>
    </button>`;
  }
  function weeklyInspirationCard(todayIso) {
    const startIso = db.settings?.semesterStart || todayIso;
    const start = new Date(startIso + 'T12:00:00');
    const now = new Date(todayIso + 'T12:00:00');
    const week = Number.isNaN(start.getTime())
      ? 1
      : Math.max(1, Math.floor((now - start) / 604800000) + 1);
    const themes = [
      ['Foundations Week', 'Build strong foundations every week — every concept you master today shapes the calm, capable doctor your future patients will trust.'],
      ['Clinical Curiosity Week', 'Ask deeper questions and connect every clinical detail — curiosity turns memorised pages into real understanding you can carry to the bedside.'],
      ['Consistency Week', 'Small, steady study sessions compound quietly every day — trust your daily rhythm and watch lasting clinical confidence take root.'],
      ['Confidence Week', 'Step into every seminar, ward round, and case discussion knowing you are already learning to think, reason, and care like a clinician.'],
      ['Momentum Week', 'Show up with calm purpose even on busy days — steady, focused effort builds the resilience and momentum that carry you through the semester.'],
      ['Mastery Week', 'Revisit the challenging topics with patience and care — true mastery grows in the quiet moments when you refuse to settle for surface answers.'],
    ];
    const [title, line] = themes[(week - 1) % themes.length];
    return `<section class="surface home-inspiration-card" aria-labelledby="homeInspirationTitle">
      <img class="home-inspiration-img" src="/images/home/weekly-inspiration.jpg?v=4" alt="Smiling doctor in scrubs at a sunlit desk with a laptop and stethoscope" loading="eager" decoding="async" referrerpolicy="no-referrer">
      <div class="home-inspiration-mask" aria-hidden="true"></div>
      <div class="home-inspiration-content">
        <div class="home-inspiration-top">
          <span class="home-inspiration-pill">Weekly Inspiration</span>
        </div>
        <div class="home-inspiration-bottom">
          <h2 id="homeInspirationTitle">${esc(title)}</h2>
          <p>${esc(line)}</p>
        </div>
      </div>
    </section>`;
  }
  // Only authenticated, published and currently open assessments are returned
  // by this private feed. Refresh the card without rebuilding the planner.
  let liveAssessmentItems = [];
  let liveAssessmentRequest = false;
  function renderLiveAssessmentCards() {
    const panel = document.getElementById('homeLiveAssessments');
    if (!panel) return;
    const rows = liveAssessmentItems.map(a => {
      const closeLabel = a.closesAt
        ? `Closes ${new Date(a.closesAt).toLocaleString('en-GB', {timeZone:'Africa/Accra',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hour12:false})} GMT`
        : 'Open until closed by instructor';
      return `<article class="home-live-card"><div class="home-live-card-icon">${icon('calendar')}</div><div class="home-live-copy"><h3>${esc(a.title)}</h3><p>${esc(a.module)}${a.cohort ? ' · ' + esc(a.cohort) : ''} · ${esc(a.questionCount)} questions · ${esc(a.durationMinutes)} min</p><small>${esc(closeLabel)}</small></div><a class="home-live-action" href="/live-assessments#assessment-${encodeURIComponent(a.id)}">View assessment ${icon('chevron')}</a></article>`;
    }).join('');
    const markup = rows ? `<div class="home-live-heading"><h2 id="homeLiveTitle">Live Assessments</h2><span class="home-live-badge"><span></span>Open now</span></div><div class="home-live-list">${rows}</div>` : '';
    // Avoid destroying the focused link when polling returns unchanged data.
    if (panel.dataset.markup !== markup) {
      panel.innerHTML = markup;
      panel.dataset.markup = markup;
    }
    panel.hidden = !rows;
  }
  async function refreshLiveAssessments() {
    if (liveAssessmentRequest || page !== 'dashboard' || document.visibilityState !== 'visible') return;
    liveAssessmentRequest = true;
    try {
      const response = await fetch('/api/live-assessments', {cache:'no-store', credentials:'same-origin'});
      if (response.status === 401 || response.status === 403) {
        liveAssessmentItems = [];
      } else if (response.ok) {
        const data = await response.json();
        liveAssessmentItems = Array.isArray(data.assessments) ? data.assessments : [];
      } else {
        // Do not leave potentially stale "Open now" badges after a failed poll.
        liveAssessmentItems = [];
      }
    } catch {
      liveAssessmentItems = [];
    } finally {
      liveAssessmentRequest = false;
      renderLiveAssessmentCards();
    }
  }
  window.setInterval(refreshLiveAssessments, 15000);
  window.addEventListener('focus', refreshLiveAssessments);
  document.addEventListener('visibilitychange', refreshLiveAssessments);
  window.addEventListener('online', refreshLiveAssessments);

  v6dashboard = function () {
    const date = isoToday();
    const todayLabel = new Date(date + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
    const events = v6allActivities()
      .filter(x => (x.date || x.due) === date)
      .sort((a, b) => (a.time || a.start || '').localeCompare(b.time || b.start || ''));
    const attentionItems = [
      ...(db.dayTodos || [])
        .filter(x => !x.done || x.date === date)
        .map(x => ({ kind: 'daytodo', id: x.id, title: x.title, meta: x.time || '', due: x.date || '', done: Boolean(x.done), destination: 'daytodo' })),
      ...(db.assignmentItems || [])
        .filter(x => x.status !== 'Completed' || x.due === date)
        .map(x => ({ kind: 'assignment', id: x.id, title: x.title, meta: x.type || 'Assignment', due: x.due || '', done: x.status === 'Completed', destination: 'assignments' })),
    ].sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      return (a.due || '9999').localeCompare(b.due || '9999');
    });
    const openAttention = attentionItems.filter(x => !x.done).length;
    const doneAttention = attentionItems.filter(x => x.done).length;
    const progressPct = attentionItems.length ? Math.round((doneAttention / attentionItems.length) * 100) : 0;
    const name = (db.profile.preferredName || db.profile.name || plannerAccountName).split(' ')[0];

    const agendaRows = events.slice(0, 5).map((e, idx) => {
      const timeText = e.time || e.start || 'All day';
      const place = e.venue || e.location || e.module || e.type || '';
      return `<button type="button" class="cmd-agenda-row${idx === 0 ? ' is-next' : ''}" data-page="academics">
        <span class="cmd-time-chip">${esc(timeText)}</span>
        <span class="cmd-row-copy">
          <b>${esc(e.title)}</b>
          ${place ? `<small>${esc(place)}</small>` : ''}
        </span>
        <span class="cmd-chevron" aria-hidden="true">${chevronIcon}</span>
      </button>`;
    }).join('');
    const agendaCard = `<section class="surface home-card cmd-card" aria-labelledby="homeAgendaTitle">
      <div class="cmd-card-head">
        <div class="cmd-head-title">
          <h2 id="homeAgendaTitle">Today’s agenda</h2>
          <span class="cmd-count-inline">${esc(todayLabel)}</span>
        </div>
        <button type="button" class="link-btn" data-page="academics">Calendar <span aria-hidden="true">›</span></button>
      </div>
      ${agendaRows
        ? `<div class="cmd-agenda-list">${agendaRows}</div>${events.length > 5 ? `<button type="button" class="cmd-more-link" data-page="academics">+${events.length - 5} more in Calendar →</button>` : ''}`
        : `<div class="cmd-empty">
            <p class="cmd-empty-title">No activities today</p>
            <button type="button" class="cmd-empty-action" data-new="academic">+ Add activity</button>
          </div>`}
    </section>`;

    const attentionRows = attentionItems.slice(0, 5).map(t => checkRowMarkup({
      kind: t.kind,
      id: t.id,
      title: t.title,
      meta: t.meta,
      dueTag: formatShortDue(t.due, date),
      overdue: Boolean(t.due && t.due < date),
      done: t.done,
      destination: t.destination,
    })).join('');
    const attentionCard = `<section class="surface home-card cmd-card" aria-labelledby="homeAttentionTitle">
      <div class="cmd-card-head">
        <div class="cmd-head-title">
          <h2 id="homeAttentionTitle">Needs attention</h2>
          ${attentionItems.length ? `<span class="cmd-count-inline">${openAttention === 0 ? 'All done' : `${openAttention} left`}</span>` : ''}
        </div>
        <button type="button" class="link-btn" data-page="daytodo">View all <span aria-hidden="true">›</span></button>
      </div>
      ${attentionItems.length ? `<div class="cmd-progress-row" aria-label="${doneAttention} of ${attentionItems.length} items done"><div class="cmd-progress-track" aria-hidden="true"><span class="cmd-progress-fill" style="width:${progressPct}%"></span></div><span class="cmd-progress-pct">${progressPct}%</span></div>` : ''}
      ${attentionRows
        ? `<div class="cmd-list">${attentionRows}</div>${attentionItems.length > 5 ? `<button type="button" class="cmd-more-link" data-page="daytodo">+${attentionItems.length - 5} more items →</button>` : ''}`
        : `<div class="cmd-empty">
            <p class="cmd-empty-title">All caught up</p>
            <button type="button" class="cmd-empty-action" data-page="daytodo">+ Add to-do</button>
          </div>`}
    </section>`;

    const countLabel = (n, singular, plural, fallback) => (n > 0 ? `${n} ${n === 1 ? singular : plural}` : fallback);
    const notesCount = Array.isArray(db.notebook) ? db.notebook.length : 0;
    const libraryCount = Array.isArray(db.libraryFolders) ? db.libraryFolders.length : 0;
    const studyCount = Array.isArray(db.studySessions) ? db.studySessions.length : 0;
    const weeklyEntries = Array.isArray(db.weeklyClassPlans)
      ? db.weeklyClassPlans.reduce((sum, w) => sum + (Array.isArray(w?.entries) ? w.entries.length : 0), 0)
      : 0;
    const timetableCount = weeklyEntries || (Array.isArray(db.timetable) ? db.timetable.length : 0);
    const shortcuts = [
      ['notebook', 'Class notes', countLabel(notesCount, 'note', 'notes', 'Notes'), 'notes'],
      ['library', 'Library', countLabel(libraryCount, 'folder', 'folders', 'Resources'), 'library'],
      ['learning', 'Study sessions', countLabel(studyCount, 'session', 'sessions', 'Focus timer'), 'study'],
      ['classes', 'Timetable', countLabel(timetableCount, 'class', 'classes', 'Weekly plan'), 'timetable'],
    ].map(([p, title, text, iconName]) =>
      `<button type="button" class="ws-calm-card" data-page="${p}" data-ws="${iconName}"><span class="ws-calm-top"><span class="ws-calm-icon" aria-hidden="true">${wsIcon(iconName)}</span><span class="ws-calm-arrow" aria-hidden="true">${chevronIcon}</span></span><span class="ws-calm-copy"><b>${title}</b><small>${esc(text)}</small></span></button>`
    ).join('');

    const hour = new Date().getHours();
    const salutation = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    return `<div class="home-overview"><section class="home-hero"><h1><span class="home-greeting-hi">${salutation},</span> <span class="home-greeting-name">Future Doctor ${esc(name)}</span></h1><p>Your day, thoughtfully organised.</p></section><section class="home-live-assessments" id="homeLiveAssessments" aria-live="polite" aria-labelledby="homeLiveTitle" hidden></section>${weeklyInspirationCard(date)}<div class="home-word">${medicalWord()}</div><div class="cmd-grid">${agendaCard}${attentionCard}</div>${pblCommandCard(date)}<section class="home-workspace-section" aria-labelledby="homeWorkspaceTitle"><div class="home-section-head"><h2 id="homeWorkspaceTitle">Your workspace</h2><button class="link-btn" data-page="academicworld">View all <span aria-hidden="true">›</span></button></div><div class="home-shortcuts ws-calm-grid">${shortcuts}</div></section></div>`;
  };

  function toggleDashboardItem(kind, id) {
    let changed = false;
    if (kind === 'daytodo') {
      const item = (db.dayTodos || []).find(x => String(x.id) === String(id));
      if (item) { item.done = !item.done; changed = true; }
    } else if (kind === 'task') {
      const item = (db.tasks || []).find(x => String(x.id) === String(id));
      if (item) { item.done = !item.done; item.updatedAt = new Date().toISOString(); changed = true; }
    } else if (kind === 'assignment') {
      const item = (db.assignmentItems || []).find(x => String(x.id) === String(id));
      if (item) { item.status = item.status === 'Completed' ? 'In progress' : 'Completed'; changed = true; }
    }
    if (!changed) return;
    const scrollY = window.scrollY;
    save();
    render();
    window.scrollTo(0, scrollY);
    const updated = document.querySelector(`.cmd-check-btn[data-toggle-kind="${kind}"][data-toggle-id="${CSS.escape(String(id))}"]`);
    if (updated) {
      updated.classList.add('is-popping');
      updated.focus({ preventScroll: true });
      setTimeout(() => updated.classList.remove('is-popping'), 320);
    }
  }

  let scheduleSelectedDay = isoToday();
  let scheduleSettingsOpen = false;
  function shortDayToken(d) {
    const map = { Monday: 'Mon', Tuesday: 'Tue', Wednesday: 'Wed', Thursday: 'Thu', Friday: 'Fri', Saturday: 'Sat', Sunday: 'Sun' };
    return map[d] || String(d || '').slice(0, 3);
  }
  function formatDayHeading(dayIso, todayIso) {
    const d = new Date(dayIso + 'T12:00:00');
    const pretty = d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
    if (dayIso === todayIso) return `Today · ${pretty}`;
    const t = new Date(todayIso + 'T12:00:00');
    if (Math.round((d - t) / 86400000) === 1) return `Tomorrow · ${pretty}`;
    return d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' });
  }
  plannerPage = function () {
    const today = isoToday();
    const days = Array.from({ length: 7 }, (_, i) => addDaysIso(today, i));
    if (!days.includes(scheduleSelectedDay)) scheduleSelectedDay = today;
    const selected = scheduleSelectedDay;
    const pattern = db.settings.timetablePattern || 'semester';
    const semesterStart = db.settings.semesterStart || today;
    const dayCounts = new Map(days.map(d => [
      d,
      allDayItems(d).length + (db.dayTodos || []).filter(t => t.date === d).length + (db.tasks || []).filter(t => t.due === d).length,
    ]));
    const weekTotal = days.reduce((sum, d) => sum + (dayCounts.get(d) || 0), 0);

    const dayStrip = days.map(d => {
      const dt = new Date(d + 'T12:00:00');
      const count = dayCounts.get(d) || 0;
      const isSelected = d === selected;
      const isToday = d === today;
      return `<button type="button" class="sched-day-btn${isSelected ? ' is-active' : ''}${isToday ? ' is-today' : ''}" data-sched-day="${d}" aria-pressed="${isSelected ? 'true' : 'false'}">
        <span class="sched-day-name">${dt.toLocaleDateString(undefined, { weekday: 'short' })}</span>
        <strong class="sched-day-num">${dt.getDate()}</strong>
        <span class="sched-day-dot${count > 0 ? ' has-items' : ''}" aria-hidden="true">${count > 0 ? count : ''}</span>
      </button>`;
    }).join('');

    const dayEvents = allDayItems(selected);
    const dayTodos = (db.dayTodos || []).filter(t => t.date === selected);
    const dayTasks = (db.tasks || []).filter(t => t.due === selected);
    const checkItems = [
      ...dayTasks.map(t => ({ kind: 'task', id: t.id, title: t.title, meta: [t.category || 'Study', 'Task'].join(' · '), done: Boolean(t.done), deletable: false })),
      ...dayTodos.map(t => ({ kind: 'daytodo', id: t.id, title: t.title, meta: [t.time || 'Any time', t.category || 'Personal'].join(' · '), done: Boolean(t.done), deletable: true })),
    ].sort((a, b) => Number(a.done) - Number(b.done));
    const openCount = checkItems.filter(x => !x.done).length;
    const doneCount = checkItems.length - openCount;
    const pct = checkItems.length ? Math.round((doneCount / checkItems.length) * 100) : 0;

    const eventRows = dayEvents.map((e, idx) => {
      const startTime = (e.time || e.start || '').slice(0, 5) || 'All day';
      const subParts = [
        e.endTime ? `Until ${String(e.endTime).slice(0, 5)}` : '',
        e.kind || e.type || e.source || '',
        e.location || e.venue || e.module || '',
      ].filter(Boolean);
      const badge = e.fromTimetable ? 'Repeats' : (e.source === 'PBL' ? 'PBL' : e.source === 'Deadline' ? 'Due' : 'One-time');
      return `<article class="sched-event-row${idx === 0 && selected === today ? ' is-next' : ''}">
        <span class="cmd-time-chip">${esc(startTime)}</span>
        <div class="sched-event-copy">
          <b>${esc(e.title)}</b>
          ${subParts.length ? `<small>${esc(subParts.join(' · '))}</small>` : ''}
        </div>
        <div class="sched-event-actions">
          <span class="sched-tag">${esc(badge)}</span>
          ${e.fromTimetable ? `<button type="button" class="sched-icon-action" data-timetable-delete="${esc(e.id)}" aria-label="Delete recurring class: ${esc(e.title)}" title="Remove weekly class">${trashSvg}</button>` : ''}
        </div>
      </article>`;
    }).join('');

    const checkRows = checkItems.map(item => `<div class="cmd-check-row${item.done ? ' is-done' : ''}">
      <button type="button" class="cmd-check-btn${item.done ? ' is-checked' : ''}" role="checkbox" aria-checked="${item.done ? 'true' : 'false'}" data-toggle-kind="${item.kind}" data-toggle-id="${esc(item.id)}" aria-label="${item.done ? 'Mark incomplete' : 'Mark complete'}: ${esc(item.title)}">
        <span class="cmd-check-box" aria-hidden="true">${checkSvg}</span>
      </button>
      <div class="sched-task-copy">
        <b>${esc(item.title)}</b>
        ${item.meta ? `<small>${esc(item.meta)}</small>` : ''}
      </div>
      ${item.deletable ? `<button type="button" class="sched-icon-action" data-todo-delete="${esc(item.id)}" aria-label="Delete ${esc(item.title)}">${trashSvg}</button>` : ''}
    </div>`).join('');

    const recurring = (db.timetable || []).slice().sort((a, b) => (a.time || '').localeCompare(b.time || ''));
    const recurringRows = recurring.map(e => {
      const timeRange = [e.time || '', e.endTime || ''].filter(Boolean).map(t => String(t).slice(0, 5)).join('–') || 'Flexible';
      const meta = [e.kind || e.type || 'Class', e.location || ''].filter(Boolean).join(' · ');
      const dayChips = (e.days || []).map(d => `<span class="sched-day-chip">${esc(shortDayToken(d))}</span>`).join('');
      const isPaused = e.active === false;
      return `<article class="sched-rec-row${isPaused ? ' is-paused' : ''}">
        <span class="cmd-time-chip">${esc(timeRange)}</span>
        <div class="sched-rec-copy">
          <b>${esc(e.title)}</b>
          <div class="sched-rec-meta">
            ${meta ? `<small>${esc(meta)}</small>` : ''}
            ${dayChips ? `<span class="sched-chip-group">${dayChips}</span>` : ''}
          </div>
        </div>
        <div class="sched-rec-actions">
          <span class="sched-tag${isPaused ? ' is-muted' : ''}">${isPaused ? 'Paused' : 'Weekly'}</span>
          <button type="button" class="sched-mini-btn" data-timetable-edit="${esc(e.id)}">Edit</button>
          <button type="button" class="sched-mini-btn" data-timetable-toggle="${esc(e.id)}">${isPaused ? 'Resume' : 'Pause'}</button>
          <button type="button" class="sched-icon-action" data-timetable-delete="${esc(e.id)}" aria-label="Delete ${esc(e.title)}">${trashSvg}</button>
        </div>
      </article>`;
    }).join('');

    const settingsPanel = scheduleSettingsOpen
      ? `<section class="surface sched-settings-panel" aria-label="Timetable preferences">
          <div class="sched-settings-head">
            <h3>Timetable preferences</h3>
            <button type="button" class="sched-mini-btn" id="enableNotify">Enable reminders</button>
          </div>
          <div class="sched-pattern-grid">
            <label class="sched-pattern-card${pattern === 'semester' ? ' is-selected' : ''}">
              <input type="radio" name="timetablePattern" value="semester" ${pattern === 'semester' ? 'checked' : ''}>
              <span><b>Same throughout semester</b><small>Enter weekly classes once and repeat automatically.</small></span>
            </label>
            <label class="sched-pattern-card${pattern === 'weekly' ? ' is-selected' : ''}">
              <input type="radio" name="timetablePattern" value="weekly" ${pattern === 'weekly' ? 'checked' : ''}>
              <span><b>Different every week</b><small>Organise activities by Week 1, Week 2, Week 3.</small></span>
            </label>
          </div>
          <label class="sched-start-field"><span>Semester start date</span><input type="date" id="semesterStart" value="${esc(semesterStart)}"></label>
        </section>`
      : '';

    return `<div class="sched-page">
      <header class="sched-header">
        <div class="sched-header-copy">
          <h1>Schedule</h1>
          <p>${pattern === 'semester' ? 'Repeating semester timetable' : 'Week-by-week plan'} · ${weekTotal} planned ${weekTotal === 1 ? 'item' : 'items'}</p>
        </div>
        <div class="sched-header-actions">
          <button type="button" class="button primary sched-cta" data-new="event">${plusSvg}<span>Activity</span></button>
          <button type="button" class="button sched-secondary" data-new="daytodo">${plusSvg}<span>To-do</span></button>
          <button type="button" class="icon-btn sched-gear-btn${scheduleSettingsOpen ? ' is-active' : ''}" data-sched-settings-toggle aria-expanded="${scheduleSettingsOpen ? 'true' : 'false'}" aria-label="Timetable preferences">${gearSvg}</button>
        </div>
      </header>
      ${settingsPanel}
      <section class="surface sched-week-card" aria-label="Next 7 days">
        <div class="sched-day-strip">${dayStrip}</div>
      </section>
      <div class="cmd-grid sched-day-grid">
        <section class="surface home-card cmd-card" aria-labelledby="schedAgendaTitle">
          <div class="cmd-card-head">
            <div class="cmd-head-title">
              <h2 id="schedAgendaTitle">${esc(formatDayHeading(selected, today))}</h2>
              ${dayEvents.length ? `<span class="cmd-count-inline">${dayEvents.length} ${dayEvents.length === 1 ? 'event' : 'events'}</span>` : ''}
            </div>
            <button type="button" class="link-btn" data-new="event">+ Add</button>
          </div>
          ${eventRows
            ? `<div class="sched-list">${eventRows}</div>`
            : `<div class="cmd-empty"><p class="cmd-empty-title">No classes or events</p><button type="button" class="cmd-empty-action" data-new="event">+ Add activity</button></div>`}
        </section>
        <section class="surface home-card cmd-card" aria-labelledby="schedTodosTitle">
          <div class="cmd-card-head">
            <div class="cmd-head-title">
              <h2 id="schedTodosTitle">Tasks &amp; to-dos</h2>
              ${checkItems.length ? `<span class="cmd-count-inline">${openCount === 0 ? 'All done' : `${openCount} left`}</span>` : ''}
            </div>
            <button type="button" class="link-btn" data-new="daytodo">+ Add</button>
          </div>
          ${checkItems.length ? `<div class="cmd-progress-row" aria-label="${doneCount} of ${checkItems.length} done"><div class="cmd-progress-track" aria-hidden="true"><span class="cmd-progress-fill" style="width:${pct}%"></span></div><span class="cmd-progress-pct">${pct}%</span></div>` : ''}
          ${checkRows
            ? `<div class="cmd-list">${checkRows}</div>`
            : `<div class="cmd-empty"><p class="cmd-empty-title">Nothing due this day</p><button type="button" class="cmd-empty-action" data-new="daytodo">+ Add to-do</button></div>`}
        </section>
      </div>
      <section class="surface home-card cmd-card sched-rec-card" aria-labelledby="schedRecurringTitle">
        <div class="cmd-card-head">
          <div class="cmd-head-title">
            <h2 id="schedRecurringTitle">Weekly timetable</h2>
            <span class="cmd-count-inline">${recurring.length} recurring</span>
          </div>
          <button type="button" class="link-btn" data-new="event">+ Add class</button>
        </div>
        ${recurringRows
          ? `<div class="sched-list">${recurringRows}</div>`
          : `<div class="cmd-empty"><p class="cmd-empty-title">No recurring classes yet</p><button type="button" class="cmd-empty-action" data-new="event">+ Add weekly class</button></div>`}
      </section>
    </div>`;
  };

  const uxIcons = {
    journal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M9 7h7M9 11h5"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    rotate: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    fileText: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/></svg>',
    checkSquare: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="m8 12 3 3 5-6"/></svg>',
    compass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
    upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    arrowRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>',
    printer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
  };

  function roleSvg(role) {
    if (role === 'Chairperson') return uxIcons.shield;
    if (role === 'Scribe') return uxIcons.pen;
    if (role === 'General Secretary') return uxIcons.fileText;
    if (role === 'Timekeeper') return uxIcons.clock;
    return uxIcons.users;
  }

  const uxOpen = {
    pqUpload: false,
    pqTyped: false,
    ytCreator: false,
    ytPick: false,
    pblImport: false,
    roleImport: false,
    examForm: false,
    examHint: false,
    attForm: false,
    cdForm: false,
    wtForm: false,
    pracForm: false,
    goalForm: false,
    finExpense: false,
    finRecurring: false,
  };

  const RING_CIRC = 2 * Math.PI * 84;
  function syncStudyRing() {
    const ring = document.getElementById('studyRingArc');
    if (!ring) return;
    const durSel = document.getElementById('lsDuration');
    const state = typeof lsTimerState === 'function' ? lsTimerState() : null;
    const totalSec = Math.max(60, Number(state?.snapshot?.duration || durSel?.value || 30) * 60);
    const leftSec = state ? lsSecondsLeft() : totalSec;
    const progress = Math.max(0, Math.min(1, 1 - leftSec / totalSec));
    ring.style.strokeDasharray = String(RING_CIRC);
    ring.style.strokeDashoffset = String(RING_CIRC * (1 - progress));
  }
  if (!window.__studyRingTicker) {
    window.__studyRingTicker = true;
    let lastLiveSec = '';
    let wasTimerRunning = false;
    setInterval(() => {
      syncStudyRing();
      const state = typeof lsTimerState === 'function' ? lsTimerState() : null;
      const running = Boolean(state?.running);
      if (running && typeof lsClockText === 'function' && typeof lsSecondsLeft === 'function') {
        const tick = lsClockText(lsSecondsLeft());
        if (tick !== lastLiveSec) {
          lastLiveSec = tick;
          wasTimerRunning = true;
          syncSidebarLive();
        }
      } else if (wasTimerRunning) {
        wasTimerRunning = false;
        lastLiveSec = '';
        syncSidebarLive();
      }
    }, 500);
  }

  /* ── STUDY HUB: Studio, Revision, Past Questions, Learning Videos ── */
  v6learning = function () {
    const allSessions = db.studySessions || [];
    const sessions = allSessions.slice(-5).reverse();
    const activeReviews = (db.reviews || [])
      .filter(r => !r.completed)
      .sort((a, b) => String(a.next || '').localeCompare(String(b.next || '')));
    const dueCount = activeReviews.filter(r => r.next <= v6today).length;
    const totalMinutes = allSessions.reduce((sum, s) => sum + (Number(s.duration) || 0), 0);
    const courses = courseNamesFromTimetable();
    const course = selectedSubject || courses[0] || '';
    const pending = (db.courseObjectives?.[course] || []).filter(o => !o.done);
    const timer = lsTimerState();
    const isRunning = Boolean(timer?.running);
    const initDur = Number(timer?.snapshot?.duration || 30);
    const initClock = timer ? lsClockText(lsSecondsLeft()) : `${String(initDur).padStart(2, '0')}:00`;
    const subtitle = [
      allSessions.length ? `${allSessions.length} ${allSessions.length === 1 ? 'session' : 'sessions'}` : 'Focus workspace',
      totalMinutes ? `${totalMinutes} min logged` : '',
      dueCount ? `${dueCount} due` : '',
    ].filter(Boolean).join(' · ');

    const reviewRows = activeReviews.map(r => {
      const isDue = r.next <= v6today;
      const meta = [isDue ? 'Due now' : 'Upcoming', r.reviewNumber ? `Review ${r.reviewNumber}` : '', v6time(r.next)].filter(Boolean).join(' · ');
      return `<article class="study-item-row${isDue ? ' is-due' : ''}">
        <span class="study-row-dot${isDue ? ' is-due' : ''}" aria-hidden="true"></span>
        <div class="study-item-copy">
          <b>${esc(r.topic)}</b>
          <small>${esc(meta)}</small>
        </div>
        <div class="study-item-actions">
          ${r.confidence ? `<span class="sched-tag${isDue ? '' : ' is-muted'}">${esc(r.confidence)}</span>` : ''}
          <button type="button" class="sched-mini-btn" data-review-done="${esc(r.id)}">Reviewed</button>
        </div>
      </article>`;
    }).join('');

    const sessionRows = sessions.map(x => `<article class="study-item-row">
      <span class="study-done-chip" aria-hidden="true">${checkSvg}</span>
      <div class="study-item-copy">
        <b>${esc(x.topic || 'Study session')}</b>
        <small>${esc([x.module || '', x.duration ? `${x.duration} min` : '', v6time(x.date)].filter(Boolean).join(' · '))}</small>
      </div>
      ${x.method ? `<span class="sched-tag is-muted">${esc(x.method)}</span>` : ''}
    </article>`).join('');

    return `<div class="ux-page study-page">
      <header class="ux-header">
        <div class="ux-header-copy">
          <h1>Study</h1>
          <p>${esc(subtitle)}</p>
        </div>
        <div class="ux-header-actions">
          <button type="button" class="button primary ux-btn" id="lsSave">${plusSvg}<span>Save plan</span></button>
          <button type="button" class="button ux-btn-soft" data-page="revision">Revision</button>
        </div>
      </header>
      <div class="ux-stat-strip" aria-label="Study summary">
        <div class="ux-stat"><b>${allSessions.length}</b><span>Sessions</span></div>
        <div class="ux-stat"><b>${totalMinutes}m</b><span>Focused</span></div>
        <div class="ux-stat${dueCount ? ' is-accent' : ''}"><b>${dueCount}</b><span>Reviews due</span></div>
      </div>
      <div class="study-studio-grid">
        <section class="surface home-card cmd-card ux-card study-plan-card" aria-labelledby="studyPlanTitle">
          <div class="cmd-card-head">
            <div class="cmd-head-title"><h2 id="studyPlanTitle">Session setup</h2></div>
            <span class="sched-tag">3 steps</span>
          </div>
          <div class="ss-flow">
            <div class="ss-step">
              <div class="ss-step-head"><span class="ss-step-num">01</span><h3>What are you studying?</h3></div>
              <div class="study-field-row">
                <label class="study-field">
                  <span>Course</span>
                  <select id="lsCourseSelect">${courseSelectOptions(course)}</select>
                </label>
                <label class="study-field">
                  <span>Module</span>
                  <input id="lsModule" placeholder="e.g. Cardiovascular" value="${esc(courseModuleName(course) || '')}">
                </label>
              </div>
              <label class="study-field">
                <span>Topic</span>
                <input id="lsTopic" class="ss-topic-input" placeholder="e.g. Cardiac cycle &amp; heart sounds">
              </label>
            </div>
            <div class="ss-step">
              <div class="ss-step-head"><span class="ss-step-num">02</span><h3>Method &amp; duration</h3></div>
              <div class="ss-control-block">
                <span class="ss-label">Focus length</span>
                <div class="ss-dur-strip" role="group" aria-label="Study duration">
                  ${[25, 30, 45, 60, 90].map(m => `<button type="button" class="ss-dur-pill${initDur === m ? ' is-active' : ''}" data-ls-dur="${m}" aria-pressed="${initDur === m ? 'true' : 'false'}">${m}m</button>`).join('')}
                </div>
                <select id="lsDuration" class="ss-sync-select" aria-label="Study duration in minutes">
                  ${[25, 30, 45, 60, 90].map(m => `<option value="${m}"${initDur === m ? ' selected' : ''}>${m} minutes</option>`).join('')}
                </select>
              </div>
              <div class="ss-control-block">
                <span class="ss-label">Study method</span>
                <div class="ss-method-grid" role="group" aria-label="Study method">
                  ${[
                    ['Active recall', 'Active recall'],
                    ['SQ3R', 'SQ3R'],
                    ['Write and explain', 'Write & explain'],
                    ['Spaced repetition', 'Spaced repetition'],
                    ['Practice testing', 'Practice testing'],
                    ['Interleaving', 'Interleaving'],
                    ['Elaboration & teach-back', 'Teach-back'],
                    ['Dual coding / diagram learning', 'Dual coding'],
                  ].map(([val, label], i) => {
                    const active = (timer?.snapshot?.method || 'Active recall') === val || (!timer?.snapshot?.method && i === 0);
                    return `<button type="button" class="ss-method-chip${active ? ' is-active' : ''}" data-ls-method="${esc(val)}" aria-pressed="${active ? 'true' : 'false'}">${esc(label)}</button>`;
                  }).join('')}
                </div>
                <select id="lsMethod" class="ss-sync-select" aria-label="Study method">
                  <option>Active recall</option>
                  <option>SQ3R</option>
                  <option>Write and explain</option>
                  <option>Spaced repetition</option>
                  <option>Practice testing</option>
                  <option>Interleaving</option>
                  <option>Elaboration &amp; teach-back</option>
                  <option>Dual coding / diagram learning</option>
                </select>
              </div>
              <div class="study-method-line" id="lsMethodGuide">
                <b>Active recall</b>
                <p>Close your notes and retrieve key concepts from memory using a blank page, flashcards or diagrams.</p>
              </div>
            </div>
            <div class="ss-step">
              <div class="ss-step-head"><span class="ss-step-num">03</span><h3>Learning objectives</h3></div>
              <label class="study-field">
                <span>What should you be able to explain, draw or solve?</span>
                <textarea id="lsObjectives" rows="3" placeholder="List 1–3 clear outcomes for this session...">${esc(pending.map(o => '• ' + o.text).join('\n'))}</textarea>
              </label>
              <details class="ux-disclosure"${pending.length ? ' open' : ''}>
                <summary><span>Study-guide suggestions</span><small>${pending.length ? `${pending.length} available` : 'None yet'}</small></summary>
                <div class="study-soft-note" id="lsCourseObjectives">
                  <b>Recommended objectives from your study guide</b>
                  ${pending.map(o => `<p>• ${esc(o.text)}</p>`).join('') || '<p>No pending objectives for this course yet. Write your own above or add a study guide.</p>'}
                </div>
              </details>
            </div>
          </div>
        </section>
        <section class="surface home-card cmd-card ux-card study-timer-card" aria-labelledby="studyTimerTitle">
          <div class="cmd-card-head">
            <div class="cmd-head-title"><h2 id="studyTimerTitle">Focus timer</h2></div>
            <span class="study-live-dot${isRunning ? ' is-running' : ''}" aria-hidden="true"></span>
          </div>
          <div class="study-ring-wrap">
            <svg class="study-ring-svg" viewBox="0 0 196 196" aria-hidden="true">
              <circle class="study-ring-track" cx="98" cy="98" r="84" />
              <circle id="studyRingArc" class="study-ring-arc" cx="98" cy="98" r="84" stroke-dasharray="${RING_CIRC}" stroke-dashoffset="${RING_CIRC}" />
            </svg>
            <div class="study-ring-center">
              <div id="lsClock" class="study-clock-display">${esc(initClock)}</div>
              <p id="lsTimerStatus" class="study-clock-status">Ready</p>
            </div>
          </div>
          <div class="study-timer-actions">
            <button type="button" class="button primary ux-btn" id="lsStart">Start session</button>
            <div class="study-timer-secondary">
              <button type="button" class="button ux-btn-soft" id="lsPause" disabled>Pause</button>
              <button type="button" class="button ux-btn-soft" id="lsReset">Reset</button>
            </div>
          </div>
          <p class="study-timer-tip" id="lsPhase">When time ends, test recall before checking your notes.</p>
        </section>
      </div>
      <div class="cmd-grid study-bottom-grid">
        <section class="surface home-card cmd-card ux-card" aria-labelledby="studyReviewTitle">
          <div class="cmd-card-head">
            <div class="cmd-head-title">
              <h2 id="studyReviewTitle">Spaced review</h2>
              ${activeReviews.length ? `<span class="cmd-count-inline">${dueCount ? `${dueCount} due` : `${activeReviews.length} upcoming`}</span>` : ''}
            </div>
          </div>
          ${reviewRows
            ? `<div class="sched-list">${reviewRows}</div>`
            : `<div class="cmd-empty"><p class="cmd-empty-title">No reviews queued yet</p></div>`}
        </section>
        <section class="surface home-card cmd-card ux-card" aria-labelledby="studyRecentTitle">
          <div class="cmd-card-head">
            <div class="cmd-head-title">
              <h2 id="studyRecentTitle">Recent sessions</h2>
              ${sessions.length ? `<span class="cmd-count-inline">${sessions.length} shown</span>` : ''}
            </div>
          </div>
          ${sessionRows
            ? `<div class="sched-list">${sessionRows}</div>`
            : `<div class="cmd-empty"><p class="cmd-empty-title">No sessions logged yet</p></div>`}
        </section>
      </div>
    </div>`;
  };

  revisionPage = function () {
    const checks = [
      'I can explain the case without notes.',
      'I understand the key terms and definitions.',
      'I can explain the relevant mechanisms and clinical relationships.',
      'I can connect the learning objectives back to the case.',
      'I have recorded lecturer feedback and corrections.',
      'I have identified remaining knowledge gaps and scheduled revision.',
    ];
    const doneCount = checks.filter((_, i) => Boolean(db.settings['revision' + i])).length;
    const pct = Math.round((doneCount / checks.length) * 100);
    const cases = db.cases || [];

    return `<div class="ux-page">
      <header class="ux-header">
        <div class="ux-header-copy">
          <h1>Revision</h1>
          <p>${doneCount} of ${checks.length} consolidation checks complete</p>
        </div>
        <div class="ux-header-actions">
          <button type="button" class="button primary ux-btn" data-page="learning">Open Study Studio</button>
        </div>
      </header>
      <div class="cmd-grid">
        <section class="surface home-card cmd-card ux-card">
          <div class="cmd-card-head">
            <div class="cmd-head-title"><h2>Consolidation check</h2></div>
            <span class="cmd-progress-pct">${pct}%</span>
          </div>
          <div class="cmd-progress-row" aria-label="${doneCount} of ${checks.length} done">
            <div class="cmd-progress-track" aria-hidden="true"><span class="cmd-progress-fill" style="width:${pct}%"></span></div>
          </div>
          <div class="ux-check-list">
            ${checks.map((label, i) => {
              const checked = Boolean(db.settings['revision' + i]);
              return `<label class="ux-check-card${checked ? ' is-done' : ''}">
                <input type="checkbox" data-revision="${i}" ${checked ? 'checked' : ''}>
                <span>${esc(label)}</span>
              </label>`;
            }).join('')}
          </div>
        </section>
        <section class="surface home-card cmd-card ux-card">
          <div class="cmd-card-head">
            <div class="cmd-head-title">
              <h2>Cases to consolidate</h2>
              ${cases.length ? `<span class="cmd-count-inline">${cases.length}</span>` : ''}
            </div>
          </div>
          ${cases.length
            ? `<div class="sched-list">${cases.map(c => `<article class="study-item-row">
                <span class="ux-icon-chip">${uxIcons.journal}</span>
                <div class="study-item-copy">
                  <b>${esc(c.title)}</b>
                  <small>${esc(c.module || 'PBL case')} · ${caseProgress(c.id)}% complete</small>
                </div>
                <button type="button" class="sched-mini-btn" data-open="${esc(c.id)}" data-goto="consolidation">Revise</button>
              </article>`).join('')}</div>`
            : `<div class="cmd-empty"><p class="cmd-empty-title">No cases added yet</p><button type="button" class="cmd-empty-action" data-page="cases">Open Case Journals</button></div>`}
        </section>
      </div>
    </div>`;
  };

  pastQuestionsPage = function () {
    const items = db.pastQuestionPdfs || [];
    const typed = db.pastQuestions || [];
    const groups = [...new Set(items.map(x => x.course || 'General'))];
    const donePdfs = items.filter(x => x.done).length;
    const showUpload = uxOpen.pqUpload || items.length === 0;
    const showTyped = uxOpen.pqTyped;

    return `<div class="ux-page">
      <header class="ux-header">
        <div class="ux-header-copy">
          <h1>Past questions</h1>
          <p>${items.length} ${items.length === 1 ? 'paper' : 'papers'} saved · ${donePdfs} completed</p>
        </div>
        <div class="ux-header-actions">
          <button type="button" class="button primary ux-btn" data-ux-toggle="pqUpload">${uxIcons.upload}<span>Upload PDF</span></button>
          <button type="button" class="button ux-btn-soft" data-ux-toggle="pqTyped">${plusSvg}<span>Typed question</span></button>
        </div>
      </header>
      ${showUpload ? `<section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head"><div class="cmd-head-title"><h2>Upload a past-question PDF</h2></div></div>
        <form id="pastPdfFormV2" class="ux-form-grid">
          <label class="study-field"><span>Course</span><select name="course" required>${courseSelectOptions(selectedSubject)}</select></label>
          <label class="study-field"><span>Paper title</span><input name="title" required placeholder="e.g. Anatomy 2025 past questions"></label>
          <label class="study-field"><span>Academic year</span><input name="year" placeholder="e.g. 2025/2026"></label>
          <label class="study-field"><span>Semester</span><select name="semester"><option>Semester 1</option><option>Semester 2</option><option>Other</option></select></label>
          <label class="study-field ux-span-2"><span>Choose PDF</span><input name="file" type="file" accept="application/pdf,.pdf" required></label>
          <div class="ux-span-2 ux-form-actions"><button type="submit" class="button primary ux-btn">Save PDF paper</button></div>
        </form>
        <p class="ux-foot-note">Saved locally in this browser. Include backups when moving devices.</p>
      </section>` : ''}
      ${showTyped ? `<section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head"><div class="cmd-head-title"><h2>Add a typed practice question</h2></div></div>
        <form id="pastQuestionFormV2" class="ux-form-grid">
          <label class="study-field"><span>Course</span><input name="subject" list="pastCourseList" required placeholder="Course name"></label>
          <datalist id="pastCourseList">${courseNamesFromTimetable().map(c => `<option value="${esc(c)}">`).join('')}</datalist>
          <label class="study-field"><span>Topic</span><input name="topic" placeholder="Topic"></label>
          <label class="study-field ux-span-2"><span>Question</span><textarea name="question" rows="3" required placeholder="Write the question prompt..."></textarea></label>
          <label class="study-field ux-span-2"><span>Answer / explanation</span><textarea name="answer" rows="3" placeholder="Optional model answer..."></textarea></label>
          <label class="study-field"><span>Year</span><input name="year" placeholder="e.g. 2025"></label>
          <label class="study-field"><span>Source</span><input name="source" placeholder="Optional source"></label>
          <div class="ux-span-2 ux-form-actions"><button type="submit" class="button primary ux-btn">Save question</button></div>
        </form>
      </section>` : ''}
      <section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head">
          <div class="cmd-head-title"><h2>Question bank</h2><span class="cmd-count-inline">${donePdfs}/${items.length} done</span></div>
        </div>
        ${groups.length
          ? groups.map(course => `<div class="ux-group-block">
              <h3 class="ux-group-label">${esc(course)}</h3>
              <div class="sched-list">
                ${items.filter(x => (x.course || 'General') === course).map(q => `<article class="study-item-row${q.done ? ' is-done' : ''}">
                  <label class="ux-inline-check">
                    <input type="checkbox" data-pdf-done="${esc(q.id)}" ${q.done ? 'checked' : ''}>
                    <span class="study-item-copy">
                      <b>${esc(q.title)}</b>
                      <small>${esc([q.year || 'Year unset', q.semester || 'Semester unset', q.done ? 'Completed' : 'Pending'].join(' · '))}</small>
                    </span>
                  </label>
                  <div class="study-item-actions">
                    <button type="button" class="sched-mini-btn" data-pdf-open="${esc(q.id)}">Open</button>
                    <button type="button" class="sched-icon-action" data-pdf-delete="${esc(q.id)}" aria-label="Delete ${esc(q.title)}">${trashSvg}</button>
                  </div>
                </article>`).join('')}
              </div>
            </div>`).join('')
          : `<div class="cmd-empty"><p class="cmd-empty-title">No past-question PDFs uploaded yet</p></div>`}
      </section>
      ${typed.length ? `<section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head"><div class="cmd-head-title"><h2>Typed practice questions</h2><span class="cmd-count-inline">${typed.length}</span></div></div>
        <div class="sched-list">
          ${typed.map(q => `<article class="study-item-row">
            <label class="ux-inline-check">
              <input type="checkbox" data-question-done-v2="${esc(q.id)}" ${q.done ? 'checked' : ''}>
              <span class="study-item-copy">
                <b>${esc(q.question)}</b>
                <small>${esc([q.subject, q.topic || 'General', q.year || ''].filter(Boolean).join(' · '))}</small>
              </span>
            </label>
            <span class="sched-tag is-muted">${q.done ? 'Done' : 'To do'}</span>
          </article>`).join('')}
        </div>
      </section>` : ''}
    </div>`;
  };

  youtubeLearningPage = function () {
    const creators = db.savedYouTubers || [];
    const videos = db.weekendVideos || [];
    const courses = courseNamesFromTimetable();
    const selected = selectedSubject || courses[0] || '';
    const recs = recommendedCreatorsFor(selected);

    return `<div class="ux-page">
      <header class="ux-header">
        <div class="ux-header-copy">
          <h1>Learning videos</h1>
          <p>${creators.length} saved ${creators.length === 1 ? 'channel' : 'channels'} · ${videos.length} queued</p>
        </div>
        <div class="ux-header-actions">
          <select id="ytCourseFilter" class="ux-header-select" aria-label="Filter by course">${courseSelectOptions(selected)}</select>
          <button type="button" class="button primary ux-btn" data-ux-toggle="ytPick">${plusSvg}<span>Plan video</span></button>
          <button type="button" class="button ux-btn-soft" data-ux-toggle="ytCreator">Add channel</button>
        </div>
      </header>
      ${uxOpen.ytPick ? `<section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head"><div class="cmd-head-title"><h2>Plan a video reminder</h2></div></div>
        <form id="ytPickFormV2" class="ux-form-grid">
          <label class="study-field"><span>Course</span><select name="subject" required>${courseSelectOptions(selected)}</select></label>
          <label class="study-field"><span>Topic</span><input name="topic" required placeholder="e.g. Cardiac cycle"></label>
          <label class="study-field"><span>Preferred creator</span><select name="creator"><option value="">Choose saved creator</option>${creators.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></label>
          <label class="study-field"><span>Video title</span><input name="title" placeholder="Optional title"></label>
          <label class="study-field ux-span-2"><span>Direct video link</span><input name="url" type="url" placeholder="Optional — otherwise searches YouTube"></label>
          <label class="study-field"><span>Frequency</span><select name="cadence"><option>Every weekend</option><option>Twice a week</option><option>Weekly</option><option>Fortnightly</option><option>Monthly</option><option>One-time reminder</option></select></label>
          <label class="study-field"><span>Day</span><select name="day"><option>Saturday</option><option>Sunday</option><option>Monday</option><option>Wednesday</option><option>Friday</option></select></label>
          <label class="study-field"><span>Time</span><input name="time" type="time" value="10:00"></label>
          <div class="ux-span-2 ux-form-actions"><button type="submit" class="button primary ux-btn">Save video reminder</button></div>
        </form>
      </section>` : ''}
      ${uxOpen.ytCreator ? `<section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head"><div class="cmd-head-title"><h2>Save a trusted channel</h2></div></div>
        <form id="ytCreatorFormV2" class="ux-form-grid">
          <label class="study-field"><span>Creator name</span><input name="name" required placeholder="e.g. Ninja Nerd"></label>
          <label class="study-field"><span>Channel link</span><input name="url" type="url" required placeholder="https://www.youtube.com/@..."></label>
          <label class="study-field ux-span-2"><span>Courses or topics</span><input name="interests" placeholder="e.g. physiology, anatomy, pathology"></label>
          <div class="ux-span-2 ux-form-actions"><button type="submit" class="button primary ux-btn">Save channel</button></div>
        </form>
      </section>` : ''}
      <div class="cmd-grid">
        <section class="surface home-card cmd-card ux-card">
          <div class="cmd-card-head">
            <div class="cmd-head-title"><h2>Recommended educators</h2><span class="cmd-count-inline">${esc(selected || 'General')}</span></div>
          </div>
          <div class="sched-list">
            ${recs.map(c => `<article class="study-item-row">
              <span class="ux-icon-chip">${uxIcons.play}</span>
              <div class="study-item-copy">
                <b>${esc(c.name)}</b>
                <small>${esc(c.interests)}</small>
              </div>
              <div class="study-item-actions">
                <a class="sched-mini-btn" href="${esc(c.url)}" target="_blank" rel="noopener">Open</a>
                <button type="button" class="sched-mini-btn is-accent" data-yt-save-recommend="${esc(c.name)}">Save</button>
              </div>
            </article>`).join('')}
          </div>
        </section>
        <section class="surface home-card cmd-card ux-card">
          <div class="cmd-card-head">
            <div class="cmd-head-title"><h2>Saved channels</h2><span class="cmd-count-inline">${creators.length}</span></div>
            <button type="button" class="link-btn" data-ux-toggle="ytCreator">+ Add</button>
          </div>
          ${creators.length
            ? `<div class="sched-list">${creators.map(c => `<article class="study-item-row">
                <span class="ux-icon-chip">${uxIcons.play}</span>
                <div class="study-item-copy">
                  <b>${esc(c.name)}</b>
                  <small>${esc(c.interests || 'Medical learning creator')}</small>
                </div>
                <div class="study-item-actions">
                  <a class="sched-mini-btn" href="${esc(c.url)}" target="_blank" rel="noopener">Channel</a>
                  <button type="button" class="sched-icon-action" data-acad-creator-delete="${esc(c.id)}" aria-label="Remove ${esc(c.name)}">${trashSvg}</button>
                </div>
              </article>`).join('')}</div>`
            : `<div class="cmd-empty"><p class="cmd-empty-title">No saved channels yet</p></div>`}
        </section>
      </div>
      <section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head">
          <div class="cmd-head-title"><h2>Watch queue</h2><span class="cmd-count-inline">${videos.length}</span></div>
          <button type="button" class="link-btn" data-ux-toggle="ytPick">+ Plan video</button>
        </div>
        ${videos.length
          ? `<div class="sched-list">${videos.map(v => `<article class="study-item-row">
              <span class="study-row-dot${v.watched ? '' : ' is-due'}" aria-hidden="true"></span>
              <div class="study-item-copy">
                <b>${esc(v.topic)}</b>
                <small>${esc([v.subject, v.creatorName || '', v.cadence || 'One-time', v.watched ? 'Watched' : 'To watch'].filter(Boolean).join(' · '))}</small>
              </div>
              <div class="study-item-actions">
                <a class="sched-mini-btn" href="${esc(v.url || ('https://www.youtube.com/results?search_query=' + encodeURIComponent(v.topic + ' ' + v.subject + ' medical education')))}" target="_blank" rel="noopener">${v.url ? 'Watch' : 'Find'}</a>
                <button type="button" class="sched-mini-btn${v.watched ? '' : ' is-accent'}" data-acad-video-watched="${esc(v.id)}">${v.watched ? 'Watched' : 'Mark done'}</button>
              </div>
            </article>`).join('')}</div>`
          : `<div class="cmd-empty"><p class="cmd-empty-title">No videos queued yet</p></div>`}
      </section>
    </div>`;
  };

  /* ── PBL IDENTITY DIALOG (dedicated, neat, properly padded) ── */
  openPblIdentityPrompt = function () {
    let dlg = document.getElementById('pblIdentityDialog');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'pblIdentityDialog';
      dlg.className = 'pbl-id-dialog';
      dlg.setAttribute('aria-labelledby', 'pblIdTitle');
      dlg.addEventListener('click', event => {
        if (event.target === dlg) dlg.close();
      });
      document.body.appendChild(dlg);
    }
    const current = String(db.profile?.pblIdentity || '').trim();
    const suggestions = (typeof pblMemberSuggestions === 'function' ? pblMemberSuggestions() : [])
      .map(s => String(s || '').trim())
      .filter(Boolean)
      .filter((v, i, arr) => arr.findIndex(x => x.toLowerCase() === v.toLowerCase()) === i)
      .slice(0, 14);
    const chipsHtml = suggestions.length
      ? `<div class="pbl-id-picks">
          <span class="pbl-id-picks-label">Quick pick from your group</span>
          <div class="pbl-id-chips">${suggestions.map(n => `<button type="button" class="pbl-id-chip${n.toLowerCase() === current.toLowerCase() ? ' is-selected' : ''}" data-pbl-pick="${esc(n)}">${esc(n)}</button>`).join('')}</div>
        </div>`
      : '';
    dlg.innerHTML = `<div class="pbl-id-card">
      <div class="pbl-id-head">
        <div class="pbl-id-icon" aria-hidden="true">${icon('group')}</div>
        <button type="button" class="pbl-id-close" id="closePblIdentity" aria-label="Close">${icon('close')}</button>
      </div>
      <div class="pbl-id-copy">
        <h2 id="pblIdTitle">Your name in PBL</h2>
        <p>Enter the name or nickname your group uses for you so assigned roles, rotations, and reminders match automatically.</p>
      </div>
      <form id="pblIdentityForm" class="pbl-id-form">
        <label class="pbl-id-field" for="pblIdentityInput">
          <span>PBL group name</span>
          <input id="pblIdentityInput" type="text" list="pblIdentityOptions" required maxlength="80" placeholder="e.g. Ama, Kwame, or Jess" autocomplete="off" value="${esc(current)}">
        </label>
        <datalist id="pblIdentityOptions">${suggestions.map(n => `<option value="${esc(n)}"></option>`).join('')}</datalist>
        ${chipsHtml}
        <p class="pbl-id-note">This stays separate from your main student profile. You can update it anytime inside PBL Centre.</p>
        <div class="pbl-id-actions">
          <button type="button" class="button ghost pbl-id-btn-cancel" id="cancelPblIdentity">Not now</button>
          <button type="submit" class="button primary pbl-id-btn-save">Save PBL name</button>
        </div>
      </form>
    </div>`;

    if (!dlg.open) dlg.showModal();
    const input = dlg.querySelector('#pblIdentityInput');
    const syncSelectedChip = val => {
      const target = String(val || '').trim().toLowerCase();
      dlg.querySelectorAll('[data-pbl-pick]').forEach(chip => {
        chip.classList.toggle('is-selected', target && chip.dataset.pblPick.toLowerCase() === target);
      });
    };
    dlg.querySelector('#closePblIdentity').onclick = () => dlg.close();
    dlg.querySelector('#cancelPblIdentity').onclick = () => dlg.close();
    dlg.querySelectorAll('[data-pbl-pick]').forEach(chip => {
      chip.onclick = () => {
        if (!input) return;
        input.value = chip.dataset.pblPick;
        syncSelectedChip(input.value);
        input.focus();
      };
    });
    input?.addEventListener('input', () => syncSelectedChip(input.value));
    dlg.querySelector('#pblIdentityForm').onsubmit = event => {
      event.preventDefault();
      const name = String(input?.value || '').trim();
      if (!name) {
        notify('Enter the name your PBL group uses for you.');
        input?.focus();
        return;
      }
      db.profile.pblIdentity = name;
      if (typeof pblRememberMember === 'function') pblRememberMember(name);
      save();
      dlg.close();
      render();
      notify(`PBL name saved as ${name}.`);
    };
    setTimeout(() => input?.focus({ preventScroll: true }), 60);
  };

  /* ── PBL HUB: Overview, Cases, Meetings, Roles, Rotation, Minutes, Tasks, Guide ── */
  let pblCalFilter = 'all';
  let roleSchedFilter = 'all';
  let guideTab = 'basics';

  function pblWeekDateRange(startIso, weekNum) {
    if (!startIso) return { label: '', isCurrent: false };
    const base = new Date(startIso + 'T12:00:00');
    if (Number.isNaN(base.getTime())) return { label: '', isCurrent: false };
    const s = new Date(base.getTime() + (weekNum - 1) * 7 * 86400000);
    const e = new Date(s.getTime() + 6 * 86400000);
    const fmtShort = d => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    const todayIso = isoToday();
    const t = new Date(todayIso + 'T12:00:00').getTime();
    const isCurrent = t >= s.getTime() - 43200000 && t <= e.getTime() + 43200000;
    return { label: `${fmtShort(s)} – ${fmtShort(e)}`, isCurrent };
  }

  pblCentrePage = function () {
    const pblMeetings = pblAllMeetings();
    const upcoming = pblMeetings.filter(e => e.date >= isoToday()).sort((a, b) => (a.date + ' ' + (a.time || '')).localeCompare(b.date + ' ' + (b.time || '')));
    const next = upcoming[0];
    const openTasks = (db.tasks || []).filter(t => !t.done).length;
    const activeCases = (db.cases || []).filter(c => c.status !== 'Completed').length;
    const pblName = String(db.profile?.pblIdentity || '').trim();
    const nextRole = next ? (pblMyRoleForMeeting(next)?.role || next.role || 'Not assigned') : '';

    const groupTools = [
      ['cases', uxIcons.journal, 'Case journals', `${activeCases} active`],
      ['calendar', uxIcons.calendar, 'Meetings & roles', `${upcoming.length} upcoming`],
      ['roletimetable', uxIcons.users, 'Role schedule', pblName ? `Filtered to ${pblName}` : 'Set your PBL name'],
      ['pblrotation', uxIcons.rotate, 'Role rotation', `${(db.pblAutoRoster || []).length} members`],
    ];
    const recordTools = [
      ['secretary', uxIcons.fileText, 'Secretary minutes', `${(db.minutes || []).length} saved`],
      ['tasks', uxIcons.checkSquare, 'Research tasks', `${openTasks} open`],
      ['guide', uxIcons.compass, 'PBL field guide', 'Process & worked example'],
    ];

    const renderToolGrid = list => `<div class="ux-tool-grid">${list.map(([slug, svg, title, meta]) => `<button type="button" class="ux-tool-tile" data-page="${slug}">
      <span class="ux-tool-icon">${svg}</span>
      <span class="ux-tool-copy"><b>${esc(title)}</b><small>${esc(meta)}</small></span>
      <span class="ux-tool-arrow" aria-hidden="true">${uxIcons.arrowRight}</span>
    </button>`).join('')}</div>`;

    return `<div class="ux-page">
      <header class="ux-header">
        <div class="ux-header-copy">
          <h1>PBL Centre</h1>
          <p>${pblName ? `Recognised as ${esc(pblName)}` : 'Set your PBL name to match your assigned role'}</p>
        </div>
        <div class="ux-header-actions">
          <button type="button" class="button ux-btn-soft" id="choosePblIdentity">${uxIcons.user}<span>${pblName ? esc(pblName) : 'Set PBL name'}</span></button>
          <button type="button" class="button primary ux-btn" data-new="event">${plusSvg}<span>Meeting</span></button>
        </div>
      </header>
      <section class="ux-spotlight">
        <div class="ux-spotlight-left">
          <span class="ux-eyebrow">Next PBL meeting</span>
          <h2>${next ? esc(next.title) : 'No meeting scheduled yet'}</h2>
          <p>${next ? esc([fmt(next.date), next.time || '', next.location || '', `Role: ${nextRole}`].filter(Boolean).join(' · ')) : 'Schedule your next group session to track roles and reminders.'}</p>
        </div>
        <div class="ux-spotlight-actions">
          ${next ? `<button type="button" class="button ux-btn-on-accent" data-role="${esc(next.id)}">Role briefing</button>` : `<button type="button" class="button ux-btn-on-accent" data-new="event">Schedule meeting</button>`}
        </div>
      </section>
      <div class="ux-stat-strip ux-stat-strip-4" aria-label="PBL summary">
        <div class="ux-stat"><b>${activeCases}</b><span>Active cases</span></div>
        <div class="ux-stat"><b>${openTasks}</b><span>Open tasks</span></div>
        <div class="ux-stat"><b>${upcoming.length}</b><span>Upcoming</span></div>
        <div class="ux-stat"><b>${(db.minutes || []).length}</b><span>Minutes</span></div>
      </div>
      <div class="ux-section-group">
        <h2 class="ux-section-label">Group work</h2>
        ${renderToolGrid(groupTools)}
      </div>
      <div class="ux-section-group">
        <h2 class="ux-section-label">Records &amp; reference</h2>
        ${renderToolGrid(recordTools)}
      </div>
    </div>`;
  };

  casesPage = function () {
    const cases = db.cases || [];
    const activeCount = cases.filter(c => c.status !== 'Completed').length;
    return `<div class="ux-page">
      <header class="ux-header">
        <div class="ux-header-copy">
          <h1>Case journals</h1>
          <p>${cases.length} ${cases.length === 1 ? 'journal' : 'journals'} · ${activeCount} in progress</p>
        </div>
        <div class="ux-header-actions">
          <button type="button" class="button primary ux-btn" data-new="case">${plusSvg}<span>New case</span></button>
        </div>
      </header>
      ${cases.length ? `<div class="ux-search-bar">
        ${uxIcons.search}
        <input id="caseSearch" placeholder="Search by case title or module" aria-label="Search case journals">
      </div>` : ''}
      <div class="ux-case-grid">
        ${cases.map(c => {
          const pct = caseProgress(c.id);
          const isDone = c.status === 'Completed';
          return `<article class="case-tile ux-case-card">
            <div class="ux-case-top">
              <span class="sched-tag">${esc(c.month || 'General')}</span>
              <span class="sched-tag${isDone ? '' : ' is-muted'}">${esc(c.status || 'In progress')}</span>
            </div>
            <h3>${esc(c.title)}</h3>
            <p>${esc(c.module || 'PBL module')}</p>
            <div class="ux-case-progress">
              <div class="cmd-progress-track" aria-hidden="true"><span class="cmd-progress-fill" style="width:${pct}%"></span></div>
              <span class="cmd-progress-pct">${pct}%</span>
            </div>
            <div class="ux-case-actions">
              <button type="button" class="button primary ux-btn" data-open="${esc(c.id)}">Continue</button>
              <button type="button" class="button ux-btn-soft" data-edit="${esc(c.id)}">Edit</button>
            </div>
          </article>`;
        }).join('') || `<section class="surface home-card cmd-card ux-card cmd-empty ux-empty-wide">
          <span class="ux-icon-chip ux-icon-chip-lg">${uxIcons.journal}</span>
          <p class="cmd-empty-title">Your first case starts here</p>
          <p class="ux-empty-sub">Create a case journal to track meetings, objectives, notes and revision.</p>
          <button type="button" class="button primary ux-btn" data-new="case">${plusSvg}<span>Create first case</span></button>
        </section>`}
      </div>
    </div>`;
  };

  calendarPage = function () {
    const todayIso = isoToday();
    const allEvents = [...(db.events || [])].sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
    const upcomingEvents = allEvents.filter(e => !e.date || e.date >= todayIso);
    const pastEvents = allEvents.filter(e => e.date && e.date < todayIso).reverse();
    const shown = pblCalFilter === 'upcoming' ? upcomingEvents : pblCalFilter === 'past' ? pastEvents : allEvents;
    return `<div class="ux-page">
      <header class="ux-header">
        <div class="ux-header-copy">
          <h1>PBL timetable &amp; roles</h1>
          <p>${upcomingEvents.length} upcoming · ${allEvents.length} total ${allEvents.length === 1 ? 'meeting' : 'meetings'}</p>
        </div>
        <div class="ux-header-actions">
          <button type="button" class="button primary ux-btn" data-new="event">${plusSvg}<span>Meeting</span></button>
          <button type="button" class="button ux-btn-soft" data-ux-toggle="pblImport">${uxIcons.upload}<span>Import</span></button>
        </div>
      </header>
      ${uxOpen.pblImport ? `<section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head"><div class="cmd-head-title"><h2>Import group timetable</h2></div></div>
        <div class="ux-import-row">
          <input type="file" id="pblGroupUpload" accept=".pdf,.csv,.txt,application/pdf,text/csv,text/plain">
          <button class="button primary ux-btn" id="readPblGroupUpload" type="button">Read file</button>
        </div>
        <div id="pblGroupUploadPreview"></div>
      </section>` : ''}
      ${allEvents.length ? filterPillsHtml('data-cal-filter', pblCalFilter, [
        ['all', 'All', allEvents.length],
        ['upcoming', 'Upcoming', upcomingEvents.length],
        ['past', 'Past', pastEvents.length],
      ]) : ''}
      <section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head">
          <div class="cmd-head-title"><h2>${pblCalFilter === 'upcoming' ? 'Upcoming meetings' : pblCalFilter === 'past' ? 'Past meetings' : 'Scheduled meetings'}</h2><span class="cmd-count-inline">${shown.length}</span></div>
          <button type="button" class="link-btn" data-page="roletimetable">Role schedule</button>
        </div>
        ${shown.length
          ? `<div class="sched-list">${shown.map(e => {
              const dt = e.date ? new Date(e.date + 'T12:00:00') : null;
              const info = typeof pblMyRoleForMeeting === 'function' ? pblMyRoleForMeeting(e) : null;
              const myRole = (info?.role && info.role !== 'Not assigned') ? info.role : (e.role || '');
              const weekLabel = e.date && typeof pblWeekNumber === 'function' ? `Week ${pblWeekNumber(e.date)}` : '';
              return `<article class="study-item-row pg-meeting-row">
                <div class="ux-date-tile">
                  <b>${dt ? dt.getDate() : '—'}</b>
                  <small>${dt ? dt.toLocaleDateString(undefined, { month: 'short' }).toUpperCase() : 'TBD'}</small>
                </div>
                <div class="study-item-copy">
                  <b>${esc(e.title)}</b>
                  <small>${esc([weekLabel, e.type || 'PBL meeting', e.time || '', e.location || ''].filter(Boolean).join(' · '))}</small>
                </div>
                <div class="study-item-actions pg-row-actions">
                  <span class="sched-tag${myRole && myRole !== 'Not assigned' ? ' is-accent' : ' is-muted'}">${esc(myRole || 'Unassigned')}</span>
                  <button type="button" class="sched-mini-btn" data-role="${esc(e.id)}">Briefing</button>
                </div>
              </article>`;
            }).join('')}</div>`
          : `<div class="cmd-empty"><p class="cmd-empty-title">${allEvents.length ? 'No meetings in this view' : 'No group meetings yet'}</p><button type="button" class="cmd-empty-action" data-new="event">+ Add meeting</button></div>`}
      </section>
      <div class="ux-section-group">
        <h2 class="ux-section-label">Group responsibilities</h2>
        <div class="ux-role-grid">
          ${PBL_ROLE_KEYS.map(r => `<article class="surface home-card ux-role-card">
            <span class="ux-tool-icon">${roleSvg(r)}</span>
            <h3>${esc(r)}</h3>
            <p>${esc(roleInfo[r]?.purpose || '')}</p>
            <button type="button" class="link-btn" data-role-info="${esc(r)}">View responsibilities</button>
          </article>`).join('')}
        </div>
      </div>
    </div>`;
  };

  roleTimetablePage = function () {
    const todayIso = isoToday();
    const events = pblAllMeetings().filter(e => e.date);
    const myName = String(db.profile?.pblIdentity || '').trim();
    const annotated = events.map(e => {
      const info = pblMyRoleForMeeting(e);
      const role = info.role || 'Not assigned';
      const hasRole = role !== 'Not assigned';
      return { e, role, hasRole, isUpcoming: e.date >= todayIso };
    });
    const mineCount = annotated.filter(x => x.hasRole).length;
    const upCount = annotated.filter(x => x.isUpcoming).length;
    const shown = roleSchedFilter === 'mine'
      ? annotated.filter(x => x.hasRole)
      : roleSchedFilter === 'upcoming'
        ? annotated.filter(x => x.isUpcoming)
        : annotated;

    return `<div class="ux-page">
      <header class="ux-header">
        <div class="ux-header-copy">
          <h1>Role schedule</h1>
          <p>${myName ? `Highlighting roles for ${esc(myName)}` : 'Set your PBL name in Overview to highlight your role'}</p>
        </div>
        <div class="ux-header-actions">
          <button type="button" class="button primary ux-btn" data-new="event">${plusSvg}<span>Meeting</span></button>
          <button type="button" class="button ux-btn-soft" id="addManualPblRole">Add role</button>
          <button type="button" class="button ux-btn-soft" data-ux-toggle="roleImport">${uxIcons.upload}<span>Import</span></button>
        </div>
      </header>
      ${uxOpen.roleImport ? `<section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head"><div class="cmd-head-title"><h2>Import role timetable</h2></div></div>
        <div class="ux-import-row">
          <input type="file" id="pblRoleUpload" accept=".pdf,.csv,.txt,application/pdf,text/csv,text/plain">
          <button class="button primary ux-btn" type="button" id="readPblRoleUpload">Read file</button>
        </div>
        <div id="pblRoleUploadPreview"></div>
      </section>` : ''}
      ${events.length ? filterPillsHtml('data-role-filter', roleSchedFilter, [
        ['all', 'All meetings', annotated.length],
        ['mine', 'My roles', mineCount],
        ['upcoming', 'Upcoming', upCount],
      ]) : ''}
      ${shown.length
        ? `<div class="ux-meeting-stack">${shown.map(({ e, role, hasRole }) => {
            const assigns = pblMeetingAssignments(e);
            const dt = new Date(e.date + 'T12:00:00');
            return `<article class="surface home-card cmd-card ux-card ux-role-meeting-card${hasRole ? ' is-my-meeting' : ''}">
              <div class="ux-role-meeting-head">
                <div class="ux-date-tile">
                  <b>${dt.getDate()}</b>
                  <small>${dt.toLocaleDateString(undefined, { month: 'short' }).toUpperCase()}</small>
                </div>
                <div class="study-item-copy">
                  <h3>${esc(e.title)}</h3>
                  <small>${esc([`Week ${pblWeekNumber(e.date)}`, fmt(e.date), e.time || '', e.location || ''].filter(Boolean).join(' · '))}</small>
                </div>
                <div class="study-item-actions pg-row-actions">
                  <span class="sched-tag${hasRole ? ' is-accent' : ' is-muted'}">${esc(role)}</span>
                  <button type="button" class="sched-mini-btn" data-role="${esc(e.id)}">Briefing</button>
                  <button type="button" class="sched-mini-btn" data-edit-role="${esc(e.id)}">Edit</button>
                </div>
              </div>
              <div class="ux-roster-grid pg-roster-grid">
                ${PBL_ROLE_KEYS.map(r => {
                  const val = r === 'Member' ? (pblMemberNames(assigns[r]).join(', ') || '—') : (assigns[r] || '—');
                  return `<div class="ux-roster-cell${r === role ? ' is-me' : ''}"><small>${esc(r)}</small><b>${esc(val)}</b></div>`;
                }).join('')}
                <div class="ux-roster-cell"><small>Supervisor</small><b>${esc(assigns.supervisor || '—')}</b></div>
              </div>
            </article>`;
          }).join('')}</div>`
        : `<section class="surface home-card cmd-card ux-card cmd-empty">
            <p class="cmd-empty-title">${events.length ? 'No meetings match this filter' : 'No meeting roles scheduled yet'}</p>
            <button type="button" class="cmd-empty-action" data-new="event">+ Schedule a meeting</button>
          </section>`}
    </div>`;
  };

  pblRoleRotationPage = function () {
    const start = db.settings.pblSemesterStart || db.settings.semesterStart || '';
    const count = Math.max(1, Math.min(30, Number(db.settings.pblSemesterWeeks || 16)));
    const members = db.pblAutoRoster || [];
    const roster = members.join('\n');
    const weekMeta = Array.from({ length: count }, (_, i) => pblWeekDateRange(start, i + 1));
    const currentWeekIdx = weekMeta.findIndex(w => w.isCurrent);
    const openWeekNum = currentWeekIdx >= 0 ? currentWeekIdx + 1 : 1;

    const previews = Array.from({ length: count }, (_, i) => {
      const w = i + 1;
      const a = pblAutoWeekAssignments(w);
      const meta = weekMeta[i];
      const total = pblMemberNames(a.Member).length + PBL_ROLE_KEYS.filter(r => r !== 'Member' && a[r]).length;
      return `<details class="ux-week-acc pg-week-acc${meta.isCurrent ? ' is-current-week' : ''}"${w === openWeekNum ? ' open' : ''}>
        <summary>
          <span class="pg-week-title">
            <b>Week ${w}</b>
            ${meta.label ? `<small>${esc(meta.label)}</small>` : ''}
            ${meta.isCurrent ? '<em class="pg-now-pill">This week</em>' : ''}
          </span>
          <span class="pg-week-count">${total} assigned</span>
        </summary>
        <div class="ux-roster-grid pg-roster-grid">
          ${PBL_ROLE_KEYS.map(r => {
            const val = r === 'Member' ? (a.Member || '—') : (a[r] || '—');
            const isMe = typeof pblIsCurrentStudent === 'function' && pblIsCurrentStudent(val);
            return `<div class="ux-roster-cell${isMe ? ' is-me' : ''}"><small>${esc(r)}</small><b>${esc(val)}</b></div>`;
          }).join('')}
        </div>
      </details>`;
    }).join('');

    const reminderSteps = [
      ['1', 'Set your PBL name inside PBL Centre Overview so your role is recognised.'],
      ['2', 'Enter every group member once and generate the semester rotation.'],
      ['3', 'Schedule Meeting 1, Meeting 2, and Friday presentations.'],
      ['4', 'Each meeting automatically inherits its semester week’s assigned roles.'],
      ['5', 'Preparation notices appear on Home ahead of your assigned meeting.'],
    ];

    return `<div class="ux-page">
      <header class="ux-header">
        <div class="ux-header-copy">
          <h1>Role rotation</h1>
          <p>${members.length} ${members.length === 1 ? 'member' : 'members'} · ${count} weeks planned</p>
        </div>
        <div class="ux-header-actions">
          <button type="button" class="button ux-btn-soft" data-page="roletimetable">Role schedule</button>
        </div>
      </header>
      <div class="ux-stat-strip ux-stat-strip-4" aria-label="Rotation summary">
        <div class="ux-stat"><b>${members.length}</b><span>Members</span></div>
        <div class="ux-stat"><b>${count}</b><span>Weeks</span></div>
        <div class="ux-stat"><b>${currentWeekIdx >= 0 ? `Wk ${currentWeekIdx + 1}` : '—'}</b><span>Current</span></div>
        <div class="ux-stat"><b>4</b><span>Rotating roles</span></div>
      </div>
      <div class="cmd-grid pg-rotation-grid">
        <section class="surface home-card cmd-card ux-card">
          <div class="cmd-card-head"><div class="cmd-head-title"><h2>Semester settings</h2></div></div>
          <div class="study-form">
            <label class="study-field"><span>Semester start date</span><input type="date" id="pblRotationStart" value="${esc(start)}"></label>
            <label class="study-field"><span>Number of weeks</span><input type="number" id="pblRotationWeeks" min="1" max="30" value="${count}"></label>
            <label class="study-field"><span>Supervisor (optional)</span><input id="pblRotationSupervisor" value="${esc(db.settings.pblSupervisor || '')}" placeholder="Supervisor name"></label>
            <div class="ux-form-actions"><button type="button" class="button primary ux-btn" id="savePblRotationSettings">Save settings</button></div>
          </div>
        </section>
        <section class="surface home-card cmd-card ux-card">
          <div class="cmd-card-head"><div class="cmd-head-title"><h2>Group roster</h2><span class="cmd-count-inline">${members.length} saved</span></div></div>
          <form id="pblAutoRosterForm" class="study-form">
            <label class="study-field">
              <span>Member names (one per line, minimum 4)</span>
              <textarea id="pblAutoRosterNames" rows="7" placeholder="Enter one name per line">${esc(roster)}</textarea>
            </label>
            <div class="ux-form-actions"><button class="button primary ux-btn" type="submit">Generate rotation</button></div>
          </form>
        </section>
      </div>
      <section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head"><div class="cmd-head-title"><h2>Weekly preview</h2><span class="cmd-count-inline">${count} weeks</span></div></div>
        ${members.length
          ? `<div class="ux-acc-list">${previews}</div>`
          : `<div class="cmd-empty"><p class="cmd-empty-title">Add at least 4 group members above to preview the rotation</p></div>`}
      </section>
      <section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head"><div class="cmd-head-title"><h2>How reminders work</h2></div></div>
        <ol class="ux-step-list">
          ${reminderSteps.map(([n, text]) => `<li><span class="ux-step-badge">${n}</span><span>${esc(text)}</span></li>`).join('')}
        </ol>
      </section>
    </div>`;
  };

  secretaryPage = function () {
    const list = [...(db.minutes || [])].sort((a, b) => (b.updatedAt || b.date || '').localeCompare(a.updatedAt || a.date || ''));
    const active = (db.minutes || []).find(m => m.id === activeMinuteId);
    if (active) {
      const field = (label, key, placeholder = 'Write official minutes here…', wide = true) =>
        `<label class="study-field${wide ? ' ux-span-2' : ''}"><span>${esc(label)}</span><textarea rows="3" data-minute-field="${key}" data-minute-id="${esc(active.id)}" placeholder="${esc(placeholder)}">${esc(active[key] || '')}</textarea></label>`;
      const inp = (label, key, type = 'text') =>
        `<label class="study-field"><span>${esc(label)}</span><input type="${type}" data-minute-field="${key}" data-minute-id="${esc(active.id)}" value="${esc(active[key] || '')}"></label>`;

      const secChecks = [
        ['A', 'Particulars', ['title', 'date', 'chairperson', 'secretary']],
        ['B', 'Attendance', ['attendance', 'agenda']],
        ['C', 'Opening', ['opening', 'unfamiliarWords', 'definitions']],
        ['D', 'Problem', ['problemDefinition', 'brainstorm']],
        ['E', 'Inventory', ['known', 'unknown']],
        ['F', 'Objectives', ['learningObjectives']],
        ['G', 'Actions', ['evaluation', 'actionPoints']],
        ['H', 'Closing', ['nextDate', 'closing']],
      ];
      const filledSections = secChecks.filter(([, , keys]) => keys.some(k => String(active[k] || '').trim())).length;

      return `<div class="ux-page">
        <button type="button" class="ux-back-btn" data-minute-back>${uxIcons.back}<span>All minutes</span></button>
        <header class="ux-header">
          <div class="ux-header-copy">
            <h1>${esc(active.title || 'Meeting minutes')}</h1>
            <p>${esc([active.group || 'Group unset', active.meetingType || 'PBL meeting', active.date ? fmt(active.date) : 'Date unset', `${filledSections}/8 sections started`].join(' · '))}</p>
          </div>
          <div class="ux-header-actions">
            <button type="button" class="button ux-btn-soft" id="printMinutes">${uxIcons.printer}<span>Print / PDF</span></button>
            <button type="button" class="button ux-btn-soft" id="wordMinutes">${uxIcons.doc}<span>Word</span></button>
            <button type="button" class="button primary ux-btn" id="saveMinutes">Save</button>
          </div>
        </header>
        <nav class="pg-jump-strip" aria-label="Minutes sections">
          ${secChecks.map(([code, label, keys]) => {
            const done = keys.some(k => String(active[k] || '').trim());
            return `<button type="button" class="pg-jump-pill${done ? ' is-filled' : ''}" data-scroll-target="minSec${code}"><span>${code}</span>${esc(label)}</button>`;
          }).join('')}
        </nav>
        <section id="minSecA" class="surface home-card cmd-card ux-card pg-sec-anchor">
          <div class="cmd-card-head"><div class="cmd-head-title"><h2>A · Meeting particulars</h2></div></div>
          <div class="ux-form-grid">${inp('Meeting title', 'title')}${inp('Course / module', 'course')}${inp('Group', 'group')}${inp('Meeting type', 'meetingType')}${inp('Date', 'date', 'date')}${inp('Start time', 'startTime', 'time')}${inp('End time', 'endTime', 'time')}${inp('Venue', 'venue')}${inp('Chairperson', 'chairperson')}${inp('Secretary', 'secretary')}</div>
        </section>
        <section id="minSecB" class="surface home-card cmd-card ux-card pg-sec-anchor">
          <div class="cmd-card-head"><div class="cmd-head-title"><h2>B · Attendance &amp; agenda</h2></div></div>
          <div class="ux-form-grid">${field('Present / attendance list', 'attendance', 'Name (Role), one per line')}${field('Absent members', 'absent', 'Write “None” if everyone attended.')}${field('Agenda items (one per line)', 'agenda', '1. Opening\n2. Case reading\n…')}</div>
        </section>
        <section id="minSecC" class="surface home-card cmd-card ux-card pg-sec-anchor">
          <div class="cmd-card-head"><div class="cmd-head-title"><h2>C · Opening &amp; unfamiliar terms</h2></div></div>
          <div class="ux-form-grid">${field('Opening time, prayer, introductions, roles and case reading', 'opening')}${field('Unfamiliar words identified', 'unfamiliarWords')}${field('Agreed explanations / definitions', 'definitions')}</div>
        </section>
        <section id="minSecD" class="surface home-card cmd-card ux-card pg-sec-anchor">
          <div class="cmd-card-head"><div class="cmd-head-title"><h2>D · Problem definition &amp; brainstorming</h2></div></div>
          <div class="ux-form-grid">${field('Agreed problem statement', 'problemDefinition')}${field('Brainstorm contributions and hypotheses', 'brainstorm')}</div>
        </section>
        <section id="minSecE" class="surface home-card cmd-card ux-card pg-sec-anchor">
          <div class="cmd-card-head"><div class="cmd-head-title"><h2>E · Systematic inventory</h2></div></div>
          <div class="ux-form-grid">${field('What we know', 'known', 'Facts supported by the case.', false)}${field('What we do not yet know', 'unknown', 'Questions and gaps still needed.', false)}${field('Facilitator input / inventory decisions', 'inventoryNotes')}</div>
        </section>
        <section id="minSecF" class="surface home-card cmd-card ux-card pg-sec-anchor">
          <div class="cmd-card-head"><div class="cmd-head-title"><h2>F · Learning objectives</h2></div></div>
          <div class="ux-form-grid">${field('Agreed learning goals and research allocation', 'learningObjectives', '1. Objective — Assigned to: …')}</div>
        </section>
        <section id="minSecG" class="surface home-card cmd-card ux-card pg-sec-anchor">
          <div class="cmd-card-head"><div class="cmd-head-title"><h2>G · Evaluation &amp; action points</h2></div></div>
          <div class="ux-form-grid">${field('Verbal evaluation / group observations', 'evaluation')}${field('Other business / announcements', 'otherBusiness')}${field('Action points and persons responsible', 'actionPoints', 'Action — Responsible person — Deadline.')}</div>
        </section>
        <section id="minSecH" class="surface home-card cmd-card ux-card pg-sec-anchor">
          <div class="cmd-card-head"><div class="cmd-head-title"><h2>H · Next meeting &amp; closing</h2></div></div>
          <div class="ux-form-grid">${inp('Next meeting day', 'nextDay')}${inp('Next meeting date', 'nextDate', 'date')}${inp('Next meeting time', 'nextTime', 'time')}${inp('Next meeting venue', 'nextVenue')}${field('Closing proceedings', 'closing')}</div>
        </section>
        <div class="ux-footer-bar">
          <button type="button" class="button ux-btn-danger" id="deleteMinutes">Delete record</button>
          <button type="button" class="button primary ux-btn" id="saveMinutesBottom">Save official minutes</button>
        </div>
      </div>`;
    }

    const flow = [
      ['A', 'Meeting particulars & attendance'],
      ['B', 'Opening proceedings'],
      ['C', 'Case discussion & unfamiliar terms'],
      ['D', 'Problem definition'],
      ['E', 'Brainstorming'],
      ['F', 'Systematic inventory'],
      ['G', 'Learning objectives & research'],
      ['H', 'Evaluation & action points'],
      ['I', 'Next meeting & closing'],
    ];

    return `<div class="ux-page">
      <header class="ux-header">
        <div class="ux-header-copy">
          <h1>Secretary minutes</h1>
          <p>${list.length} saved ${list.length === 1 ? 'record' : 'records'}</p>
        </div>
        <div class="ux-header-actions">
          <button type="button" class="button primary ux-btn" id="newMinutes">${plusSvg}<span>New minutes</span></button>
        </div>
      </header>
      <div class="study-studio-grid">
        <section class="surface home-card cmd-card ux-card">
          <div class="cmd-card-head"><div class="cmd-head-title"><h2>Official meeting records</h2><span class="cmd-count-inline">${list.length}</span></div></div>
          ${list.length
            ? `<div class="sched-list">${list.map(m => {
                const dt = m.date ? new Date(m.date + 'T12:00:00') : null;
                return `<article class="study-item-row pg-meeting-row">
                  <div class="ux-date-tile">
                    <b>${dt ? dt.getDate() : '—'}</b>
                    <small>${dt ? dt.toLocaleDateString(undefined, { month: 'short' }).toUpperCase() : 'DATE'}</small>
                  </div>
                  <div class="study-item-copy">
                    <b>${esc(m.title || m.meetingType || 'PBL meeting')}</b>
                    <small>${esc([m.group || 'Group unset', m.secretary || 'Secretary unnamed', m.date ? fmt(m.date) : 'Date unset'].join(' · '))}</small>
                  </div>
                  <div class="study-item-actions pg-row-actions">
                    <button type="button" class="sched-mini-btn" data-edit-minutes="${esc(m.id)}">Open</button>
                  </div>
                </article>`;
              }).join('')}</div>`
            : `<div class="cmd-empty"><p class="cmd-empty-title">No minutes recorded yet</p><button type="button" class="cmd-empty-action" id="newMinutesEmpty">+ Create minutes</button></div>`}
        </section>
        <section class="surface home-card cmd-card ux-card">
          <div class="cmd-card-head"><div class="cmd-head-title"><h2>Standard order</h2></div></div>
          <ol class="ux-step-list">
            ${flow.map(([code, label]) => `<li><span class="ux-step-badge">${code}</span><span>${esc(label)}</span></li>`).join('')}
          </ol>
        </section>
      </div>
    </div>`;
  };

  guidePage = function () {
    const stages = Array.isArray(m1) ? m1 : [];
    const totalM1Mins = stages.reduce((sum, s) => sum + (Number(s.mins) || 0), 0);
    const tabs = [
      ['basics', 'Basics'],
      ['process', 'Process'],
      ['roles', 'Roles'],
      ['example', 'Worked example'],
    ];

    const history = [
      ['1960s', 'McMaster University (Canada) developed a more active, student-centred approach to medical education.'],
      ['1969', 'McMaster welcomed its first medical class built around problem-based learning.'],
      ['1970s', 'The approach expanded globally, including Maastricht University in the Netherlands.'],
      ['1980', 'Howard Barrows and Robyn Tamblyn published a foundational book on PBL in medicine.'],
    ];

    const whyMatters = [
      'Builds clinical reasoning and problem-solving.',
      'Connects basic sciences with clinical situations.',
      'Encourages independent learning and research.',
      'Strengthens communication and teamwork.',
      'Develops confidence explaining medical concepts.',
      'Promotes reflection and lifelong learning.',
    ];

    const cycle = [
      ['Before Meeting 1', 'Prepare'],
      ['Meeting 1', 'Understand the problem'],
      ['Meeting 2', 'Report & integrate'],
      ['Friday', 'Present & get feedback'],
    ];

    const mistakes = [
      'Arriving unprepared',
      'Staying silent',
      'Copying without understanding',
      'Treating a hypothesis as fact',
      'Relying on weak sources',
      'Researching only your assigned part',
      'Skipping science-to-case links',
      'Leaving slides to the last minute',
      'Not revising afterwards',
    ];

    const terms = [
      ['Anaemia', 'A reduction in the blood’s oxygen-carrying capacity, commonly reflected by a low haemoglobin concentration.'],
      ['Pallor', 'Unusual paleness of the skin or mucous membranes.'],
      ['Haemoglobin', 'The oxygen-carrying protein in red blood cells; iron is part of its structure.'],
      ['Iron deficiency', 'Insufficient available iron for the body’s needs, which can impair haemoglobin production.'],
    ];

    const findings = [
      ['Anaemia', 'Reduced haemoglobin or red-cell oxygen-carrying capacity. Symptoms depend on severity, speed of onset, and cause.'],
      ['Iron & haemoglobin', 'Iron is absorbed mainly in the duodenum and upper jejunum, transported by transferrin, and stored largely as ferritin.'],
      ['Iron-deficiency anaemia', 'Insufficient iron limits haemoglobin synthesis and commonly produces microcytic, hypochromic red cells as it progresses.'],
      ['Investigations', 'Full blood count and red-cell indices help classify anaemia; ferritin and iron studies must be interpreted in context.'],
      ['Causes', 'Inadequate intake, increased demand, impaired absorption, or chronic blood loss — heavy menstrual bleeding is one possibility.'],
    ];

    const goals = [
      'Define anaemia and classify its main types.',
      'Explain iron absorption, transport, storage, and use in haemoglobin synthesis.',
      'Describe the pathophysiology and clinical features of iron-deficiency anaemia.',
      'Explain investigations used to assess anaemia and iron status.',
      'Discuss common causes of iron deficiency, including menstrual blood loss.',
      'Outline general principles of management and prevention.',
    ];

    const outline = [
      'Introduce the case and define the problem.',
      'Explain anaemia and red-cell physiology.',
      'Describe iron metabolism and iron-deficiency mechanisms.',
      'Connect possible menstrual blood loss to the case.',
      'Discuss relevant history, examination, and investigations.',
      'Summarise key learning points and remaining uncertainties.',
    ];

    let body = '';
    if (guideTab === 'basics') {
      body = `<div class="pg-stack">
        <section class="surface home-card cmd-card ux-card">
          <div class="cmd-card-head"><div class="cmd-head-title"><h2>What is PBL?</h2></div></div>
          <p class="pg-lead">Problem-Based Learning (PBL) is a student-centred approach where learning starts with a real-style problem or case. You discuss what you know, identify gaps, research independently, and return to explain and integrate your findings.</p>
          <div class="pg-callout"><b>Keep in mind</b><span>PBL is not about knowing everything before the discussion. It is about recognising what you know, spotting what you do not know, and finding reliable ways to learn it.</span></div>
        </section>
        <section class="surface home-card cmd-card ux-card">
          <div class="cmd-card-head"><div class="cmd-head-title"><h2>The PBL cycle</h2></div></div>
          <div class="pg-cycle-grid">
            ${cycle.map(([stage, action], idx) => `<div class="pg-cycle-step">
              <span class="pg-cycle-num">${idx + 1}</span>
              <small>${esc(stage)}</small>
              <b>${esc(action)}</b>
            </div>`).join('')}
          </div>
        </section>
        <div class="cmd-grid pg-two-col">
          <section class="surface home-card cmd-card ux-card">
            <div class="cmd-card-head"><div class="cmd-head-title"><h2>Why it matters in Medicine</h2></div></div>
            <div class="pg-point-grid">
              ${whyMatters.map(text => `<div class="pg-point">${esc(text)}</div>`).join('')}
            </div>
          </section>
          <section class="surface home-card cmd-card ux-card">
            <div class="cmd-card-head"><div class="cmd-head-title"><h2>A brief history</h2></div></div>
            <ol class="pg-timeline">
              ${history.map(([year, desc]) => `<li><span class="pg-year">${esc(year)}</span><p>${esc(desc)}</p></li>`).join('')}
            </ol>
          </section>
        </div>
      </div>`;
    } else if (guideTab === 'process') {
      body = `<div class="pg-stack">
        <section class="surface home-card cmd-card ux-card">
          <div class="cmd-card-head"><div class="cmd-head-title"><h2>Before Meeting 1 · Preparation</h2></div></div>
          <p class="pg-lead">Read the case twice, highlight key clues, list unfamiliar terms, note what you already know, write questions, and bring initial ideas to the table.</p>
        </section>
        <section class="surface home-card cmd-card ux-card">
          <div class="cmd-card-head">
            <div class="cmd-head-title"><h2>Meeting 1 · Understand the problem</h2>${totalM1Mins ? `<span class="cmd-count-inline">${totalM1Mins} min</span>` : ''}</div>
          </div>
          <div class="pg-timing-list">
            ${stages.map((s, i) => `<div class="pg-timing-row">
              <span class="ux-step-badge">${i + 1}</span>
              <div class="pg-timing-copy"><b>${esc(s.name)}</b><small>${esc(s.prompt)}</small></div>
              <span class="pg-mins">${esc(String(s.mins))} min</span>
            </div>`).join('')}
          </div>
        </section>
        <div class="cmd-grid pg-two-col">
          <section class="surface home-card cmd-card ux-card">
            <div class="cmd-card-head"><div class="cmd-head-title"><h2>Between meetings · Research</h2></div></div>
            <p class="pg-lead">Break each learning goal into specific questions. Use recommended textbooks, lectures, and reliable academic sources. Write concise notes in your own words, draw diagrams, link findings back to the case, and keep references.</p>
          </section>
          <section class="surface home-card cmd-card ux-card">
            <div class="cmd-card-head"><div class="cmd-head-title"><h2>Meeting 2 · Report &amp; integrate</h2><span class="cmd-count-inline">100 min</span></div></div>
            <div class="pg-mini-split">
              <div><b>Opening review · 10 min</b><p>Review Meeting 1 minutes, then hear each member’s findings and sources.</p></div>
              <div><b>Report &amp; integrate · 90 min</b><p>Compare explanations, revisit the systematic inventory, connect pathways, note corrections, list remaining gaps, and evaluate.</p></div>
            </div>
          </section>
        </div>
        <div class="cmd-grid pg-two-col">
          <section class="surface home-card cmd-card ux-card">
            <div class="cmd-card-head"><div class="cmd-head-title"><h2>Before Friday · Prepare presentation</h2></div></div>
            <p class="pg-lead">Agree on the final case interpretation, check every learning goal, organise intro/main discussion/case links/conclusion, choose helpful diagrams, assign speaking sections, and rehearse.</p>
          </section>
          <section class="surface home-card cmd-card ux-card">
            <div class="cmd-card-head"><div class="cmd-head-title"><h2>Friday &amp; consolidation</h2></div></div>
            <p class="pg-lead">Present clearly, listen to other groups, note lecturer feedback and Q&amp;A, then summarise key mechanisms, map case links, and schedule revision to test recall without notes.</p>
          </section>
        </div>
      </div>`;
    } else if (guideTab === 'roles') {
      body = `<div class="pg-stack">
        <div class="ux-role-grid">
          ${PBL_ROLE_KEYS.map(r => `<article class="surface home-card ux-role-card">
            <span class="ux-tool-icon">${roleSvg(r)}</span>
            <h3>${esc(r)}</h3>
            <p>${esc(roleInfo[r]?.purpose || '')}</p>
            <button type="button" class="link-btn" data-role-info="${esc(r)}">Full responsibilities</button>
          </article>`).join('')}
        </div>
        <section class="surface home-card cmd-card ux-card">
          <div class="cmd-card-head"><div class="cmd-head-title"><h2>Common mistakes to avoid</h2></div></div>
          <div class="pg-chip-grid">
            ${mistakes.map(m => `<span class="pg-mistake-chip">${esc(m)}</span>`).join('')}
          </div>
          <div class="pg-callout"><b>A strong PBL student</b><span>Prepares before meetings, contributes respectfully, supports claims with evidence, integrates anatomy, physiology, biochemistry, and pathology, and stays open to correction.</span></div>
        </section>
      </div>`;
    } else {
      body = `<div class="pg-stack">
        <section class="surface home-card cmd-card ux-card">
          <div class="cmd-card-head"><div class="cmd-head-title"><h2>Fictional case · Anaemia</h2><span class="cmd-count-inline">Practice only</span></div></div>
          <div class="pg-callout"><b>Case scenario</b><span>A 19-year-old student reports several months of tiredness, reduced ability to exercise, and occasional dizziness. She appears pale and notes heavy menstrual periods. No laboratory results are provided at the first discussion.</span></div>
          <div class="pg-mini-split pg-mt">
            <div><b>What I already know</b><p>Fatigue and pallor can occur in anaemia. Blood loss may contribute to iron deficiency.</p></div>
            <div><b>Initial questions</b><p>What causes anaemia? How does iron support red blood cells? Which investigations help clarify it?</p></div>
          </div>
        </section>
        <section class="surface home-card cmd-card ux-card">
          <div class="cmd-card-head"><div class="cmd-head-title"><h2>Meeting 1 · Terms &amp; problem statement</h2></div></div>
          <div class="pg-point-grid pg-point-grid-2">
            ${terms.map(([t, d]) => `<div class="pg-point"><b>${esc(t)}</b><span>${esc(d)}</span></div>`).join('')}
          </div>
          <div class="pg-subblock">
            <h3>Example problem statement</h3>
            <p class="pg-lead">A 19-year-old student has persistent fatigue, reduced exercise tolerance, dizziness, and pallor with heavy menstrual periods. The group needs to explore possible causes, including whether blood loss and iron deficiency could be involved.</p>
          </div>
          <div class="pg-mini-split pg-mt">
            <div class="pg-inv-box"><b>What we know</b><p>Fatigue for months; reduced exercise tolerance; occasional dizziness; pallor; heavy menstrual periods reported.</p></div>
            <div class="pg-inv-box"><b>What we do not yet know</b><p>Haemoglobin and FBC results; iron status; amount/duration of blood loss; diet or other blood-loss sources; other possible causes.</p></div>
          </div>
        </section>
        <div class="cmd-grid pg-two-col">
          <section class="surface home-card cmd-card ux-card">
            <div class="cmd-card-head"><div class="cmd-head-title"><h2>Example learning goals</h2></div></div>
            <ol class="ux-step-list">
              ${goals.map((g, i) => `<li><span class="ux-step-badge">${i + 1}</span><span>${esc(g)}</span></li>`).join('')}
            </ol>
          </section>
          <section class="surface home-card cmd-card ux-card">
            <div class="cmd-card-head"><div class="cmd-head-title"><h2>Friday presentation outline</h2></div></div>
            <ol class="ux-step-list">
              ${outline.map((o, i) => `<li><span class="ux-step-badge">${i + 1}</span><span>${esc(o)}</span></li>`).join('')}
            </ol>
          </section>
        </div>
        <section class="surface home-card cmd-card ux-card">
          <div class="cmd-card-head"><div class="cmd-head-title"><h2>Meeting 2 · Research findings</h2></div></div>
          <div class="pg-point-grid pg-point-grid-2">
            ${findings.map(([t, d]) => `<div class="pg-point"><b>${esc(t)}</b><span>${esc(d)}</span></div>`).join('')}
          </div>
          <div class="pg-callout is-caution pg-mt"><b>Clinical reasoning caution</b><span>This scenario raises iron-deficiency anaemia as a possibility, not a confirmed diagnosis. No blood results are given — real assessment always investigates the cause and considers alternatives.</span></div>
        </section>
        <section class="surface home-card cmd-card ux-card">
          <div class="cmd-card-head"><div class="cmd-head-title"><h2>Personal consolidation · Connection map</h2></div></div>
          <div class="pg-chain" aria-label="Mechanism flow">
            <span>Heavy menstrual bleeding</span>
            <em aria-hidden="true">→</em>
            <span>Reduced iron stores</span>
            <em aria-hidden="true">→</em>
            <span>Lower haemoglobin synthesis</span>
            <em aria-hidden="true">→</em>
            <span>Possible anaemia</span>
            <em aria-hidden="true">→</em>
            <span>Fatigue, pallor &amp; dizziness</span>
          </div>
          <p class="pg-note"><b>Revision check:</b> Can you explain iron absorption, transport, storage, ferritin, and how to interpret a full blood count without notes?</p>
        </section>
      </div>`;
    }

    return `<div class="ux-page">
      <header class="ux-header">
        <div class="ux-header-copy">
          <h1>PBL field guide</h1>
          <p>Process, roles, and a worked example — always at hand</p>
        </div>
        <div class="ux-header-actions">
          <button type="button" class="button ux-btn-soft" data-page="cases">Case journals</button>
          <button type="button" class="button primary ux-btn" data-new="case">${plusSvg}<span>New case</span></button>
        </div>
      </header>
      <div class="ux-filter-row pg-tab-row" role="tablist" aria-label="Field guide sections">
        ${tabs.map(([val, label]) => `<button type="button" class="ux-filter-pill${guideTab === val ? ' is-active' : ''}" role="tab" aria-selected="${guideTab === val ? 'true' : 'false'}" data-guide-tab="${val}">${esc(label)}</button>`).join('')}
      </div>
      ${body}
    </div>`;
  };

  let tdFilter = 'all';
  let taskFilter = 'all';
  let asgnFilter = 'all';

  function dueBadgeInfo(dateIso, isDone) {
    if (isDone) return { label: 'Completed', cls: 'is-muted' };
    if (!dateIso) return { label: 'No date', cls: 'is-muted' };
    const t = new Date(isoToday() + 'T12:00:00');
    const d = new Date(dateIso + 'T12:00:00');
    if (Number.isNaN(d.getTime())) return { label: 'Scheduled', cls: 'is-muted' };
    const diff = Math.round((d - t) / 86400000);
    if (diff < 0) return { label: `${Math.abs(diff)}d overdue`, cls: 'is-overdue' };
    if (diff === 0) return { label: 'Due today', cls: 'is-accent' };
    if (diff === 1) return { label: 'Tomorrow', cls: 'is-accent' };
    if (diff <= 7) return { label: `In ${diff}d`, cls: '' };
    return { label: fmt(dateIso), cls: 'is-muted' };
  }

  function filterPillsHtml(attr, current, options) {
    return `<div class="ux-filter-row" role="tablist" aria-label="Filter items">${options.map(([value, label, count]) =>
      `<button type="button" class="ux-filter-pill${current === value ? ' is-active' : ''}" role="tab" aria-selected="${current === value ? 'true' : 'false'}" ${attr}="${value}"><span>${esc(label)}</span>${typeof count === 'number' ? `<small>${count}</small>` : ''}</button>`
    ).join('')}</div>`;
  }

  function checkRowHtml(kind, id, title, meta, done, rightHtml = '') {
    return `<article class="cmd-check-row ux-task-row${done ? ' is-done' : ''}">
      <button type="button" class="cmd-check-btn${done ? ' is-checked' : ''}" role="checkbox" aria-checked="${done ? 'true' : 'false'}" data-toggle-kind="${kind}" data-toggle-id="${esc(id)}" aria-label="${done ? 'Mark incomplete' : 'Mark complete'}: ${esc(title)}">
        <span class="cmd-check-box" aria-hidden="true">${checkSvg}</span>
      </button>
      <div class="study-item-copy">
        <b>${esc(title)}</b>
        ${meta ? `<small>${esc(meta)}</small>` : ''}
      </div>
      ${rightHtml ? `<div class="study-item-actions">${rightHtml}</div>` : ''}
    </article>`;
  }

  dayTodoPage = function () {
    const todayIso = isoToday();
    const allTodos = db.dayTodos || [];
    const todayTodos = allTodos.filter(t => t.date === todayIso);
    const otherTodos = allTodos.filter(t => t.date !== todayIso).sort((a, b) => String(a.date || '9999').localeCompare(String(b.date || '9999')));
    const openToday = todayTodos.filter(t => !t.done).length;
    const doneToday = todayTodos.length - openToday;
    const pct = todayTodos.length ? Math.round((doneToday / todayTodos.length) * 100) : 0;

    const upcomingTasks = (db.tasks || []).filter(t => !t.done).map(t => ({
      kind: 'task',
      id: t.id,
      title: t.title,
      date: t.due || '',
      meta: [t.category || 'Research', t.priority === 'High' ? 'High priority' : 'Task'].filter(Boolean).join(' · '),
    }));
    const upcomingAssignments = (db.assignmentItems || []).filter(a => a.status !== 'Completed').map(a => ({
      kind: 'assignment',
      id: a.id,
      title: a.title,
      date: a.due || '',
      meta: [a.type || 'Assignment', a.module || ''].filter(Boolean).join(' · '),
    }));
    const dueSoon = [...upcomingAssignments, ...upcomingTasks]
      .sort((a, b) => String(a.date || '9999-12-31').localeCompare(String(b.date || '9999-12-31')));

    const visibleToday = todayTodos
      .filter(t => tdFilter === 'open' ? !t.done : tdFilter === 'done' ? t.done : true)
      .sort((a, b) => Number(Boolean(a.done)) - Number(Boolean(b.done)));

    return `<div class="ux-page">
      <header class="ux-header">
        <div class="ux-header-copy">
          <h1>My day</h1>
          <p>${esc(dateLabel(todayIso))} · ${openToday === 0 && todayTodos.length ? 'All done for today' : `${openToday} open`}</p>
        </div>
        <div class="ux-header-actions">
          <button type="button" class="button primary ux-btn" data-new="daytodo">${plusSvg}<span>To-do</span></button>
          <button type="button" class="button ux-btn-soft" data-new="assignment">${plusSvg}<span>Deadline</span></button>
        </div>
      </header>
      <div class="ux-stat-strip" aria-label="My day summary">
        <div class="ux-stat${openToday ? ' is-accent' : ''}"><b>${openToday}</b><span>Open today</span></div>
        <div class="ux-stat"><b>${doneToday}</b><span>Completed</span></div>
        <div class="ux-stat"><b>${dueSoon.length}</b><span>Upcoming due</span></div>
      </div>
      <form id="uxQuickTodoForm" class="ux-quick-add" autocomplete="off">
        <input id="uxQuickTodoInput" name="title" placeholder="Add a quick to-do for today..." aria-label="Quick to-do title" required maxlength="160">
        <button type="submit" class="button primary ux-btn">Add</button>
      </form>
      <div class="study-studio-grid ux-td-grid">
        <section class="surface home-card cmd-card ux-card" aria-labelledby="tdTodayTitle">
          <div class="cmd-card-head">
            <div class="cmd-head-title">
              <h2 id="tdTodayTitle">Today's checklist</h2>
              ${todayTodos.length ? `<span class="cmd-count-inline">${doneToday}/${todayTodos.length}</span>` : ''}
            </div>
            ${todayTodos.length ? `<span class="cmd-progress-pct">${pct}%</span>` : ''}
          </div>
          ${todayTodos.length ? `<div class="cmd-progress-row" aria-label="${doneToday} of ${todayTodos.length} done"><div class="cmd-progress-track" aria-hidden="true"><span class="cmd-progress-fill" style="width:${pct}%"></span></div></div>` : ''}
          ${todayTodos.length ? filterPillsHtml('data-td-filter', tdFilter, [['all', 'All', todayTodos.length], ['open', 'Open', openToday], ['done', 'Done', doneToday]]) : ''}
          ${visibleToday.length
            ? `<div class="cmd-list">${visibleToday.map(t => checkRowHtml(
                'daytodo',
                t.id,
                t.title,
                [t.time || 'Any time', t.category || 'Personal'].filter(Boolean).join(' · '),
                Boolean(t.done),
                `<button type="button" class="sched-icon-action" data-todo-delete="${esc(t.id)}" aria-label="Delete ${esc(t.title)}">${trashSvg}</button>`
              )).join('')}</div>`
            : `<div class="cmd-empty"><p class="cmd-empty-title">${todayTodos.length ? 'Nothing in this filter' : 'Your day is clear'}</p>${todayTodos.length ? '' : '<button type="button" class="cmd-empty-action" data-new="daytodo">+ Add to-do</button>'}</div>`}
        </section>
        <section class="surface home-card cmd-card ux-card ux-side-panel" aria-labelledby="tdUpcomingTitle">
          <div class="cmd-card-head">
            <div class="cmd-head-title">
              <h2 id="tdUpcomingTitle">Due soon</h2>
              ${dueSoon.length ? `<span class="cmd-count-inline">${dueSoon.length}</span>` : ''}
            </div>
            <button type="button" class="link-btn" data-page="assignments">View all</button>
          </div>
          ${dueSoon.length
            ? `<div class="cmd-list">${dueSoon.slice(0, 6).map(item => {
                const badge = dueBadgeInfo(item.date, false);
                return checkRowHtml(
                  item.kind,
                  item.id,
                  item.title,
                  item.meta,
                  false,
                  `<span class="sched-tag ${badge.cls}">${esc(badge.label)}</span>`
                );
              }).join('')}</div>`
            : `<div class="cmd-empty"><p class="cmd-empty-title">No upcoming deadlines</p></div>`}
        </section>
      </div>
      ${otherTodos.length ? `<section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head">
          <div class="cmd-head-title"><h2>Other days</h2><span class="cmd-count-inline">${otherTodos.length}</span></div>
        </div>
        <div class="cmd-list">
          ${otherTodos.slice(0, 12).map(t => checkRowHtml(
            'daytodo',
            t.id,
            t.title,
            [t.date ? fmt(t.date) : 'No date', t.time || 'Any time', t.category || 'Personal'].filter(Boolean).join(' · '),
            Boolean(t.done),
            `<button type="button" class="sched-icon-action" data-todo-delete="${esc(t.id)}" aria-label="Delete ${esc(t.title)}">${trashSvg}</button>`
          )).join('')}
        </div>
      </section>` : ''}
    </div>`;
  };

  tasksPage = function () {
    const tasks = db.tasks || [];
    const openCount = tasks.filter(t => !t.done).length;
    const highCount = tasks.filter(t => !t.done && t.priority === 'High').length;
    const done = tasks.length - openCount;
    const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
    const visible = [...tasks]
      .filter(t => taskFilter === 'open' ? !t.done : taskFilter === 'high' ? (!t.done && t.priority === 'High') : taskFilter === 'done' ? t.done : true)
      .sort((a, b) => Number(Boolean(a.done)) - Number(Boolean(b.done)) || Number(b.priority === 'High') - Number(a.priority === 'High') || String(a.due || '9999').localeCompare(String(b.due || '9999')));

    return `<div class="ux-page">
      <header class="ux-header">
        <div class="ux-header-copy">
          <h1>Research tasks</h1>
          <p>${openCount} open · ${done} completed</p>
        </div>
        <div class="ux-header-actions">
          <button type="button" class="button primary ux-btn" data-new="task">${plusSvg}<span>Add task</span></button>
        </div>
      </header>
      <div class="ux-stat-strip" aria-label="Tasks summary">
        <div class="ux-stat${openCount ? ' is-accent' : ''}"><b>${openCount}</b><span>Open tasks</span></div>
        <div class="ux-stat"><b>${highCount}</b><span>High priority</span></div>
        <div class="ux-stat"><b>${done}</b><span>Completed</span></div>
      </div>
      <form id="uxQuickTaskForm" class="ux-quick-add" autocomplete="off">
        <input id="uxQuickTaskInput" name="title" placeholder="Add a research or study task..." aria-label="Quick task title" required maxlength="180">
        <select name="priority" class="ux-quick-select" aria-label="Priority">
          <option value="Normal">Normal</option>
          <option value="High">High</option>
        </select>
        <button type="submit" class="button primary ux-btn">Add</button>
      </form>
      <section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head">
          <div class="cmd-head-title"><h2>Action list</h2><span class="cmd-count-inline">${done}/${tasks.length}</span></div>
          ${tasks.length ? `<span class="cmd-progress-pct">${pct}%</span>` : ''}
        </div>
        ${tasks.length ? `<div class="cmd-progress-row" aria-label="${done} of ${tasks.length} done"><div class="cmd-progress-track" aria-hidden="true"><span class="cmd-progress-fill" style="width:${pct}%"></span></div></div>` : ''}
        ${tasks.length ? filterPillsHtml('data-task-filter', taskFilter, [['all', 'All', tasks.length], ['open', 'Open', openCount], ['high', 'High', highCount], ['done', 'Done', done]]) : ''}
        ${visible.length
          ? `<div class="cmd-list">${visible.map(t => {
              const badge = dueBadgeInfo(t.due, Boolean(t.done));
              return checkRowHtml(
                'task',
                t.id,
                t.title,
                [t.category || 'Research', t.due ? fmt(t.due) : 'No due date', t.source || ''].filter(Boolean).join(' · '),
                Boolean(t.done),
                `${!t.done && t.due ? `<span class="sched-tag ${badge.cls}">${esc(badge.label)}</span>` : ''}<span class="sched-tag${t.priority === 'High' && !t.done ? ' is-accent' : ' is-muted'}">${esc(t.priority || 'Normal')}</span><button type="button" class="sched-icon-action" data-delete="${esc(t.id)}" aria-label="Delete ${esc(t.title)}">${trashSvg}</button>`
              );
            }).join('')}</div>`
          : `<div class="cmd-empty"><p class="cmd-empty-title">${tasks.length ? 'Nothing in this filter' : 'No research tasks yet'}</p>${tasks.length ? '' : '<button type="button" class="cmd-empty-action" data-new="task">+ Add task</button>'}</div>`}
      </section>
    </div>`;
  };

  v6assignments = function () {
    const items = db.assignmentItems || [];
    const active = items.filter(a => a.status !== 'Completed');
    const completed = items.length - active.length;
    const exams = active.filter(a => String(a.type || '').toLowerCase() === 'exam').length;
    const pct = items.length ? Math.round((completed / items.length) * 100) : 0;
    const visible = [...items]
      .filter(a => {
        const isDone = a.status === 'Completed';
        if (asgnFilter === 'active') return !isDone;
        if (asgnFilter === 'exams') return String(a.type || '').toLowerCase() === 'exam';
        if (asgnFilter === 'done') return isDone;
        return true;
      })
      .sort((a, b) => Number(a.status === 'Completed') - Number(b.status === 'Completed') || String(a.due || '9999-12-31').localeCompare(String(b.due || '9999-12-31')));

    return `<div class="ux-page">
      <header class="ux-header">
        <div class="ux-header-copy">
          <h1>Assignments &amp; exams</h1>
          <p>${active.length} active · ${completed} completed</p>
        </div>
        <div class="ux-header-actions">
          <button type="button" class="button primary ux-btn" data-new="assignment">${plusSvg}<span>Add deadline</span></button>
        </div>
      </header>
      <div class="ux-stat-strip" aria-label="Deadlines summary">
        <div class="ux-stat${active.length ? ' is-accent' : ''}"><b>${active.length}</b><span>Active</span></div>
        <div class="ux-stat"><b>${exams}</b><span>Exams</span></div>
        <div class="ux-stat"><b>${completed}</b><span>Completed</span></div>
      </div>
      <section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head">
          <div class="cmd-head-title"><h2>Upcoming deadlines</h2><span class="cmd-count-inline">${completed}/${items.length}</span></div>
          ${items.length ? `<span class="cmd-progress-pct">${pct}%</span>` : ''}
        </div>
        ${items.length ? `<div class="cmd-progress-row" aria-label="${completed} of ${items.length} done"><div class="cmd-progress-track" aria-hidden="true"><span class="cmd-progress-fill" style="width:${pct}%"></span></div></div>` : ''}
        ${items.length ? filterPillsHtml('data-asgn-filter', asgnFilter, [['all', 'All', items.length], ['active', 'Active', active.length], ['exams', 'Exams', exams], ['done', 'Done', completed]]) : ''}
        ${visible.length
          ? `<div class="sched-list">${visible.map(a => {
              const isDone = a.status === 'Completed';
              const dt = a.due ? new Date(a.due + 'T12:00:00') : null;
              const badge = dueBadgeInfo(a.due, isDone);
              const meta = [a.type || 'Assignment', a.module || 'Module unset', a.scope || ''].filter(Boolean).join(' · ');
              return `<article class="study-item-row ux-deadline-row${isDone ? ' is-done' : badge.cls === 'is-overdue' ? ' is-overdue' : ''}">
                <div class="ux-date-tile">
                  <b>${dt && !Number.isNaN(dt.getTime()) ? dt.getDate() : '—'}</b>
                  <small>${dt && !Number.isNaN(dt.getTime()) ? dt.toLocaleDateString(undefined, { month: 'short' }).toUpperCase() : 'TBD'}</small>
                </div>
                <div class="study-item-copy">
                  <b>${esc(a.title)}</b>
                  <small>${esc(meta)}</small>
                </div>
                <div class="study-item-actions">
                  <span class="sched-tag ${badge.cls}">${esc(badge.label)}</span>
                  <button type="button" class="sched-mini-btn${isDone ? '' : ' is-accent'}" data-assignment-done="${esc(a.id)}">${isDone ? 'Reopen' : 'Complete'}</button>
                </div>
              </article>`;
            }).join('')}</div>`
          : `<div class="cmd-empty"><p class="cmd-empty-title">${items.length ? 'Nothing in this filter' : 'No assignments or exams yet'}</p>${items.length ? '' : '<button type="button" class="cmd-empty-action" data-new="assignment">+ Add assignment or exam</button>'}</div>`}
      </section>
    </div>`;
  };

  /* ── MY PROGRESS HUB: Overview, Exams, Attendance, Countdown, Weak Topics, Practicals, Performance ── */
  const chartIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v18h18"/><path d="M8 17v-5M13 17V8M18 17v-3"/></svg>';
  const awardIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="5"/><path d="M8.5 13 7 21l5-3 5 3-1.5-8"/></svg>';
  const targetIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>';
  const activityIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>';

  v6progress = function () {
    const sessions = (db.studySessions || []).slice().reverse();
    const complete = sessions.length;
    const planned = (db.studyPlans || []).length;
    const doneAssign = (db.assignmentItems || []).filter(x => x.status === 'Completed').length;
    const cases = (db.cases || []).length;
    const tools = [
      ['examtracker', awardIcon, 'Exam results', `${(db.examRecords || []).length} recorded`],
      ['attendance', uxIcons.checkSquare, 'Attendance', `${(db.attendanceRecords || []).length} logged`],
      ['countdown', uxIcons.clock, 'Revision countdown', `${(db.examSchedule || []).length} exams`],
      ['weaktopics', targetIcon, 'Topics to strengthen', `${(db.weakTopics || []).filter(t => t.status !== 'Mastered').length} open`],
      ['practicallog', activityIcon, 'Practical skills', `${(db.practicalSkills || []).length} logged`],
      ['performance', chartIcon, 'Semester performance', 'Course averages'],
    ];

    return `<div class="ux-page">
      <header class="ux-header">
        <div class="ux-header-copy">
          <h1>My progress</h1>
          <p>${complete} ${complete === 1 ? 'session' : 'sessions'} logged · ${doneAssign} assignments complete</p>
        </div>
        <div class="ux-header-actions">
          <button type="button" class="button primary ux-btn" data-page="performance">Semester overview</button>
          <button type="button" class="button ux-btn-soft" data-page="examtracker">Exam results</button>
        </div>
      </header>
      <div class="ux-stat-strip ux-stat-strip-4" aria-label="Progress summary">
        <div class="ux-stat"><b>${complete}</b><span>Sessions</span></div>
        <div class="ux-stat"><b>${planned}</b><span>Plans saved</span></div>
        <div class="ux-stat"><b>${doneAssign}</b><span>Assignments</span></div>
        <div class="ux-stat"><b>${cases}</b><span>PBL cases</span></div>
      </div>
      <div class="cmd-grid">
        <section class="surface home-card cmd-card ux-card">
          <div class="cmd-card-head"><div class="cmd-head-title"><h2>Study record</h2><span class="cmd-count-inline">${complete}</span></div></div>
          ${sessions.length
            ? `<div class="sched-list">${sessions.slice(0, 8).map(x => `<article class="study-item-row">
                <div class="ux-date-tile">
                  <b>${esc(x.duration || 0)}</b>
                  <small>MIN</small>
                </div>
                <div class="study-item-copy">
                  <b>${esc(x.topic || 'Study session')}</b>
                  <small>${esc([x.module || '', x.method || '', v6time(x.date)].filter(Boolean).join(' · '))}</small>
                </div>
              </article>`).join('')}</div>`
            : `<div class="cmd-empty"><p class="cmd-empty-title">Your study history will grow as you log sessions</p><button type="button" class="cmd-empty-action" data-page="learning">Open Study Studio</button></div>`}
        </section>
        <section class="surface home-card cmd-card ux-card">
          <div class="cmd-card-head"><div class="cmd-head-title"><h2>Weekly reflection</h2></div></div>
          <div class="study-form">
            <label class="study-field">
              <span>What can I now explain without notes?</span>
              <textarea id="v6Reflection1" rows="3" placeholder="Record your strongest learning...">${esc(db.settings.weekReflection1 || '')}</textarea>
            </label>
            <label class="study-field">
              <span>What needs another attempt?</span>
              <textarea id="v6Reflection2" rows="3" placeholder="Identify knowledge gaps...">${esc(db.settings.weekReflection2 || '')}</textarea>
            </label>
            <div class="ux-form-actions"><button type="button" class="button primary ux-btn" id="v6SaveReflection">Save reflection</button></div>
          </div>
        </section>
      </div>
      <div class="ux-section-group">
        <h2 class="ux-section-label">Tracking tools</h2>
        <div class="ux-tool-grid">
          ${tools.map(([slug, svg, title, meta]) => `<button type="button" class="ux-tool-tile" data-page="${slug}">
            <span class="ux-tool-icon">${svg}</span>
            <span class="ux-tool-copy"><b>${esc(title)}</b><small>${esc(meta)}</small></span>
            <span class="ux-tool-arrow" aria-hidden="true">${uxIcons.arrowRight}</span>
          </button>`).join('')}
        </div>
      </div>
    </div>`;
  };

  examTrackerPage = function () {
    const records = (db.examRecords || []).slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const hints = (db.examHints || []).slice().reverse();
    const pct = r => Number(r.max) > 0 ? Math.round((Number(r.score) / Number(r.max)) * 100) : 0;
    const passed = records.filter(r => r.status === 'Passed' || r.status === 'Resit completed').length;
    const failed = records.filter(r => r.status === 'Failed').length;
    const avg = records.length ? Math.round(records.reduce((s, r) => s + pct(r), 0) / records.length) : 0;
    const showForm = uxOpen.examForm || records.length === 0;

    return `<div class="ux-page">
      <header class="ux-header">
        <div class="ux-header-copy">
          <h1>Exam results</h1>
          <p>${records.length} recorded${records.length ? ` · ${avg}% average` : ''}</p>
        </div>
        <div class="ux-header-actions">
          <button type="button" class="button primary ux-btn" data-ux-toggle="examForm">${plusSvg}<span>Record result</span></button>
          <button type="button" class="button ux-btn-soft" data-ux-toggle="examHint">${plusSvg}<span>Exam hint</span></button>
        </div>
      </header>
      <div class="ux-stat-strip" aria-label="Exam results summary">
        <div class="ux-stat"><b>${records.length}</b><span>Recorded</span></div>
        <div class="ux-stat"><b>${passed}</b><span>Passed</span></div>
        <div class="ux-stat${failed ? ' is-accent' : ''}"><b>${failed}</b><span>Needs resit</span></div>
      </div>
      ${showForm ? `<section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head"><div class="cmd-head-title"><h2>Record an assessment or exam</h2></div></div>
        <form id="examRecordForm" class="ux-form-grid">
          <label class="study-field"><span>Course / module</span><input name="course" required placeholder="e.g. Human Anatomy"></label>
          <label class="study-field"><span>Assessment</span><input name="assessment" required placeholder="e.g. End-of-semester exam"></label>
          <label class="study-field"><span>Score</span><input name="score" type="number" min="0" step="0.5" required placeholder="e.g. 72"></label>
          <label class="study-field"><span>Total marks</span><input name="max" type="number" min="1" step="0.5" value="100" required></label>
          <label class="study-field"><span>Date</span><input name="date" type="date" value="${isoToday()}"></label>
          <label class="study-field"><span>Outcome</span><select name="status"><option value="Passed">Passed</option><option value="Failed">Failed</option><option value="Awaiting result">Awaiting result</option><option value="Resit scheduled">Resit scheduled</option><option value="Resit completed">Resit completed</option></select></label>
          <label class="study-field ux-span-2"><span>Notes (optional)</span><textarea name="notes" rows="2" placeholder="Feedback, strengths or areas to revisit..."></textarea></label>
          <div class="ux-span-2 ux-form-actions"><button type="submit" class="button primary ux-btn">Save result</button></div>
        </form>
      </section>` : ''}
      ${uxOpen.examHint ? `<section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head"><div class="cmd-head-title"><h2>Save an exam hint</h2></div></div>
        <form id="examHintForm" class="ux-form-grid">
          <label class="study-field ux-span-2"><span>Hint / high-yield point</span><input name="hint" required placeholder="e.g. Focus on brachial plexus root values"></label>
          <label class="study-field"><span>Course</span><input name="course" placeholder="e.g. Anatomy"></label>
          <label class="study-field"><span>Date</span><input name="date" type="date" value="${isoToday()}"></label>
          <div class="ux-span-2 ux-form-actions"><button type="submit" class="button primary ux-btn">Save hint</button></div>
        </form>
      </section>` : ''}
      <section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head"><div class="cmd-head-title"><h2>Exam history</h2><span class="cmd-count-inline">${records.length}</span></div></div>
        ${records.length
          ? `<div class="sched-list">${records.map(r => {
              const p = pct(r);
              const isFail = r.status === 'Failed';
              return `<article class="study-item-row ux-deadline-row${isFail ? ' is-overdue' : ''}">
                <div class="ux-date-tile">
                  <b>${p}%</b>
                  <small>${esc(r.score)}/${esc(r.max)}</small>
                </div>
                <div class="study-item-copy">
                  <b>${esc(r.course)} · ${esc(r.assessment)}</b>
                  <small>${esc([r.date ? fmt(r.date) : '', r.notes || ''].filter(Boolean).join(' · '))}</small>
                </div>
                <div class="study-item-actions">
                  <span class="sched-tag${isFail ? ' is-overdue' : r.status === 'Passed' || r.status === 'Resit completed' ? '' : ' is-muted'}">${esc(r.status)}</span>
                  ${isFail ? `<button type="button" class="sched-mini-btn is-accent" data-resit="${esc(r.id)}">Plan resit</button>` : ''}
                  <button type="button" class="sched-icon-action" data-exam-delete="${esc(r.id)}" aria-label="Delete ${esc(r.assessment)}">${trashSvg}</button>
                </div>
              </article>`;
            }).join('')}</div>`
          : `<div class="cmd-empty"><p class="cmd-empty-title">No exam results recorded yet</p></div>`}
      </section>
      ${hints.length ? `<section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head"><div class="cmd-head-title"><h2>Exam hints</h2><span class="cmd-count-inline">${hints.length}</span></div></div>
        <div class="sched-list">
          ${hints.map(h => `<article class="study-item-row">
            <span class="ux-icon-chip">${awardIcon}</span>
            <div class="study-item-copy">
              <b>${esc(h.hint)}</b>
              <small>${esc([h.course || 'General', h.date ? fmt(h.date) : ''].filter(Boolean).join(' · '))}</small>
            </div>
            <button type="button" class="sched-icon-action" data-hint-delete="${esc(h.id)}" aria-label="Delete hint">${trashSvg}</button>
          </article>`).join('')}
        </div>
      </section>` : ''}
    </div>`;
  };

  attendancePage = function () {
    const items = (db.attendanceRecords || []).slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const total = items.length;
    const attended = items.filter(x => x.status === 'Attended' || x.status === 'Late').length;
    const rate = total ? Math.round((attended / total) * 100) : 0;
    const grouped = {};
    items.forEach(x => { const k = x.course || 'General'; (grouped[k] ??= []).push(x); });
    const showForm = uxOpen.attForm || total === 0;

    return `<div class="ux-page">
      <header class="ux-header">
        <div class="ux-header-copy">
          <h1>Attendance</h1>
          <p>${total ? `${rate}% overall across ${total} sessions` : 'Log lectures, tutorials and practicals'}</p>
        </div>
        <div class="ux-header-actions">
          <button type="button" class="button primary ux-btn" data-ux-toggle="attForm">${plusSvg}<span>Log session</span></button>
        </div>
      </header>
      <div class="ux-stat-strip" aria-label="Attendance summary">
        <div class="ux-stat is-accent"><b>${rate}%</b><span>Rate</span></div>
        <div class="ux-stat"><b>${attended}</b><span>Attended / late</span></div>
        <div class="ux-stat"><b>${total - attended}</b><span>Missed / excused</span></div>
      </div>
      ${showForm ? `<section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head"><div class="cmd-head-title"><h2>Log a class or practical</h2></div></div>
        <form id="attendanceForm" class="ux-form-grid">
          <label class="study-field"><span>Course / module</span><input name="course" required placeholder="e.g. Physiology"></label>
          <label class="study-field"><span>Session type</span><select name="type"><option>Lecture</option><option>Practical</option><option>Tutorial</option><option>Seminar</option><option>Group study</option></select></label>
          <label class="study-field"><span>Date</span><input name="date" type="date" value="${isoToday()}" required></label>
          <label class="study-field"><span>Status</span><select name="status"><option>Attended</option><option>Late</option><option>Absent</option><option>Excused</option></select></label>
          <label class="study-field ux-span-2"><span>Notes (optional)</span><input name="notes" placeholder="Topic or reason..."></label>
          <div class="ux-span-2 ux-form-actions"><button type="submit" class="button primary ux-btn">Save attendance</button></div>
        </form>
      </section>` : ''}
      <section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head"><div class="cmd-head-title"><h2>Attendance log</h2><span class="cmd-count-inline">${total}</span></div></div>
        ${total
          ? Object.entries(grouped).map(([course, rows]) => {
              const cAtt = rows.filter(x => x.status === 'Attended' || x.status === 'Late').length;
              const cRate = Math.round((cAtt / rows.length) * 100);
              return `<div class="ux-group-block">
                <div class="prog-group-head">
                  <h3 class="ux-group-label">${esc(course)}</h3>
                  <span class="cmd-progress-pct">${cRate}%</span>
                </div>
                <div class="cmd-progress-row"><div class="cmd-progress-track" aria-hidden="true"><span class="cmd-progress-fill" style="width:${cRate}%"></span></div></div>
                <div class="sched-list">
                  ${rows.map(x => {
                    const dt = x.date ? new Date(x.date + 'T12:00:00') : null;
                    const bad = x.status === 'Absent';
                    return `<article class="study-item-row${bad ? ' is-overdue' : ''}">
                      <div class="ux-date-tile">
                        <b>${dt ? dt.getDate() : '—'}</b>
                        <small>${dt ? dt.toLocaleDateString(undefined, { month: 'short' }).toUpperCase() : 'TBD'}</small>
                      </div>
                      <div class="study-item-copy">
                        <b>${esc(x.type || 'Session')}</b>
                        <small>${esc([x.date ? fmt(x.date) : '', x.notes || ''].filter(Boolean).join(' · '))}</small>
                      </div>
                      <div class="study-item-actions">
                        <span class="sched-tag${bad ? ' is-overdue' : x.status === 'Attended' ? '' : ' is-muted'}">${esc(x.status)}</span>
                        <button type="button" class="sched-icon-action" data-attendance-delete="${esc(x.id)}" aria-label="Delete record">${trashSvg}</button>
                      </div>
                    </article>`;
                  }).join('')}
                </div>
              </div>`;
            }).join('')
          : `<div class="cmd-empty"><p class="cmd-empty-title">No attendance logged yet</p></div>`}
      </section>
    </div>`;
  };

  countdownPage = function () {
    const exams = (db.examSchedule || []).slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    const daysLeft = d => Math.ceil((new Date(d + 'T00:00:00') - new Date(isoToday() + 'T00:00:00')) / 86400000);
    const upcoming = exams.filter(e => e.date && daysLeft(e.date) >= 0).length;
    const showForm = uxOpen.cdForm || exams.length === 0;

    return `<div class="ux-page">
      <header class="ux-header">
        <div class="ux-header-copy">
          <h1>Revision countdown</h1>
          <p>${upcoming} upcoming ${upcoming === 1 ? 'exam' : 'exams'}</p>
        </div>
        <div class="ux-header-actions">
          <button type="button" class="button primary ux-btn" data-ux-toggle="cdForm">${plusSvg}<span>Add exam</span></button>
          <button type="button" class="button ux-btn-soft" data-page="examtracker">Exam results</button>
        </div>
      </header>
      ${showForm ? `<section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head"><div class="cmd-head-title"><h2>Add an examination</h2></div></div>
        <form id="countdownForm" class="ux-form-grid">
          <label class="study-field"><span>Course / module</span><input name="course" required placeholder="e.g. Physiology"></label>
          <label class="study-field"><span>Exam type</span><select name="type"><option>End-of-semester exam</option><option>Continuous assessment</option><option>Practical exam</option><option>Resit examination</option></select></label>
          <label class="study-field"><span>Exam date</span><input name="date" type="date" required></label>
          <label class="study-field"><span>Venue (optional)</span><input name="venue" placeholder="e.g. Lecture theatre A"></label>
          <div class="ux-span-2 ux-form-actions"><button type="submit" class="button primary ux-btn">Save exam date</button></div>
        </form>
      </section>` : ''}
      ${exams.length
        ? `<div class="prog-cd-grid">
            ${exams.map(e => {
              const d = e.date ? daysLeft(e.date) : null;
              const isPast = d !== null && d < 0;
              const isSoon = d !== null && d >= 0 && d <= 7;
              return `<article class="surface home-card cmd-card ux-card prog-cd-card${isSoon ? ' is-soon' : isPast ? ' is-past' : ''}">
                <div class="prog-cd-top">
                  <span class="sched-tag${isSoon ? ' is-accent' : ' is-muted'}">${esc(e.type || 'Exam')}</span>
                  <button type="button" class="sched-icon-action" data-countdown-delete="${esc(e.id)}" aria-label="Delete ${esc(e.course)}">${trashSvg}</button>
                </div>
                <div class="prog-cd-num">
                  <b>${d === null ? '—' : Math.abs(d)}</b>
                  <span>${d === null ? 'TBD' : d === 0 ? 'TODAY' : d > 0 ? (d === 1 ? 'DAY LEFT' : 'DAYS LEFT') : (Math.abs(d) === 1 ? 'DAY AGO' : 'DAYS AGO')}</span>
                </div>
                <h3>${esc(e.course)}</h3>
                <p>${esc([e.date ? fmt(e.date) : 'Date unset', e.venue || ''].filter(Boolean).join(' · '))}</p>
              </article>`;
            }).join('')}
          </div>`
        : `<section class="surface home-card cmd-card ux-card cmd-empty"><p class="cmd-empty-title">No exams added to the countdown yet</p></section>`}
    </div>`;
  };

  weakTopicsPage = function () {
    const topics = (db.weakTopics || []).slice().sort((a, b) => Number(a.status === 'Mastered') - Number(b.status === 'Mastered'));
    const open = topics.filter(t => t.status !== 'Mastered').length;
    const mastered = topics.length - open;
    const pct = topics.length ? Math.round((mastered / topics.length) * 100) : 0;
    const showForm = uxOpen.wtForm || topics.length === 0;

    return `<div class="ux-page">
      <header class="ux-header">
        <div class="ux-header-copy">
          <h1>Topics to strengthen</h1>
          <p>${open} to revisit · ${mastered} mastered</p>
        </div>
        <div class="ux-header-actions">
          <button type="button" class="button primary ux-btn" data-ux-toggle="wtForm">${plusSvg}<span>Add topic</span></button>
        </div>
      </header>
      ${showForm ? `<section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head"><div class="cmd-head-title"><h2>Add a difficult concept</h2></div></div>
        <form id="weakTopicForm" class="ux-form-grid">
          <label class="study-field"><span>Course</span><input name="course" required placeholder="e.g. Neuroanatomy"></label>
          <label class="study-field"><span>Topic</span><input name="topic" required placeholder="e.g. Circle of Willis"></label>
          <label class="study-field"><span>Confidence</span><select name="confidence"><option>Need help</option><option>Developing</option><option>Almost there</option></select></label>
          <label class="study-field"><span>Review date</span><input name="date" type="date"></label>
          <label class="study-field ux-span-2"><span>What is confusing?</span><textarea name="notes" rows="2" placeholder="Note the exact gap so you know what to revise..."></textarea></label>
          <div class="ux-span-2 ux-form-actions"><button type="submit" class="button primary ux-btn">Save topic</button></div>
        </form>
      </section>` : ''}
      <section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head">
          <div class="cmd-head-title"><h2>Revision focus</h2><span class="cmd-count-inline">${mastered}/${topics.length} mastered</span></div>
          ${topics.length ? `<span class="cmd-progress-pct">${pct}%</span>` : ''}
        </div>
        ${topics.length ? `<div class="cmd-progress-row"><div class="cmd-progress-track" aria-hidden="true"><span class="cmd-progress-fill" style="width:${pct}%"></span></div></div>` : ''}
        ${topics.length
          ? `<div class="sched-list">${topics.map(t => {
              const isMastered = t.status === 'Mastered';
              return `<article class="study-item-row ux-deadline-row${isMastered ? ' is-done' : ''}">
                <span class="study-row-dot${isMastered ? '' : ' is-due'}" aria-hidden="true"></span>
                <div class="study-item-copy">
                  <b>${esc(t.topic)}</b>
                  <small>${esc([t.course, t.date ? `Review ${fmt(t.date)}` : '', t.notes || ''].filter(Boolean).join(' · '))}</small>
                </div>
                <div class="study-item-actions">
                  <span class="sched-tag${isMastered ? ' is-muted' : t.confidence === 'Need help' ? ' is-overdue' : ''}">${esc(isMastered ? 'Mastered' : t.confidence)}</span>
                  <button type="button" class="sched-mini-btn${isMastered ? '' : ' is-accent'}" data-topic-toggle="${esc(t.id)}">${isMastered ? 'Reopen' : 'Mastered'}</button>
                  <button type="button" class="sched-icon-action" data-topic-delete="${esc(t.id)}" aria-label="Delete ${esc(t.topic)}">${trashSvg}</button>
                </div>
              </article>`;
            }).join('')}</div>`
          : `<div class="cmd-empty"><p class="cmd-empty-title">No topics flagged yet</p></div>`}
      </section>
    </div>`;
  };

  practicalLogPage = function () {
    const logs = (db.practicalSkills || []).slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const indep = logs.filter(l => l.status === 'Performed independently').length;
    const showForm = uxOpen.pracForm || logs.length === 0;

    return `<div class="ux-page">
      <header class="ux-header">
        <div class="ux-header-copy">
          <h1>Practical skills</h1>
          <p>${logs.length} ${logs.length === 1 ? 'skill' : 'skills'} logged · ${indep} independent</p>
        </div>
        <div class="ux-header-actions">
          <button type="button" class="button primary ux-btn" data-ux-toggle="pracForm">${plusSvg}<span>Log skill</span></button>
        </div>
      </header>
      <div class="ux-stat-strip" aria-label="Practical skills summary">
        <div class="ux-stat"><b>${logs.length}</b><span>Total logged</span></div>
        <div class="ux-stat is-accent"><b>${indep}</b><span>Independent</span></div>
        <div class="ux-stat"><b>${logs.length - indep}</b><span>In progress</span></div>
      </div>
      ${showForm ? `<section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head"><div class="cmd-head-title"><h2>Record a practical skill</h2></div></div>
        <form id="practicalForm" class="ux-form-grid">
          <label class="study-field"><span>Course / department</span><input name="course" required placeholder="e.g. Histology"></label>
          <label class="study-field"><span>Skill / procedure</span><input name="skill" required placeholder="e.g. Tissue sectioning"></label>
          <label class="study-field"><span>Date practised</span><input name="date" type="date" value="${isoToday()}" required></label>
          <label class="study-field"><span>Progress</span><select name="status"><option>Observed</option><option>Practised with guidance</option><option>Performed independently</option><option>Needs more practice</option></select></label>
          <label class="study-field ux-span-2"><span>Notes (optional)</span><textarea name="notes" rows="2" placeholder="Observations, supervisor feedback or next steps..."></textarea></label>
          <div class="ux-span-2 ux-form-actions"><button type="submit" class="button primary ux-btn">Save skill log</button></div>
        </form>
      </section>` : ''}
      <section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head"><div class="cmd-head-title"><h2>Skills logbook</h2><span class="cmd-count-inline">${logs.length}</span></div></div>
        ${logs.length
          ? `<div class="sched-list">${logs.map(l => {
              const dt = l.date ? new Date(l.date + 'T12:00:00') : null;
              return `<article class="study-item-row ux-deadline-row">
                <div class="ux-date-tile">
                  <b>${dt ? dt.getDate() : '—'}</b>
                  <small>${dt ? dt.toLocaleDateString(undefined, { month: 'short' }).toUpperCase() : 'TBD'}</small>
                </div>
                <div class="study-item-copy">
                  <b>${esc(l.skill)}</b>
                  <small>${esc([l.course, l.date ? fmt(l.date) : '', l.notes || ''].filter(Boolean).join(' · '))}</small>
                </div>
                <div class="study-item-actions">
                  <span class="sched-tag${l.status === 'Performed independently' ? ' is-accent' : l.status === 'Needs more practice' ? ' is-overdue' : ' is-muted'}">${esc(l.status)}</span>
                  <button type="button" class="sched-icon-action" data-practical-delete="${esc(l.id)}" aria-label="Delete ${esc(l.skill)}">${trashSvg}</button>
                </div>
              </article>`;
            }).join('')}</div>`
          : `<div class="cmd-empty"><p class="cmd-empty-title">No practical skills logged yet</p></div>`}
      </section>
    </div>`;
  };

  performancePage = function () {
    const rec = db.examRecords || [];
    const byCourse = {};
    rec.forEach(r => { const k = r.course || 'Unspecified'; (byCourse[k] ??= []).push(r); });
    const avg = arr => arr.length ? Math.round(arr.reduce((s, r) => s + (Number(r.max) > 0 ? (Number(r.score) / Number(r.max)) * 100 : 0), 0) / arr.length) : 0;
    const passed = rec.filter(r => r.status === 'Passed' || r.status === 'Resit completed').length;
    const failed = rec.filter(r => r.status === 'Failed').length;
    const overall = avg(rec);
    const entries = Object.entries(byCourse).sort((a, b) => avg(b[1]) - avg(a[1]));

    return `<div class="ux-page">
      <header class="ux-header">
        <div class="ux-header-copy">
          <h1>Semester performance</h1>
          <p>Personal view from your recorded assessments</p>
        </div>
        <div class="ux-header-actions">
          <button type="button" class="button primary ux-btn" data-page="examtracker">Open exam results</button>
        </div>
      </header>
      <div class="ux-stat-strip ux-stat-strip-4" aria-label="Performance summary">
        <div class="ux-stat"><b>${rec.length}</b><span>Assessments</span></div>
        <div class="ux-stat"><b>${passed}</b><span>Passed</span></div>
        <div class="ux-stat${failed ? ' is-accent' : ''}"><b>${failed}</b><span>Failed</span></div>
        <div class="ux-stat is-accent"><b>${overall}%</b><span>Average</span></div>
      </div>
      <section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head"><div class="cmd-head-title"><h2>Course breakdown</h2><span class="cmd-count-inline">${entries.length} ${entries.length === 1 ? 'course' : 'courses'}</span></div></div>
        ${entries.length
          ? `<div class="sched-list">${entries.map(([course, rows]) => {
              const score = avg(rows);
              const cPass = rows.filter(r => r.status === 'Passed' || r.status === 'Resit completed').length;
              return `<article class="prog-course-row">
                <div class="prog-group-head">
                  <b>${esc(course)}</b>
                  <span class="cmd-progress-pct">${score}%</span>
                </div>
                <div class="cmd-progress-row"><div class="cmd-progress-track" aria-hidden="true"><span class="cmd-progress-fill" style="width:${score}%"></span></div></div>
                <small>${rows.length} ${rows.length === 1 ? 'assessment' : 'assessments'} · ${cPass} passed</small>
              </article>`;
            }).join('')}</div>`
          : `<div class="cmd-empty"><p class="cmd-empty-title">No assessment results yet</p><button type="button" class="cmd-empty-action" data-page="examtracker">Record your first result</button></div>`}
        <p class="ux-foot-note">Reflects only the scores you entered in Exam Results. Not an official GPA or university classification.</p>
      </section>
    </div>`;
  };

  /* ── PERSONAL PLANNING: Goals, Weekend Review, Finance, All Tools ── */
  const walletIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M16 12h2"/><path d="M2 10h20"/></svg>';
  const sunIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>';
  const lockIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
  const cameraIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>';
  const settingsIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>';
  const downloadIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';
  const shareIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98"/></svg>';
  const bookOpenIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>';

  academicGoalsPage = function () {
    const goals = Array.isArray(db.academicGoals) ? db.academicGoals : [];
    const active = goals.filter(g => !g.done);
    const done = goals.filter(g => g.done);
    const pct = goals.length ? Math.round((done.length / goals.length) * 100) : 0;
    const formOpen = uxOpen.goalForm || !goals.length;

    const goalCard = g => {
      const meta = [g.type || 'Academic goal', g.module || '', g.due ? `Target ${fmt(g.due)}` : ''].filter(Boolean).join(' · ');
      return `<article class="pp-goal-card${g.done ? ' is-done' : ''}">
        ${g.proof ? `<div class="pp-goal-media"><img src="${esc(g.proof)}" alt="Proof for ${esc(g.title)}" referrerpolicy="no-referrer"></div>` : ''}
        <div class="pp-goal-body">
          <div class="pp-goal-head">
            <div>
              <h3>${esc(g.title)}</h3>
              <p>${esc(meta)}</p>
            </div>
            <span class="pp-state-text${g.done ? ' is-complete' : ''}">${g.done ? 'Completed' : 'Active'}</span>
          </div>
          <div class="pp-goal-actions">
            <button type="button" class="button ${g.done ? 'ghost' : 'primary'} ux-btn" data-acad-goal-done="${esc(g.id)}">${g.done ? 'Reopen' : 'Mark complete'}</button>
            <label class="button ghost ux-btn pp-upload-btn">${cameraIcon}<span>${g.proof ? 'Change photo' : 'Add photo'}</span><input type="file" accept="image/*" data-goal-proof="${esc(g.id)}" hidden></label>
            ${g.done ? `<button type="button" class="button ghost ux-btn" data-goal-share="${esc(g.id)}">${shareIcon}<span>Share</span></button><button type="button" class="button ghost ux-btn" data-goal-private="${esc(g.id)}">${lockIcon}<span>${g.private === false ? 'Shareable' : 'Private'}</span></button>` : ''}
            <button type="button" class="pp-remove-btn" data-acad-goal-delete="${esc(g.id)}">Remove</button>
          </div>
        </div>
      </article>`;
    };

    return `<div class="ux-page">
      <header class="ux-header">
        <div class="ux-header-copy">
          <h1>Academic goals</h1>
          <p>${active.length} active · ${done.length} completed${goals.length ? ` · ${pct}% progress` : ''}</p>
        </div>
        <div class="ux-header-actions">
          <button type="button" class="button ${formOpen ? 'ghost' : 'primary'} ux-btn" data-ux-toggle="goalForm">${plusSvg}<span>${formOpen ? 'Hide form' : 'New goal'}</span></button>
        </div>
      </header>
      <div class="ux-stat-strip" aria-label="Goals summary">
        <div class="ux-stat${active.length ? ' is-accent' : ''}"><b>${active.length}</b><span>Active</span></div>
        <div class="ux-stat"><b>${pct}%</b><span>Completed</span></div>
        <div class="ux-stat"><b>${done.length}</b><span>Achieved</span></div>
      </div>
      ${formOpen ? `<section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head"><div class="cmd-head-title"><h2>Set a new goal</h2></div></div>
        <form id="academicGoalForm" class="ux-form-stack">
          <div class="ux-form-grid">
            <label class="study-field"><span>What do you want to achieve?</span><input name="title" required placeholder="e.g. Master the anatomy of the cranial nerves"></label>
            <label class="study-field"><span>Course / module (optional)</span><input name="module" placeholder="e.g. Human Anatomy"></label>
          </div>
          <div class="ux-form-grid cols-3">
            <label class="study-field"><span>Goal type</span><select name="type"><option>Module goal</option><option>Monthly goal</option><option>Semester goal</option><option>Yearly goal</option></select></label>
            <label class="study-field"><span>Target date</span><input type="date" name="due"></label>
            <label class="study-field"><span>Reference photo (optional)</span><input type="file" name="proof" accept="image/*"></label>
          </div>
          <div class="ux-form-actions"><button type="submit" class="button primary ux-btn">Save goal</button></div>
        </form>
      </section>` : ''}
      <section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head">
          <div class="cmd-head-title"><h2>Active goals</h2><span class="cmd-count-inline">${active.length}</span></div>
          ${goals.length ? `<span class="cmd-progress-pct">${pct}%</span>` : ''}
        </div>
        ${goals.length ? `<div class="cmd-progress-row" aria-label="${done.length} of ${goals.length} completed"><div class="cmd-progress-track" aria-hidden="true"><span class="cmd-progress-fill" style="width:${pct}%"></span></div></div>` : ''}
        ${active.length
          ? `<div class="pp-goal-grid">${active.map(goalCard).join('')}</div>`
          : `<div class="cmd-empty"><p class="cmd-empty-title">${goals.length ? 'All current goals completed' : 'No academic goals yet'}</p></div>`}
      </section>
      <section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head"><div class="cmd-head-title"><h2>Completed achievements</h2><span class="cmd-count-inline">${done.length}</span></div></div>
        ${done.length
          ? `<div class="pp-goal-grid">${done.map(goalCard).join('')}</div>`
          : `<div class="cmd-empty"><p class="cmd-empty-title">Completed goals will appear here</p></div>`}
      </section>
    </div>`;
  };

  weekendReviewPage = function () {
    const key = weekendDateKey();
    const review = (db.weekendReviews || []).find(x => x.week === key) || { week: key, checks: {} };
    const start = new Date(key + 'T12:00:00');
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    const endKey = end.toISOString().slice(0, 10);
    const dateRange = start.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + ' – ' + end.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
    const weekItems = v6allActivities().filter(x => (x.date || x.due) >= key && (x.date || x.due) <= endKey);
    const weekClasses = weekItems.filter(x => /class|lecture|practical|tutorial/i.test((x.type || '') + ' ' + (x.title || '')));
    const nextStart = new Date(end);
    nextStart.setDate(nextStart.getDate() + 1);
    const nextEnd = new Date(nextStart);
    nextEnd.setDate(nextEnd.getDate() + 6);
    const nextKey = nextStart.toISOString().slice(0, 10);
    const nextEndKey = nextEnd.toISOString().slice(0, 10);
    const nextItems = v6allActivities().filter(x => (x.date || x.due) >= nextKey && (x.date || x.due) <= nextEndKey);
    const openPbl = (db.tasks || []).filter(x => !x.done);
    const upcomingDue = (db.assignmentItems || []).filter(x => x.status !== 'Completed' && x.due && x.due >= key).sort((a, b) => a.due.localeCompare(b.due));
    const topicOptions = [...new Set([...(db.subjects || []), ...(db.modules || []).map(x => x.name), ...(db.weekendPrefs?.topics || [])])];
    const creators = db.savedYouTubers || [];
    const videos = db.weekendVideos || [];
    const pick = videos.find(v => v.week === key) || null;
    const weekExpenses = (db.academicExpenses || []).filter(x => x.date >= key && x.date <= endKey);
    const spent = weekExpenses.reduce((a, x) => a + Number(x.amount || 0), 0);
    const money = n => new Intl.NumberFormat(undefined, { style: 'currency', currency: db.settings.currency || 'GHS', maximumFractionDigits: 2 }).format(Number(n || 0));
    const checked = Object.values(review.checks || {}).filter(Boolean).length;
    const pct = Math.round((checked / 7) * 100);

    const stepCard = (n, title, desc, body, checkKey) => {
      const done = Boolean((review.checks || {})[checkKey]);
      return `<section class="surface home-card cmd-card ux-card pp-review-card${done ? ' is-checked' : ''}">
        <div class="pp-review-head">
          <div class="pp-review-title">
            <span class="ss-step-num">0${n}</span>
            <div>
              <h2>${title}</h2>
              <p>${desc}</p>
            </div>
          </div>
          <label class="pp-check-label">
            <input type="checkbox" data-week-check="${checkKey}" ${done ? 'checked' : ''}>
            <span>${done ? 'Reviewed' : 'Mark reviewed'}</span>
          </label>
        </div>
        <div class="pp-review-body">${body}</div>
      </section>`;
    };

    const pickBody = pick
      ? `<div class="pp-pick-box">
          <div class="pp-pick-copy">
            <p class="pp-meta-line">${esc([pick.subject || 'Personal learning', pick.topic].filter(Boolean).join(' · '))}</p>
            <h3>${esc(pick.title || pick.topic)}</h3>
            <p class="pp-meta-line">${esc(pick.creatorName || 'Saved learning creator')}</p>
          </div>
          <div class="pp-goal-actions">
            ${pick.url
              ? `<a class="button primary ux-btn" href="${esc(pick.url)}" target="_blank" rel="noopener">Watch video</a>`
              : `<a class="button primary ux-btn" href="https://www.youtube.com/results?search_query=${encodeURIComponent(pick.topic + ' ' + (pick.subject || 'medical education'))}" target="_blank" rel="noopener">Search YouTube</a>`}
            <button type="button" class="button ghost ux-btn" data-video-watched="${esc(pick.id)}">${pick.watched ? 'Watched' : 'Mark watched'}</button>
          </div>
        </div>`
      : '<p class="pp-inline-empty">No weekend video pick yet. Add one below.</p>';

    return `<div class="ux-page">
      <header class="ux-header">
        <div class="ux-header-copy">
          <h1>Weekend review</h1>
          <p>${esc(dateRange)} · ${checked} of 7 reviewed</p>
        </div>
        <div class="ux-header-actions">
          <button type="button" class="button primary ux-btn" id="weekFinish">Finish review</button>
        </div>
      </header>
      <div class="ux-stat-strip" aria-label="Weekend review summary">
        <div class="ux-stat is-accent"><b>${checked}/7</b><span>Reviewed</span></div>
        <div class="ux-stat"><b>${openPbl.length}</b><span>Open PBL tasks</span></div>
        <div class="ux-stat"><b>${esc(money(spent))}</b><span>This week spend</span></div>
        <div class="ux-stat"><b>${upcomingDue.length}</b><span>Upcoming deadlines</span></div>
      </div>
      <section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head">
          <div class="cmd-head-title"><h2>Weekly reset progress</h2></div>
          <span class="cmd-progress-pct">${pct}%</span>
        </div>
        <div class="cmd-progress-row" aria-label="${checked} of 7 sections reviewed"><div class="cmd-progress-track" aria-hidden="true"><span class="cmd-progress-fill" style="width:${pct}%"></span></div></div>
      </section>
      ${stepCard(1, 'This week’s classes', 'Review the lectures, tutorials and practicals recorded this week.', `${weekClasses.length ? `<div class="sched-list">${weekClasses.map(x => `<div class="pp-row"><div class="pp-row-main"><b>${esc(x.title)}</b><small>${esc([x.date || x.due, x.time || 'Time unset', x.type || x.source || 'Class', x.module || ''].filter(Boolean).join(' · '))}</small></div></div>`).join('')}</div>` : '<p class="pp-inline-empty">No class activities recorded this week yet.</p>'}<div class="pp-row-footer"><button type="button" class="button ghost ux-btn" data-page="classes">Open timetable</button></div>`, 'classes')}
      ${stepCard(2, 'PBL responsibilities', 'Check off finished research tasks and case action items.', `${openPbl.length ? `<div class="sched-list">${openPbl.slice(0, 8).map(t => `<label class="pp-task-row"><input type="checkbox" data-week-task="${esc(t.id)}"><span><b>${esc(t.title)}</b><small>${esc([t.due ? `Due ${fmt(t.due)}` : 'No due date', 'PBL task'].join(' · '))}</small></span></label>`).join('')}</div>` : '<p class="pp-inline-empty">All PBL tasks are cleared.</p>'}<div class="pp-row-footer"><button type="button" class="button ghost ux-btn" data-page="pbl">Open PBL Centre</button></div>`, 'pbl')}
      ${stepCard(3, 'Academic goals', 'Update active targets and add a goal for the week ahead.', `<form id="weekGoalForm" class="pp-inline-form"><input name="title" required placeholder="Add a goal (e.g. Finish cardiovascular notes)"><select name="type" aria-label="Goal type"><option>Module goal</option><option>Monthly goal</option><option>Yearly goal</option></select><input name="due" type="date" aria-label="Target date"><button type="submit" class="button primary ux-btn">Add</button></form>${(db.academicGoals || []).length ? `<div class="sched-list">${db.academicGoals.map(g => `<div class="pp-row"><label class="pp-task-row is-flush"><input type="checkbox" data-goal-done="${esc(g.id)}" ${g.done ? 'checked' : ''}><span><b${g.done ? ' class="is-strike"' : ''}>${esc(g.title)}</b><small>${esc([g.type, g.due ? `Due ${fmt(g.due)}` : ''].filter(Boolean).join(' · '))}</small></span></label><button type="button" class="sched-icon-action" data-goal-delete="${esc(g.id)}" aria-label="Delete ${esc(g.title)}">${trashSvg}</button></div>`).join('')}</div>` : '<p class="pp-inline-empty">No goals saved yet.</p>'}`, 'goals')}
      ${stepCard(4, 'Weekend learning pick', 'Choose a focused video topic and keep your trusted channels close.', `${pickBody}<details class="ux-disclosure"><summary><span>Change video pick &amp; trusted creators</span><small>${creators.length} saved</small></summary><div class="pp-disclosure-body"><form id="weekVideoForm" class="ux-form-stack"><div class="ux-form-grid"><label class="study-field"><span>Course / subject</span><input name="subject" list="weekTopicOptions" placeholder="e.g. Physiology" required></label><label class="study-field"><span>Topic</span><input name="topic" placeholder="e.g. Cardiac cycle" required></label></div><datalist id="weekTopicOptions">${topicOptions.map(x => `<option value="${esc(x)}">`).join('')}</datalist><div class="ux-form-grid"><label class="study-field"><span>Suggested creator</span><select name="creator"><option value="">Choose a saved creator</option>${creators.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></label><label class="study-field"><span>Video title (optional)</span><input name="title" placeholder="Video title"></label></div><label class="study-field"><span>Video link (optional)</span><input name="url" type="url" placeholder="https://youtube.com/..."></label><div class="ux-form-grid cols-3"><label class="study-field"><span>Frequency</span><select name="cadence"><option>Every weekend</option><option>Fortnightly</option><option>Monthly</option><option>One-time reminder</option></select></label><label class="study-field"><span>Day</span><select name="day"><option>Saturday</option><option>Sunday</option></select></label><label class="study-field"><span>Time</span><input name="time" type="time" value="10:00"></label></div><div class="ux-form-actions"><button type="submit" class="button primary ux-btn">Save pick</button></div></form><div class="pp-divider"></div><h3 class="pp-subhead">Trusted creators</h3><form id="weekCreatorForm" class="pp-inline-form"><input name="name" required placeholder="Channel name"><input name="url" type="url" required placeholder="Channel URL"><input name="interests" placeholder="Topics"><button type="submit" class="button ghost ux-btn">Save</button></form>${creators.length ? `<div class="pp-creator-list">${creators.map(c => `<span class="pp-creator-item"><a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.name)}</a><button type="button" data-creator-delete="${esc(c.id)}" aria-label="Remove ${esc(c.name)}">×</button></span>`).join('')}</div>` : ''}<div class="pp-divider"></div><div class="pp-pref-row"><label class="pp-check-label"><input id="weekVideoEnabled" type="checkbox" ${db.weekendPrefs?.enabled ? 'checked' : ''}><span>Enable video reminders</span></label><select id="weekPrefCadence" aria-label="Reminder frequency"><option ${db.weekendPrefs?.cadence === 'Every weekend' ? 'selected' : ''}>Every weekend</option><option ${db.weekendPrefs?.cadence === 'Fortnightly' ? 'selected' : ''}>Fortnightly</option><option ${db.weekendPrefs?.cadence === 'Monthly' ? 'selected' : ''}>Monthly</option></select><button type="button" class="button ghost ux-btn" id="weekSavePrefs">Save preferences</button><button type="button" class="button ghost ux-btn" id="weekEnableNotify">Browser alerts</button></div></div></details>`, 'video')}
      ${stepCard(5, 'This week’s expenses', 'Log dues, books, printing, data or lab costs for the week.', `<div class="pp-spend-banner"><span>Recorded this week</span><b>${esc(money(spent))}</b></div><form id="weekExpenseForm" class="ux-form-stack"><div class="ux-form-grid"><label class="study-field"><span>Description</span><input name="title" required placeholder="e.g. Anatomy handout printing"></label><label class="study-field"><span>Amount</span><input name="amount" type="number" min="0" step="0.01" required placeholder="0.00"></label></div><div class="ux-form-grid"><label class="study-field"><span>Category</span><select name="category"><option>School dues</option><option>AI subscriptions</option><option>Books</option><option>Printing</option><option>Internet / data</option><option>Practical materials</option><option>Transport</option><option>Other</option></select></label><label class="study-field"><span>Date</span><input name="date" type="date" value="${v6today}" required></label></div><div class="ux-form-actions"><button type="submit" class="button primary ux-btn">Record expense</button><button type="button" class="button ghost ux-btn" id="weekNoSpend">No expenses this week</button></div></form>${weekExpenses.length ? `<div class="sched-list">${weekExpenses.map(x => `<div class="pp-row"><div class="pp-row-main"><b>${esc(x.title)}</b><small>${esc(x.category)} · ${fmt(x.date)}</small></div><strong class="pp-amount">${esc(money(x.amount))}</strong></div>`).join('')}</div>` : '<p class="pp-inline-empty">No expenses logged for this week yet.</p>'}`, 'expenses')}
      ${stepCard(6, 'Next week preview', 'Glance through the next seven days so nothing surprises you.', `${nextItems.length ? `<div class="sched-list">${nextItems.map(x => `<div class="pp-row"><div class="pp-row-main"><b>${esc(x.title)}</b><small>${esc([fmt(x.date || x.due), x.time || 'Time unset', x.type || x.source || 'Activity', x.module || ''].filter(Boolean).join(' · '))}</small></div></div>`).join('')}</div>` : '<p class="pp-inline-empty">Nothing scheduled for next week yet.</p>'}<div class="pp-row-footer"><button type="button" class="button ghost ux-btn" data-page="academics">Open full timetable</button></div>`, 'nextweek')}
      ${stepCard(7, 'Payments & deadlines', 'Keep upcoming exams, dues and repeating subscriptions visible.', `<h3 class="pp-subhead">Upcoming deadlines</h3>${upcomingDue.length ? `<div class="sched-list">${upcomingDue.slice(0, 6).map(a => `<div class="pp-row"><div class="pp-row-main"><b>${esc(a.title)}</b><small>${esc([a.type || 'Assignment', a.module || '', `Due ${fmt(a.due)}`].filter(Boolean).join(' · '))}</small></div><span class="pp-state-text">${esc(v6time(a.due))}</span></div>`).join('')}</div>` : '<p class="pp-inline-empty">No upcoming deadlines recorded.</p>'}<div class="pp-divider"></div><h3 class="pp-subhead">Recurring payments</h3><details class="ux-disclosure"><summary><span>Add a recurring payment</span><small>${(db.recurringPayments || []).length} tracked</small></summary><div class="pp-disclosure-body"><form id="weekRecurringForm" class="ux-form-stack"><div class="ux-form-grid"><label class="study-field"><span>Payment name</span><input name="title" required placeholder="e.g. Departmental dues"></label><label class="study-field"><span>Amount</span><input name="amount" type="number" min="0" step="0.01" required></label></div><div class="ux-form-grid cols-3"><label class="study-field"><span>Frequency</span><select name="frequency"><option>Monthly</option><option>Weekly</option><option>Every semester</option><option>Yearly</option></select></label><label class="study-field"><span>Next due date</span><input name="due" type="date" required></label><label class="study-field"><span>Reminder</span><select name="reminder"><option value="0">On due date</option><option value="1">1 day before</option><option value="3" selected>3 days before</option><option value="7">7 days before</option></select></label></div><div class="ux-form-actions"><button type="submit" class="button primary ux-btn">Save payment</button></div></form></div></details>${(db.recurringPayments || []).length ? `<div class="sched-list">${db.recurringPayments.map(r => `<div class="pp-row"><div class="pp-row-main"><b>${esc(r.title)}</b><small>${esc([money(r.amount), r.frequency, r.due || r.nextDate ? `Due ${fmt(r.due || r.nextDate)}` : ''].filter(Boolean).join(' · '))}</small></div><div class="pp-row-actions"><button type="button" class="button ghost ux-btn" data-payment-paid="${esc(r.id)}">Mark paid</button><button type="button" class="sched-icon-action" data-payment-delete="${esc(r.id)}" aria-label="Delete ${esc(r.title)}">${trashSvg}</button></div></div>`).join('')}</div>` : '<p class="pp-inline-empty">No recurring payments tracked yet.</p>'}`, 'payments')}
      <p class="ux-foot-note">Weekend reviews save locally in this browser and stay included in your backup exports.</p>
    </div>`;
  };

  academicFinancePage = function () {
    const money = n => new Intl.NumberFormat(undefined, { style: 'currency', currency: db.settings.currency || 'GHS', maximumFractionDigits: 2 }).format(Number(n || 0));
    const expenses = Array.isArray(db.academicExpenses) ? db.academicExpenses : [];
    const recurring = Array.isArray(db.recurringPayments) ? db.recurringPayments : [];
    const monthPrefix = v6today.slice(0, 7);
    const totalSpent = expenses.reduce((s, x) => s + Number(x.amount || 0), 0);
    const monthSpent = expenses.filter(x => String(x.date || '').startsWith(monthPrefix)).reduce((s, x) => s + Number(x.amount || 0), 0);
    const upcomingCount = recurring.filter(r => {
      const due = r.nextDate || r.due;
      if (!due) return false;
      const diff = Math.round((new Date(due + 'T12:00:00') - new Date(v6today + 'T12:00:00')) / 86400000);
      return diff >= 0 && diff <= 14;
    }).length;
    const expOpen = uxOpen.finExpense || !expenses.length;
    const recOpen = uxOpen.finRecurring;

    return `<div class="ux-page">
      <header class="ux-header">
        <div class="ux-header-copy">
          <h1>Personal finance</h1>
          <p>School expenses, subscriptions, dues and payment reminders</p>
        </div>
        <div class="ux-header-actions">
          <button type="button" class="button ${expOpen ? 'ghost' : 'primary'} ux-btn" data-ux-toggle="finExpense">${plusSvg}<span>${expOpen ? 'Hide expense form' : 'Record expense'}</span></button>
          <button type="button" class="button ghost ux-btn" data-ux-toggle="finRecurring">${plusSvg}<span>${recOpen ? 'Hide recurring' : 'Add recurring'}</span></button>
        </div>
      </header>
      <div class="ux-stat-strip" aria-label="Finance summary">
        <div class="ux-stat is-accent"><b>${esc(money(monthSpent))}</b><span>This month</span></div>
        <div class="ux-stat"><b>${esc(money(totalSpent))}</b><span>Total recorded</span></div>
        <div class="ux-stat"><b>${recurring.length}</b><span>Recurring</span></div>
        <div class="ux-stat"><b>${upcomingCount}</b><span>Due in 14 days</span></div>
      </div>
      ${expOpen ? `<section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head"><div class="cmd-head-title"><h2>Record an expense</h2></div></div>
        <form id="academicExpenseForm" class="ux-form-stack">
          <div class="ux-form-grid">
            <label class="study-field"><span>Description</span><input name="title" required placeholder="e.g. Anatomy handout printing"></label>
            <label class="study-field"><span>Amount (${esc(db.settings.currency || 'GHS')})</span><input name="amount" type="number" min="0" step="0.01" required placeholder="0.00"></label>
          </div>
          <div class="ux-form-grid">
            <label class="study-field"><span>Category</span><select name="category"><option>School dues</option><option>AI subscriptions</option><option>Books</option><option>Printing</option><option>Internet / data</option><option>Practical materials</option><option>Transport</option><option>Other</option></select></label>
            <label class="study-field"><span>Date</span><input name="date" type="date" value="${v6today}" required></label>
          </div>
          <div class="ux-form-actions"><button type="submit" class="button primary ux-btn">Save expense</button></div>
        </form>
      </section>` : ''}
      ${recOpen ? `<section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head"><div class="cmd-head-title"><h2>Add recurring payment</h2></div></div>
        <form id="recurringPaymentForm" class="ux-form-stack">
          <div class="ux-form-grid">
            <label class="study-field"><span>Payment name</span><input name="title" required placeholder="e.g. Study tool subscription"></label>
            <label class="study-field"><span>Amount (${esc(db.settings.currency || 'GHS')})</span><input name="amount" type="number" min="0" step="0.01" required placeholder="0.00"></label>
          </div>
          <div class="ux-form-grid cols-3">
            <label class="study-field"><span>Frequency</span><select name="frequency"><option>Weekly</option><option>Monthly</option><option>Quarterly</option><option>Yearly</option></select></label>
            <label class="study-field"><span>Next due date</span><input name="nextDate" type="date" required></label>
            <label class="study-field"><span>Reminder</span><select name="reminder"><option value="1">1 day before</option><option value="3">3 days before</option><option value="7">1 week before</option></select></label>
          </div>
          <div class="ux-form-actions"><button type="submit" class="button primary ux-btn">Save recurring payment</button></div>
        </form>
      </section>` : ''}
      <div class="pp-split">
        <section class="surface home-card cmd-card ux-card">
          <div class="cmd-card-head"><div class="cmd-head-title"><h2>Recurring payments</h2><span class="cmd-count-inline">${recurring.length}</span></div></div>
          ${recurring.length
            ? `<div class="sched-list">${recurring.map(r => `<div class="pp-row">
                <div class="pp-row-main">
                  <b>${esc(r.title)}</b>
                  <small>${esc([money(r.amount), r.frequency, r.nextDate || r.due ? `Next due ${fmt(r.nextDate || r.due)}` : ''].filter(Boolean).join(' · '))}</small>
                </div>
                <div class="pp-row-actions">
                  <button type="button" class="button ghost ux-btn" data-payment-paid="${esc(r.id)}">Mark paid</button>
                  <button type="button" class="sched-icon-action" data-payment-delete="${esc(r.id)}" aria-label="Delete ${esc(r.title)}">${trashSvg}</button>
                </div>
              </div>`).join('')}</div>`
            : `<div class="cmd-empty"><p class="cmd-empty-title">No recurring payments yet</p><button type="button" class="cmd-empty-action" data-ux-toggle="finRecurring">+ Add recurring</button></div>`}
        </section>
        <section class="surface home-card cmd-card ux-card">
          <div class="cmd-card-head"><div class="cmd-head-title"><h2>Expense history</h2><span class="cmd-count-inline">${expenses.length}</span></div></div>
          ${expenses.length
            ? `<div class="sched-list">${expenses.map(x => `<div class="pp-row">
                <div class="pp-row-main">
                  <b>${esc(x.title)}</b>
                  <small>${esc([x.category || 'Expense', x.date ? fmt(x.date) : ''].filter(Boolean).join(' · '))}</small>
                </div>
                <div class="pp-row-actions">
                  <strong class="pp-amount">${esc(money(x.amount))}</strong>
                  <button type="button" class="sched-icon-action" data-expense-delete="${esc(x.id)}" aria-label="Delete ${esc(x.title)}">${trashSvg}</button>
                </div>
              </div>`).join('')}</div>`
            : `<div class="cmd-empty"><p class="cmd-empty-title">No expenses recorded yet</p></div>`}
        </section>
      </div>
    </div>`;
  };

  academicWorldPage = function () {
    const groups = [
      {
        title: 'Classes & learning',
        items: [
          ['classes', uxIcons.calendar, 'My classes', 'Weekly lecture, tutorial and practical schedule'],
          ['academics', uxIcons.clock, 'My timetable', 'Combined class and personal calendar view'],
          ['learning', targetIcon, 'Study studio', 'Focus timer, study methods and objectives'],
          ['questions', uxIcons.fileText, 'Past questions', 'Question bank and timed exam practice'],
          ['youtube', uxIcons.play, 'Learning videos', 'Saved educators and weekend picks'],
          ['notebook', uxIcons.pen, 'Class notebook', 'Structured notes, definitions and review prompts'],
        ],
      },
      {
        title: 'Collaboration & progress',
        items: [
          ['pbl', uxIcons.users, 'PBL Centre', 'Cases, roles, minutes and group tasks'],
          ['study', uxIcons.users, 'Study together', 'Shared revision blocks and group study'],
          ['assignments', uxIcons.checkSquare, 'Assignments & exams', 'Deadlines, resits and assessment tracking'],
          ['progress', chartIcon, 'My progress', 'Attendance, exam scores and weak topics'],
          ['library', bookOpenIcon, 'Bookshelf & library', 'Uploaded PDFs organised by subject'],
          ['subjects', uxIcons.journal, 'My subjects', 'Course-by-course notes and study materials'],
        ],
      },
      {
        title: 'Personal & workspace',
        items: [
          ['goals', awardIcon, 'Academic goals', 'Module, semester and yearly targets'],
          ['weekend', sunIcon, 'Weekend review', 'Guided seven-step weekly reset'],
          ['finance', walletIcon, 'Personal finance', 'Expenses, dues and recurring payments'],
          ['settings', settingsIcon, 'Settings & appearance', 'Palettes, notifications and preferences'],
          ['backup', downloadIcon, 'Backup & restore', 'Move your planner across devices'],
        ],
      },
    ];

    return `<div class="ux-page">
      <header class="ux-header">
        <div class="ux-header-copy">
          <h1>All tools</h1>
          <p>Every study, collaboration and personal planning workspace in one directory</p>
        </div>
      </header>
      ${groups.map(group => `<section class="surface home-card cmd-card ux-card">
        <div class="cmd-card-head"><div class="cmd-head-title"><h2>${esc(group.title)}</h2></div></div>
        <div class="pp-tool-grid">
          ${group.items.map(([slug, ic, title, desc]) => `<button type="button" class="pp-tool-tile" data-page="${esc(slug)}">
            <span class="pp-tool-icon">${ic}</span>
            <span class="pp-tool-copy"><b>${esc(title)}</b><small>${esc(desc)}</small></span>
          </button>`).join('')}
        </div>
      </section>`).join('')}
    </div>`;
  };

  function profileInitials(name) {
    return String(name || 'Student').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase() || 'MS';
  }

  function profilePage() {
    const fullName = String(db.profile.name || plannerAccountName || 'Medical Student').trim();
    const preferred = String(db.profile.preferredName || fullName.split(/\s+/)[0] || '').trim();
    const pblIdentity = String(db.profile.pblIdentity || '').trim();
    const coursesCount = courseNamesFromTimetable().length;
    const sessionCount = (db.studySessions || []).length;
    const activeGoals = (db.academicGoals || []).filter(g => !g.done).length;

    $('#view').innerHTML = `<div class="ux-page">
      <header class="ux-header">
        <div class="ux-header-copy">
          <h1>Profile</h1>
          <p>Manage how your name appears across your planner and PBL workspace</p>
        </div>
      </header>
      <section class="surface home-card cmd-card ux-card pp-profile-hero">
        <div class="pp-avatar" id="profileAvatarPreview" aria-hidden="true">${esc(profileInitials(fullName))}</div>
        <div class="pp-profile-meta">
          <h2 id="profileNamePreview">${esc(fullName)}</h2>
          <p id="profileSubPreview">${esc([preferred ? `Goes by ${preferred}` : '', pblIdentity ? `PBL: ${pblIdentity}` : 'Medical student workspace'].filter(Boolean).join(' · '))}</p>
        </div>
      </section>
      <div class="ux-stat-strip" aria-label="Workspace snapshot">
        <div class="ux-stat"><b>${coursesCount}</b><span>Courses</span></div>
        <div class="ux-stat"><b>${sessionCount}</b><span>Study sessions</span></div>
        <div class="ux-stat"><b>${activeGoals}</b><span>Active goals</span></div>
      </div>
      <div class="pp-split">
        <section class="surface home-card cmd-card ux-card">
          <div class="cmd-card-head"><div class="cmd-head-title"><h2>Personal details</h2></div></div>
          <form id="personalProfile" class="ux-form-stack">
            <label class="study-field">
              <span>Full name</span>
              <input name="name" autocomplete="name" required maxlength="120" value="${esc(fullName)}" placeholder="Your full name">
            </label>
            <label class="study-field">
              <span>Preferred name</span>
              <input name="preferredName" required maxlength="60" value="${esc(preferred)}" placeholder="Name shown on your home greeting">
            </label>
            <p class="pp-helper-note">Your PBL group identity is selected inside PBL Centre so your profile name never overwrites your group role assignment.</p>
            <div class="ux-form-actions">
              <button type="submit" class="button primary ux-btn">Save profile</button>
              <span id="profileStatus" class="pp-status" role="status" aria-live="polite"></span>
            </div>
          </form>
        </section>
        <section class="surface home-card cmd-card ux-card">
          <div class="cmd-card-head"><div class="cmd-head-title"><h2>Workspace shortcuts</h2></div></div>
          <div class="pp-shortcut-list">
            <button type="button" class="pp-shortcut-row" data-open-theme>
              <span class="pp-tool-icon">${sunIcon}</span>
              <span class="pp-tool-copy"><b>Appearance &amp; palette</b><small>Switch between light and dark colour themes</small></span>
            </button>
            <button type="button" class="pp-shortcut-row" data-page="settings">
              <span class="pp-tool-icon">${settingsIcon}</span>
              <span class="pp-tool-copy"><b>Preferences</b><small>Notifications, currency and appearance controls</small></span>
            </button>
            <button type="button" class="pp-shortcut-row" data-page="backup">
              <span class="pp-tool-icon">${downloadIcon}</span>
              <span class="pp-tool-copy"><b>Backup &amp; restore</b><small>Export or transfer your planner between devices</small></span>
            </button>
          </div>
        </section>
      </div>
    </div>`;

    $('#personalProfile').onsubmit = event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const name = String(data.get('name') || '').trim();
      const preferredName = String(data.get('preferredName') || '').trim();
      if (!name || !preferredName) return;
      db.profile.name = name;
      db.profile.preferredName = preferredName;
      save();
      const av = $('#profileAvatarPreview');
      const np = $('#profileNamePreview');
      const sp = $('#profileSubPreview');
      const topAv = document.querySelector('.avatar');
      if (av) av.textContent = profileInitials(name);
      if (topAv) topAv.textContent = profileInitials(name);
      if (np) np.textContent = name;
      if (sp) sp.textContent = [preferredName ? `Goes by ${preferredName}` : '', pblIdentity ? `PBL: ${pblIdentity}` : 'Medical student workspace'].filter(Boolean).join(' · ');
      $('#profileStatus').textContent = 'Saved.';
      if (typeof notify === 'function') notify('Profile saved.');
    };
    $('#navTitle').textContent = 'Profile';
  }
  document.addEventListener('submit', event => {
    if (event.target.id === 'uxQuickTodoForm') {
      event.preventDefault();
      const input = event.target.querySelector('#uxQuickTodoInput');
      const title = String(input?.value || '').trim();
      if (!title) return;
      db.dayTodos = Array.isArray(db.dayTodos) ? db.dayTodos : [];
      db.dayTodos.unshift({ id: uid(), title, date: isoToday(), time: '', category: 'Personal', done: false });
      tdFilter = 'all';
      const scrollY = window.scrollY;
      save();
      render();
      window.scrollTo(0, scrollY);
      document.getElementById('uxQuickTodoInput')?.focus({ preventScroll: true });
      if (typeof notify === 'function') notify('Added to your day.');
      return;
    }
    if (event.target.id === 'uxQuickTaskForm') {
      event.preventDefault();
      const fd = new FormData(event.target);
      const title = String(fd.get('title') || '').trim();
      if (!title) return;
      const priority = String(fd.get('priority') || 'Normal');
      db.tasks = Array.isArray(db.tasks) ? db.tasks : [];
      db.tasks.unshift({ id: uid(), title, category: 'Research', priority, due: '', source: 'Quick add', done: false, updatedAt: new Date().toISOString() });
      taskFilter = 'all';
      const scrollY = window.scrollY;
      save();
      render();
      window.scrollTo(0, scrollY);
      document.getElementById('uxQuickTaskInput')?.focus({ preventScroll: true });
      if (typeof notify === 'function') notify('Task added.');
    }
  });
  document.addEventListener('click', event => {
    const durBtn = event.target.closest('[data-ls-dur]');
    if (durBtn) {
      event.preventDefault();
      const val = durBtn.dataset.lsDur;
      const sel = document.getElementById('lsDuration');
      if (sel && sel.value !== val) {
        sel.value = val;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      }
      document.querySelectorAll('[data-ls-dur]').forEach(b => {
        const active = b.dataset.lsDur === val;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      syncStudyRing();
      return;
    }
    const methodBtn = event.target.closest('[data-ls-method]');
    if (methodBtn) {
      event.preventDefault();
      const val = methodBtn.dataset.lsMethod;
      const sel = document.getElementById('lsMethod');
      if (sel && sel.value !== val) {
        sel.value = val;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      }
      document.querySelectorAll('[data-ls-method]').forEach(b => {
        const active = b.dataset.lsMethod === val;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      return;
    }
    const tdF = event.target.closest('[data-td-filter]');
    if (tdF) {
      event.preventDefault();
      const scrollY = window.scrollY;
      tdFilter = tdF.dataset.tdFilter;
      render();
      window.scrollTo(0, scrollY);
      return;
    }
    const taskF = event.target.closest('[data-task-filter]');
    if (taskF) {
      event.preventDefault();
      const scrollY = window.scrollY;
      taskFilter = taskF.dataset.taskFilter;
      render();
      window.scrollTo(0, scrollY);
      return;
    }
    const asgnF = event.target.closest('[data-asgn-filter]');
    if (asgnF) {
      event.preventDefault();
      const scrollY = window.scrollY;
      asgnFilter = asgnF.dataset.asgnFilter;
      render();
      window.scrollTo(0, scrollY);
      return;
    }
    const calF = event.target.closest('[data-cal-filter]');
    if (calF) {
      event.preventDefault();
      const scrollY = window.scrollY;
      pblCalFilter = calF.dataset.calFilter;
      render();
      window.scrollTo(0, scrollY);
      return;
    }
    const roleF = event.target.closest('[data-role-filter]');
    if (roleF) {
      event.preventDefault();
      const scrollY = window.scrollY;
      roleSchedFilter = roleF.dataset.roleFilter;
      render();
      window.scrollTo(0, scrollY);
      return;
    }
    const guideT = event.target.closest('[data-guide-tab]');
    if (guideT) {
      event.preventDefault();
      guideTab = guideT.dataset.guideTab;
      render();
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    const jumpBtn = event.target.closest('[data-scroll-target]');
    if (jumpBtn) {
      event.preventDefault();
      const target = document.getElementById(jumpBtn.dataset.scrollTarget);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const uxToggleBtn = event.target.closest('[data-ux-toggle]');
    if (uxToggleBtn) {
      event.preventDefault();
      const key = uxToggleBtn.dataset.uxToggle;
      if (key in uxOpen) {
        const scrollY = window.scrollY;
        uxOpen[key] = !uxOpen[key];
        render();
        window.scrollTo(0, scrollY);
      }
      return;
    }
    if (event.target.closest('#newMinutesEmpty')) {
      event.preventDefault();
      if (typeof newMinutes === 'function') newMinutes();
      return;
    }
    const schedDayBtn = event.target.closest('[data-sched-day]');
    if (schedDayBtn) {
      event.preventDefault();
      const scrollY = window.scrollY;
      scheduleSelectedDay = schedDayBtn.dataset.schedDay;
      render();
      window.scrollTo(0, scrollY);
      return;
    }
    if (event.target.closest('[data-sched-settings-toggle]')) {
      event.preventDefault();
      const scrollY = window.scrollY;
      scheduleSettingsOpen = !scheduleSettingsOpen;
      render();
      window.scrollTo(0, scrollY);
      return;
    }
    const toggleBtn = event.target.closest('[data-toggle-kind][data-toggle-id]');
    if (toggleBtn) {
      event.preventDefault();
      event.stopPropagation();
      toggleDashboardItem(toggleBtn.dataset.toggleKind, toggleBtn.dataset.toggleId);
      return;
    }
    if (event.target.closest('[data-open-theme]')) {
      event.preventDefault();
      window.mmsThemes?.open();
      return;
    }
    if (event.target.closest('[data-open-word]')) {
      openWordPreview();
      return;
    }
    if (!event.target.closest('[data-open-profile]')) return;
    page = 'profile';
    closeDrawer();
    render();
  });

  let renderedPage;
  const previousRender = render;
  render = function () {
    if (page === 'profile') profilePage(); else previousRender();
    applyAppearance();
    if (page === 'dashboard' && renderedPage !== page) sidebar.scrollTop = 0;
    const enteredHome = page === 'dashboard' && renderedPage !== page;
    renderedPage = page;
    const isHome = page === 'dashboard';
    if (isHome) {
      renderLiveAssessmentCards();
      if (enteredHome) void refreshLiveAssessments();
    }
    document.body.classList.toggle('is-home', isHome);
    document.body.dataset.route = page;
    if (!isHome) closeTopbarSearch(true);
    if (page === 'learning') syncStudyRing();
    syncNotifyBadge();
    syncSidebarLive();
    ensureActiveGroupExpanded();
    const hub = hubs.find(h => h.links.some(([slug]) => slug === page) || (h.parent === 'pbl' && page === 'workspace'));
    if (hub) {
      $('#view').insertAdjacentHTML('afterbegin', `<nav class="section-tabs" aria-label="Section navigation">${hub.links.map(([slug, title]) => `<button data-page="${slug}" ${slug === page ? 'aria-current="page"' : ''}>${title}</button>`).join('')}</nav>`);
    }
    const activeSlug = page === 'workspace' ? 'cases' : page;
    primaryNav.querySelectorAll('button[data-page]').forEach(button => {
      const active = button.dataset.page === activeSlug;
      button.classList.toggle('active', active);
      if (active) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
    });
    accountNav.querySelectorAll('button[data-page], button[data-open-profile]').forEach(button => {
      const active = button.hasAttribute('data-open-profile') ? page === 'profile' : button.dataset.page === page;
      button.classList.toggle('active', active);
      if (active) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
    });
    const dockParent = (() => {
      const h = hub?.parent || page;
      if (['dashboard', 'academicworld'].includes(h)) return 'dashboard';
      if (['academics', 'classes', 'study'].includes(h)) return 'academics';
      if (['learning', 'library', 'notebook', 'subjects', 'resources', 'revision', 'questions', 'visualboard', 'youtube'].includes(h)) return 'learning';
      if (['pbl', 'cases', 'workspace', 'calendar', 'roletimetable', 'pblrotation', 'secretary', 'tasks', 'guide'].includes(h)) return 'pbl';
      if (['progress', 'assignments', 'examtracker', 'attendance', 'countdown', 'weaktopics', 'practicallog', 'performance', 'goals', 'weekend', 'finance', 'daytodo'].includes(h)) return 'progress';
      return '';
    })();
    dock.querySelectorAll('[data-page]').forEach(button => {
      const active = button.dataset.page === dockParent;
      button.classList.toggle('active', active);
      if (active) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
    });
    const appearance = $('#view .appearance-settings');
    if (appearance) window.mmsThemes.settings(appearance);
  };
  const requestedPage = new URLSearchParams(location.search).get('page');
  const allowedDeepPages = new Set([
    ...sections.flatMap(s => s.links.map(([slug]) => slug)),
    ...hubs.flatMap(h => h.links.map(([slug]) => slug)),
    'profile',
    'settings',
    'backup',
    'workspace',
  ]);
  if (requestedPage && allowedDeepPages.has(requestedPage)) {
    page = requestedPage;
    try { history.replaceState(null, '', '/planner'); } catch {}
  }
  render();
  document.documentElement.classList.remove('planner-booting');
  const bootSkeleton = document.getElementById('plannerBootSkeleton');
  if (bootSkeleton) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      bootSkeleton.remove();
    } else {
      bootSkeleton.classList.add('is-hidden');
      setTimeout(() => bootSkeleton.remove(), 220);
    }
  }
})();
