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
    dialog.setAttribute('aria-labelledby', 'checkinTitle');
    dialog.classList.add('compact-checkin');
    host.innerHTML = `<div class="checkin-inner">
      <header class="checkin-header"><h2 id="checkinTitle">Daily check-in</h2><button type="button" class="icon-btn" id="closeDaily" aria-label="Close check-in">×</button></header>
      <dl class="checkin-facts">
        <div><dt>Next meeting</dt><dd>${meeting ? `<strong>${esc(meeting.title)}</strong><span>${esc(fmt(meeting.date))}${meeting.time ? ' · ' + esc(meeting.time) : ''}</span>` : '<strong>No meeting scheduled</strong>'}</dd></div>
        <div><dt>Your role</dt><dd><strong>${esc(role && role !== 'None' ? role : 'Not assigned')}</strong></dd></div>
      </dl>
      <section class="checkin-tasks" aria-labelledby="checkinTasksTitle"><div class="checkin-task-heading"><h3 id="checkinTasksTitle">To-do</h3>${tasks.length ? `<button type="button" class="link-btn" id="checkinViewTasks">View tasks${tasks.length > 3 ? ' (' + tasks.length + ')' : ''}</button>` : ''}</div>
      ${tasks.length ? `<ul>${tasks.slice(0, 3).map(task => `<li><span>${esc(task.title)}</span>${task.due ? `<small>${esc(taskDate(task.due))}</small>` : ''}</li>`).join('')}</ul>` : '<p>No pending tasks</p>'}</section>
      <div class="checkin-actions"><button type="button" class="button primary" id="goDailyRole">${meeting ? 'Open briefing' : 'Open PBL Centre'}</button><div><button type="button" class="button ghost" id="speakDailyBriefing">Hear briefing</button><button type="button" class="button ghost" id="dismissDaily">Later</button></div></div>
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
