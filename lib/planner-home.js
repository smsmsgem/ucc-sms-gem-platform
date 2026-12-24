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

  // Full-colour local photographs with small solid text panels, without image overlays.
  const photo = name => `<img class="home-photo" src="/images/home/${name}.jpg" alt="" loading="lazy" decoding="async" width="1000" height="667">`;
  const empty = text => `<p class="home-empty">${text}</p>`;
  const card = (title, target, content, image, action = 'View all') => image
    ? `<section class="surface home-card photo-card">${photo(image)}<div class="home-card-content"><h2>${title}</h2><div class="photo-card-details">${content}</div><button class="photo-card-action" data-page="${target}">${action}<span aria-hidden="true">→</span></button></div></section>`
    : `<section class="surface home-card"><div class="home-card-content"><div class="surface-head"><h2>${title}</h2><button class="link-btn" data-page="${target}">View all <span aria-hidden="true">→</span></button></div>${content}</div></section>`;
  function pblOverview() {
    const next = pblAllMeetings().filter(e => (e.date || '') >= isoToday()).sort((a, b) => ((a.date || '') + (a.time || '')).localeCompare((b.date || '') + (b.time || '')))[0];
    const role = next ? pblMyRoleForMeeting(next)?.role : null;
    return card('Your PBL reminders', 'pbl', next ? `<div class="home-row"><span class="home-time">${esc((next.date || '').slice(8))}</span><span><b>${esc(next.title)}</b><small>${esc(fmt(next.date))}${next.time ? ' · ' + esc(next.time) : ''}</small></span></div><div class="home-role"><div><small>Your role</small><b>${esc(role || 'Not assigned')}</b></div><button class="button primary" data-role="${next.id}">View briefing <span aria-hidden="true">→</span></button></div>` : empty('No PBL meetings scheduled.'), 'pbl', 'Open PBL');
  }
  function medicalWord() {
    const template = document.createElement('template');
    template.innerHTML = v25MedicalWordCard();
    const word = template.content;
    word.querySelector('.mini-kicker').textContent = 'WORD OF THE DAY';
    word.querySelector('.medical-word-icon')?.remove();
    word.querySelector('.medical-word-note')?.remove();
    const pronunciation = word.querySelector('.medical-pronunciation');
    const label = document.createElement('span');
    label.className = 'word-pronunciation';
    label.textContent = '(' + pronunciation.textContent + ')';
    word.querySelector('h3').append(' ', label);
    pronunciation.remove();
    return template.innerHTML;
  }
  v6dashboard = function () {
    const date = isoToday();
    const events = v6allActivities().filter(x => (x.date || x.due) === date).sort((a, b) => (a.time || a.start || '').localeCompare(b.time || b.start || ''));
    const tasks = [...db.tasks.filter(x => !x.done).map(x => ({ ...x, destination: 'tasks' })), ...db.assignmentItems.filter(x => x.status !== 'Completed').map(x => ({ ...x, destination: 'assignments' })), ...db.dayTodos.filter(x => !x.done).map(x => ({ ...x, destination: 'daytodo', due: x.date }))].sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
    const name = (db.profile.preferredName || db.profile.name || plannerAccountName).split(' ')[0];
    const agenda = events.length ? events.slice(0, 5).map(e => `<button class="home-row" data-page="academics"><span class="home-time">${esc(e.time || e.start || 'All day')}</span><span><b>${esc(e.title)}</b><small>${esc(e.type || e.source || 'Activity')}</small></span><span aria-hidden="true">↗</span></button>`).join('') : empty('No activities scheduled for today.');
    const attention = tasks.length ? tasks.slice(0, 5).map(t => `<button class="home-row" data-page="${t.destination}"><span class="home-task-dot"></span><span><b>${esc(t.title)}</b><small>${t.due ? esc(fmt(t.due)) : 'No due date'}</small></span><span aria-hidden="true">→</span></button>`).join('') : empty('You’re up to date. Your next tasks will appear here.');
    const shortcuts = [['notebook', 'Class notes', 'Capture and review', 'attention'], ['library', 'Library', 'Your learning resources', 'library'], ['learning', 'Study session', 'Make time to focus', 'study'], ['classes', 'Class timetable', 'Plan your week', 'agenda']].map(([p, title, text, image]) => `<button data-page="${p}">${photo(image)}<span class="shortcut-copy"><b>${title}</b><small>${text}</small></span><span class="shortcut-arrow" aria-hidden="true">↗</span></button>`).join('');
    return `<div class="home-overview"><section class="home-hero"><p class="home-date">${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p><h1>Hi, ${esc(name)}</h1><p>Your day, thoughtfully organised.</p><label class="home-search">${icon('search')}<input id="homeSearch" type="search" placeholder="Search your workspace" aria-label="Search your workspace" autocomplete="off"></label><div id="homeSearchResults" class="home-search-results" aria-live="polite"></div></section><div class="home-grid">${card('Today’s agenda', 'academics', agenda, 'agenda')}${card('Needs your attention', 'daytodo', attention, 'attention')}</div><div class="home-pbl">${pblOverview()}</div>${card('Your workspace', 'academicworld', `<div class="home-shortcuts">${shortcuts}</div>`)}<div class="home-word">${medicalWord()}</div></div>`;
  };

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
    const search = $('#homeSearch');
    if (search) search.oninput = () => {
      const query = search.value.trim().toLowerCase();
      const routes = [...sections.flatMap(s => s.links), ...hubs.flatMap(h => h.links), ['notebook', 'Class notebook']];
      const seen = new Set();
      const matches = query ? routes.filter(([slug, title]) => {
        if (seen.has(slug) || !title.toLowerCase().includes(query)) return false;
        seen.add(slug);
        return true;
      }).slice(0, 6) : [];
      $('#homeSearchResults').innerHTML = matches.map(([slug, title]) => `<button data-page="${slug}">${esc(title)}<span aria-hidden="true">→</span></button>`).join('') || (query ? '<p>No matching pages. Try “notes”, “tasks” or “PBL”.</p>' : '');
    };
  };
  render();
})();
