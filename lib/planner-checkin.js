/* Keep the existing check-in actions, with a smaller, task-focused presentation. */
(() => {
  const originalBriefing = dailyBriefing;
  function compactBriefing() {
    const dialog = $('#dailyBriefing');
    if (!dialog?.open) return;
    const host = $('#dailyBriefingContent');
    const hearBriefing = $('#speakDailyBriefing')?.onclick;
    const openBriefing = $('#goDailyRole')?.onclick;
    const date = isoToday();
    const meeting = pblAllMeetings().filter(item => item.date >= date).sort((a, b) => (a.date + ' ' + (a.time || '')).localeCompare(b.date + ' ' + (b.time || '')))[0];
    const role = meeting ? pblMyRoleForMeeting(meeting)?.role : null;
    const tasks = [
      ...db.tasks.filter(item => !item.done).map(item => ({ title: item.title, due: item.due })),
      ...db.dayTodos.filter(item => !item.done).map(item => ({ title: item.title, due: item.date })),
      ...db.assignmentItems.filter(item => item.status !== 'Completed').map(item => ({ title: item.title, due: item.due })),
    ].sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
    const taskDate = due => !due ? '' : due < date ? 'Overdue' : due === date ? 'Today' : fmt(due);
    const taskTone = due => !due ? '' : due < date ? ' is-overdue' : due === date ? ' is-today' : '';
    const todayLabel = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    const iconClose = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg>`;
    const iconCalendar = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>`;
    const iconRole = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>`;
    const iconCheck = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.4 2.4 4.8-5.2"/></svg>`;
    const iconAudio = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>`;
    const iconArrow = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>`;
    dialog.setAttribute('aria-labelledby', 'checkinTitle');
    dialog.classList.add('compact-checkin');
    host.innerHTML = `<div class="checkin-inner">
      <header class="checkin-banner">
        <div class="checkin-header">
          <div class="checkin-title-group">
            <h2 id="checkinTitle">Daily check-in</h2>
            <p class="checkin-date">${esc(todayLabel)}</p>
          </div>
          <button type="button" class="icon-btn checkin-close" id="closeDaily" aria-label="Close check-in">${iconClose}</button>
        </div>
      </header>
      <div class="checkin-body">
        <dl class="checkin-facts">
          <div class="checkin-fact checkin-fact-meeting">
            <dt><span class="checkin-fact-ico" aria-hidden="true">${iconCalendar}</span>Next meeting</dt>
            <dd>${meeting ? `<strong>${esc(meeting.title)}</strong><span>${esc(fmt(meeting.date))}${meeting.time ? ' · ' + esc(meeting.time) : ''}</span>` : '<strong class="is-empty">No meeting scheduled</strong>'}</dd>
          </div>
          <div class="checkin-fact checkin-fact-role">
            <dt><span class="checkin-fact-ico" aria-hidden="true">${iconRole}</span>Your role</dt>
            <dd><strong class="${role && role !== 'None' ? '' : 'is-empty'}">${esc(role && role !== 'None' ? role : 'Not assigned')}</strong></dd>
          </div>
        </dl>
        <section class="checkin-tasks" aria-labelledby="checkinTasksTitle">
          <div class="checkin-task-heading">
            <h3 id="checkinTasksTitle">To-do</h3>
            ${tasks.length ? `<button type="button" class="link-btn" id="checkinViewTasks">View tasks${tasks.length > 3 ? ' (' + tasks.length + ')' : ''}</button>` : ''}
          </div>
          ${tasks.length
            ? `<ul>${tasks.slice(0, 3).map(task => `<li><span class="checkin-task-ring" aria-hidden="true"></span><span class="checkin-task-label">${esc(task.title)}</span>${task.due ? `<small class="checkin-task-due${taskTone(task.due)}">${esc(taskDate(task.due))}</small>` : ''}</li>`).join('')}</ul>`
            : `<div class="checkin-empty-tasks"><span class="checkin-empty-ico" aria-hidden="true">${iconCheck}</span><p>No pending tasks</p></div>`}
        </section>
        <div class="checkin-actions">
          <button type="button" class="button primary" id="goDailyRole"><span>${meeting ? 'Open briefing' : 'Open PBL Centre'}</span>${iconArrow}</button>
          <div class="checkin-secondary">
            <button type="button" class="button ghost" id="speakDailyBriefing">${iconAudio}<span>Hear briefing</span></button>
            <button type="button" class="button ghost" id="dismissDaily">Later</button>
          </div>
        </div>
      </div>
    </div>`;
    const dismiss = () => { db.settings.lastDailyBriefing = date; save(); dialog.close(); };
    $('#closeDaily').onclick = dismiss;
    $('#dismissDaily').onclick = dismiss;
    // Reuse the existing listening action; this change adds no new audio generation.
    $('#speakDailyBriefing').onclick = hearBriefing;
    $('#goDailyRole').onclick = meeting ? openBriefing : () => { dismiss(); page = 'pbl'; render(); };
    $('#checkinViewTasks')?.addEventListener('click', () => { dismiss(); page = 'daytodo'; render(); });
    $('#closeDaily').focus();
  }
  dailyBriefing = function () { originalBriefing(); compactBriefing(); };
  compactBriefing();
})();
