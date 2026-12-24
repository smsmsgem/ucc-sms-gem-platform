/* Personal overview and shared navigation; private records remain in the planner. */
(() => {
  const icon = name => {
    const paths = {
      menu: 'M4 6h16M4 12h16M4 18h16', close: 'm6 6 12 12M6 18 18 6',
      palette: 'M12 3a9 9 0 1 0 0 18h1.5a1.5 1.5 0 0 0 1.1-2.5 1.5 1.5 0 0 1 1.1-2.5H17a4 4 0 0 0 4-4 9 9 0 0 0-9-9zM7 10h.01M9 6h.01M14 6h.01M17 10h.01',
      bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4',
      search: 'm21 21-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
      book: 'M12 5C8 2 4 3 3 4v15c3-2 6-1 9 1 3-2 6-3 9-1V4c-3-2-6-1-9 1v15',
      calendar: 'M4 5h16v16H4zM8 3v4M16 3v4M4 10h16', check: 'M5 12l4 4L19 6',
      home: 'm3 10 9-7 9 7M5 9v12h14V9M9 21v-7h6v7',
      group: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 4a4 4 0 0 1 0 8M22 21v-2a4 4 0 0 0-3-4M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
      chart: 'M4 3v18h17M8 16v-4M13 16V8M18 16V5',
      user: 'M20 21v-2a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5v2M16 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
      grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    };
    return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name] || paths.grid}"/></svg>`;
  };

  // One sidebar entry per destination; supporting tools stay in contextual tabs.
  const sections = [
    { label: 'Your day', links: [['dashboard', 'Home', 'home'], ['academics', 'Schedule', 'calendar'], ['daytodo', 'Tasks & deadlines', 'check']] },
    { label: 'Learning', links: [['learning', 'Study', 'book'], ['notebook', 'Class notes', 'book'], ['library', 'Library & subjects', 'book']] },
    { label: 'Class & progress', links: [['pbl', 'PBL Centre', 'group'], ['progress', 'My progress', 'chart'], ['goals', 'Personal planning', 'grid']] },
  ];
  const hubs = [
    { parent: 'academics', links: [['academics', 'Timetable'], ['classes', 'Classes'], ['study', 'Group study']] },
    { parent: 'daytodo', links: [['daytodo', 'My day'], ['tasks', 'Research tasks'], ['assignments', 'Assignments & exams']] },
    { parent: 'learning', links: [['learning', 'Study studio'], ['revision', 'Revision'], ['questions', 'Past questions'], ['visualboard', 'Study board'], ['youtube', 'Learning videos']] },
    { parent: 'library', links: [['library', 'Library'], ['subjects', 'Subjects'], ['resources', 'Modules & resources']] },
    { parent: 'pbl', links: [['pbl', 'Overview'], ['cases', 'Case journals'], ['calendar', 'Meetings & roles'], ['roletimetable', 'Role schedule'], ['pblrotation', 'Role rotation'], ['secretary', 'Minutes'], ['guide', 'Field guide']] },
    { parent: 'progress', links: [['progress', 'Overview'], ['examtracker', 'Exam results'], ['attendance', 'Attendance'], ['countdown', 'Revision countdown'], ['weaktopics', 'Topics to strengthen'], ['practicallog', 'Practical skills'], ['performance', 'Semester performance']] },
    { parent: 'goals', links: [['goals', 'Goals'], ['weekend', 'Weekend review'], ['finance', 'Personal finance'], ['academicworld', 'All tools']] },
    { parent: 'settings', links: [['settings', 'Preferences'], ['backup', 'Backup & restore']] },
  ];
  const sidebar = $('#sidebar');
  const brand = sidebar.querySelector('.brand');
  brand.innerHTML = `<b>My Medical School</b><button class="icon-btn drawer-close" aria-label="Close menu">${icon('close')}</button>`;
  sidebar.querySelectorAll('.side-label,.side-note,.side-foot').forEach(el => el.remove());
  const primaryNav = sidebar.querySelector('.nav:not(.legacy-account)');
  primaryNav.setAttribute('aria-label', 'Main navigation');
  primaryNav.innerHTML = sections.map(section => `<div class="nav-section"><h2>${section.label}</h2>${section.links.map(([slug, title, mark]) => `<button data-page="${slug}">${icon(mark)}<span>${title}</span></button>`).join('')}</div>`).join('');
  const accountNav = sidebar.querySelector('.legacy-account');
  accountNav.insertAdjacentHTML('afterbegin', `<button type="button" data-open-profile>${icon('user')}<span>Profile</span></button>`);
  accountNav.querySelector('form').insertAdjacentHTML('beforebegin', `<button data-page="settings">${icon('grid')}<span>Settings & backup</span></button>`);
  const adminLink = accountNav.querySelector('a[href="/admin/roster"]');
  if (adminLink) adminLink.innerHTML = '<span class="admin-emblem" aria-hidden="true">🛡️</span><span>Admin Console</span>';
  sidebar.append(accountNav);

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
    document.querySelector('#mobileMore')?.setAttribute('aria-expanded', String(mobile.matches && expanded));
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
  dock.innerHTML = [['dashboard', 'Home', 'home'], ['academics', 'Schedule', 'calendar'], ['learning', 'Study', 'book'], ['pbl', 'PBL', 'group']].map(([slug, title, mark]) => `<button data-page="${slug}">${icon(mark)}<small>${title}</small></button>`).join('') + `<button id="mobileMore" aria-label="More navigation" aria-controls="sidebar" aria-haspopup="dialog">${icon('menu')}<small>More</small></button>`;
  $('#mobileMore').onclick = openDrawer;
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
  $('#notifyBtn').innerHTML = icon('bell');
  $('#notifyBtn').setAttribute('aria-label', 'Notifications');
  $('#notifyBtn').onclick = () => {
    const items = [...db.tasks.filter(x => !x.done && x.due && x.due <= isoToday()).map(x => x.title), ...v6allActivities().filter(x => (x.date || x.due) === isoToday()).map(x => x.title)];
    $('#dialogContent').innerHTML = `<div class="surface-head"><h2>Notifications</h2><button class="icon-btn" id="closeNotices" aria-label="Close notifications">×</button></div>${items.length ? items.map(x => `<p class="notice-row">${esc(x)}</p>`).join('') : '<p class="empty-state">You have no reminders today.</p>'}<button class="button ghost" id="enableNotices">Enable browser reminders</button>`;
    $('#modal').showModal();
    $('#closeNotices').onclick = () => $('#modal').close();
    $('#enableNotices').onclick = enableNotifications;
  };

  const arrowIcon = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>`;
  const chevronIcon = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>`;
  const checkSvg = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5 10 17.5 19.5 7"/></svg>`;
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
    const sparkleSvg = `<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.1 6.2L20.5 10l-6.4 1.8L12 18l-2.1-6.2L3.5 10l6.4-1.8L12 2z"/></svg>`;
    return `<section class="surface home-inspiration-card" aria-labelledby="homeInspirationTitle">
      <img class="home-inspiration-img" src="/images/home/weekly-inspiration.jpg?v=4" alt="Smiling doctor in scrubs at a sunlit desk with a laptop and stethoscope" loading="eager" decoding="async" referrerpolicy="no-referrer">
      <div class="home-inspiration-mask" aria-hidden="true"></div>
      <div class="home-inspiration-content">
        <div class="home-inspiration-top">
          <span class="home-inspiration-pill">${sparkleSvg}<span>Weekly Inspiration</span></span>
        </div>
        <div class="home-inspiration-bottom">
          <h2 id="homeInspirationTitle">${esc(title)}</h2>
          <p>${esc(line)}</p>
        </div>
      </div>
    </section>`;
  }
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
    return `<div class="home-overview"><section class="home-hero"><h1><span class="home-greeting-hi">${salutation},</span> <span class="home-greeting-name">Future Doctor ${esc(name)}</span></h1><p>Your day, thoughtfully organised.</p></section>${weeklyInspirationCard(date)}<div class="home-word">${medicalWord()}</div><div class="cmd-grid">${agendaCard}${attentionCard}</div>${pblCommandCard(date)}<section class="home-workspace-section" aria-labelledby="homeWorkspaceTitle"><div class="home-section-head"><h2 id="homeWorkspaceTitle">Your workspace</h2><button class="link-btn" data-page="academicworld">View all <span aria-hidden="true">›</span></button></div><div class="home-shortcuts ws-calm-grid">${shortcuts}</div></section></div>`;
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

  function profilePage() {
    $('#view').innerHTML = `<section class="surface profile-panel"><h1>Profile</h1><p class="subtle">How your name appears in your personal planner.</p><form id="personalProfile"><label>Full name<input name="name" autocomplete="name" required maxlength="120" value="${esc(db.profile.name || plannerAccountName)}"></label><label>Preferred name<input name="preferredName" required maxlength="60" value="${esc(db.profile.preferredName || '')}"></label><button class="button primary">Save profile</button><p id="profileStatus" role="status"></p></form></section>`;
    $('#personalProfile').onsubmit = event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const name = String(data.get('name')).trim(), preferred = String(data.get('preferredName')).trim();
      if (!name || !preferred) return;
      db.profile.name = name;
      db.profile.preferredName = preferred;
      save();
      $('#profileStatus').textContent = 'Profile saved.';
    };
    $('#navTitle').textContent = 'Profile';
  }
  document.addEventListener('click', event => {
    const toggleBtn = event.target.closest('[data-toggle-kind][data-toggle-id]');
    if (toggleBtn) {
      event.preventDefault();
      event.stopPropagation();
      toggleDashboardItem(toggleBtn.dataset.toggleKind, toggleBtn.dataset.toggleId);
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
    renderedPage = page;
    document.body.classList.toggle('is-home', page === 'dashboard');
    const hub = hubs.find(h => h.links.some(([slug]) => slug === page) || (h.parent === 'pbl' && page === 'workspace'));
    if (hub) {
      $('#view').insertAdjacentHTML('afterbegin', `<nav class="section-tabs" aria-label="Section navigation">${hub.links.map(([slug, title]) => `<button data-page="${slug}" ${slug === page ? 'aria-current="page"' : ''}>${title}</button>`).join('')}</nav>`);
    }
    primaryNav.querySelectorAll('[data-page]').forEach(button => {
      const active = button.dataset.page === (hub?.parent || page);
      button.classList.toggle('active', active);
      if (active) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
    });
    dock.querySelectorAll('[data-page]').forEach(button => {
      const active = button.dataset.page === (hub?.parent || page);
      button.classList.toggle('active', active);
      if (active) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
    });
    $('#mobileMore').classList.toggle('active', !['dashboard', 'academics', 'learning', 'pbl'].includes(hub?.parent || page));
    const appearance = $('#view .appearance-settings');
    if (appearance) window.mmsThemes.settings(appearance);
  };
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
