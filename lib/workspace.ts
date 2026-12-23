type Tool = {
  title: string;
  caption: string;
  item: string;
  date?: string;
  value?: string;
  link?: string;
  details?: string;
};

export const workspaceGroups = [
  { id: 'schedule', name: 'Schedule', description: 'Classes, deadlines, and upcoming events', tools: {
    timetable: { title: 'Timetable', caption: 'Plan your academic week and keep session details together.', item: 'Session', date: 'Session date', details: 'Time, venue, or preparation' },
    classes: { title: 'My classes', caption: 'Keep track of classes and the work you need for each one.', item: 'Class', date: 'Next class', details: 'Module, lecturer, or preparation' },
    assignments: { title: 'Assignments', caption: 'Record coursework and mark submissions complete.', item: 'Assignment', date: 'Due date', details: 'Requirements or submission instructions' },
    exams: { title: 'Exam timetable', caption: 'Keep exam dates and revision priorities in one place.', item: 'Exam', date: 'Exam date', details: 'Topics, format, or venue' },
    resits: { title: 'Exam results & resits', caption: 'Record results, plan resits, and capture the outcome.', item: 'Exam result', date: 'Resit or result date', value: 'Result or score', details: 'Module, assessment, or resit plan' },
    countdown: { title: 'Countdowns', caption: 'See how many days remain before important academic dates.', item: 'Milestone', date: 'Target date' },
  } },
  { id: 'pbl', name: 'PBL', description: 'Cases, meetings, roles, and research', tools: {
    cases: { title: 'Case journal', caption: 'Keep a personal record of your PBL cases.', item: 'Case', date: 'Start date', details: 'Opening problem, prior knowledge, or reflections' },
    workspace: { title: 'Case workspace', caption: 'Work through what you know, what you need to learn, and what you found.', item: 'Learning objective', details: 'Case, hypothesis, evidence, or unresolved question' },
    'pbl-calendar': { title: 'PBL calendar', caption: 'Plan PBL meetings, preparation, and follow-up.', item: 'Meeting', date: 'Meeting date', details: 'Case, time, or agenda' },
    'role-timetable': { title: 'Role timetable', caption: 'Keep a dated record of chair, secretary, and other meeting assignments.', item: 'Role assignment', date: 'Meeting date', details: 'Role, person, or case' },
    'role-rotation': { title: 'Role rotation', caption: 'Plan the order of roles across upcoming cases.', item: 'Rotation entry', date: 'Rotation date', details: 'Role, person, or handover notes' },
    minutes: { title: 'Secretary minutes', caption: 'Capture decisions and follow-up from your sessions.', item: 'Meeting record', date: 'Meeting date', details: 'Attendees, decisions, or actions' },
    research: { title: 'Research tasks', caption: 'Track questions to investigate and summarize what you find.', item: 'Research task', date: 'Target date', link: 'Source link', details: 'Findings or next step' },
  } },
  { id: 'learning', name: 'Learning', description: 'Study plans, subjects, and reference material', tools: {
    modules: { title: 'Modules', caption: 'Organize the modules you are taking.', item: 'Module', details: 'Code, outcomes, or key dates' },
    subjects: { title: 'Subjects', caption: 'Build a subject list and open any subject entry to read its details.', item: 'Subject', details: 'Topics, lecturer, or revision priorities' },
    notes: { title: 'Class notebook', caption: 'Capture lecture summaries and questions for later review.', item: 'Note', date: 'Class date', details: 'Note text' },
    library: { title: 'Academic library', caption: 'Save references to books, articles, and materials you can access.', item: 'Reference', link: 'Reference link', details: 'Author, edition, or reading notes' },
    resources: { title: 'Module resources', caption: 'Save useful websites and reading for each module.', item: 'Resource', link: 'Resource link', details: 'Module, source, or reason to revisit' },
    'study-guide': { title: 'Study guides', caption: 'Create checklists for what you need to know in each topic.', item: 'Study guide', details: 'Objectives, review prompts, or checklist' },
    'visual-board': { title: 'Visual board', caption: 'Collect topic cards with descriptions and links to diagrams you can access.', item: 'Topic card', link: 'Diagram link', details: 'Connections, labels, or summary' },
    'study-plans': { title: 'Study plans', caption: 'Plan study blocks and record where to pick up next.', item: 'Study block', date: 'Study date', details: 'Topic, time, or objective' },
    'study-together': { title: 'Study together', caption: 'Plan your participation in study sessions with classmates.', item: 'Study session', date: 'Session date', link: 'Meeting link', details: 'Topics, participants, or preparation' },
    revision: { title: 'Revision room', caption: 'Queue topics for review and mark them complete when ready.', item: 'Revision topic', date: 'Review date', details: 'Recall prompts or next steps' },
    questions: { title: 'Past questions', caption: 'Catalog questions and links to sources you’re allowed to use.', item: 'Question', link: 'Source link', details: 'Prompt, approach, or explanation' },
    'exam-prep': { title: 'Exam centre', caption: 'Plan practice and keep reflections from exam preparation.', item: 'Practice entry', date: 'Practice date', details: 'Format, topic, or reflection' },
    youtube: { title: 'Video learning', caption: 'Save lesson links and capture the main takeaways.', item: 'Lesson', link: 'Video link', details: 'Notes or time marker' },
    weekend: { title: 'Weekend review', caption: 'Reflect on the week and choose what to review next.', item: 'Review', date: 'Review date', details: 'What worked, what slipped, and next steps' },
  } },
  { id: 'progress', name: 'Progress', description: 'Goals, logs, and academic records', tools: {
    goals: { title: 'Academic goals', caption: 'Set concrete goals and track when you meet them.', item: 'Goal', date: 'Target date', details: 'Success criteria or next action' },
    'weak-topics': { title: 'Weak topics', caption: 'Record topics that need more attention and plan another review.', item: 'Topic', date: 'Review date', details: 'What needs practice' },
    attendance: { title: 'Attendance', caption: 'Keep a private record of attendance and missed sessions.', item: 'Attendance entry', date: 'Session date', details: 'Class and attendance status' },
    practicals: { title: 'Practical log', caption: 'Record skills practiced and reflections on each session.', item: 'Practical entry', date: 'Session date', details: 'Skill, supervision, or reflection' },
    performance: { title: 'Performance', caption: 'Track your results and follow-up actions.', item: 'Result', date: 'Result date', value: 'Result or score', details: 'Assessment, feedback, or next steps' },
    finance: { title: 'Academic finance', caption: 'Plan academic expenses and note when payments are due.', item: 'Expense', date: 'Payment date', value: 'Amount and currency', details: 'Category, payment status, or recurrence' },
  } },
] satisfies readonly { id: string; name: string; description: string; tools: Record<string, Tool> }[];

export const tools = new Map<string, Tool>(workspaceGroups.flatMap(group => Object.entries(group.tools)));

export function toolUrl(slug: string) {
  return '/workspace/' + slug;
}
