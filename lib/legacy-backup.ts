import { z } from 'zod';

const file = z.object({
  format: z.literal('ucc-sms-backup'),
  version: z.literal(2),
  data: z.record(z.string(),z.unknown()),
  libraryFiles: z.array(z.unknown()).optional(),
});
const dates = z.iso.date();
const mapping: Record<string,string> = {
  cases:'cases', events:'pbl-calendar', timetable:'timetable', minutes:'minutes',
  notebook:'notes', assignmentItems:'assignments', academicEvents:'timetable',
  academicGoals:'goals', academicExpenses:'finance', recurringPayments:'finance',
  examSchedule:'exams', examRecords:'resits', examHints:'exam-prep',
  pastQuestions:'questions', myBooks:'library', studyGuides:'study-guide',
  studyPlans:'study-plans', studySessions:'study-plans', reviews:'revision',
  attendanceRecords:'attendance', practicalSkills:'practicals', weakTopics:'weak-topics',
  weekendReviews:'weekend', weekendVideos:'youtube', savedYouTubers:'youtube',
  weeklyClassPlans:'classes', weeklyGroupPlans:'pbl-calendar',
};
const known = new Set([...Object.keys(mapping),'tasks','dayTodos','subjects','modules']);

function plain(value: unknown) {
  return typeof value==='string' ? value.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim() : '';
}

export function legacyPreview(input: unknown) {
  const checked = file.safeParse(input);
  if (!checked.success) return undefined;
  const { data, libraryFiles } = checked.data;
  let skipped = 0;
  let excluded = 0;
  const record = (value: unknown) => value && typeof value==='object' && !Array.isArray(value)
    ? value as Record<string,unknown> : undefined;
  const list = (key:string) => {
    const rows = data[key];
    return Array.isArray(rows) ? rows : [];
  };
  const tasks = ['tasks','dayTodos'].flatMap(key => list(key).flatMap(value => {
    const row = record(value);
    const text = plain(row?.title ?? row?.text ?? row?.name ?? value).slice(0,160);
    if (!text) { skipped++; return []; }
    return [{ title:text, completed:row?.done===true || row?.completed===true }];
  }));
  const entries = [...Object.entries(mapping), ['subjects','subjects'], ['modules','modules']].flatMap(([key,tool]) =>
    list(key).flatMap(value => {
      const row = record(value);
      const text = plain(row?.title ?? row?.name ?? row?.topic ?? row?.subject ?? row?.course ?? value).slice(0,160);
      if (!text) { skipped++;return []; }
      const maybeDate = row?.date ?? row?.due ?? row?.nextDate ?? row?.examDate ?? row?.startDate;
      const day = dates.safeParse(maybeDate);
      const entryValue = row?.score ?? row?.amount ?? row?.grade;
      const note = [row?.notes,row?.body,row?.content,row?.summary,row?.location,row?.time,row?.status,plain(row?.description)]
        .map(plain).filter(Boolean).join('\n').slice(0,6000);
      const rawUrl = plain(row?.url ?? row?.link).slice(0,1000);
      const url = z.url({ protocol:/^https?$/ }).safeParse(rawUrl);
      return [{ tool,title:text,event_date:day.success ? day.data : null,details:note,
        entry_value: typeof entryValue==='number' || typeof entryValue==='string' ? String(entryValue).slice(0,120) : '',
        url:url.success ? url.data : '',completed:row?.done===true || row?.completed===true }];
    })
  );
  for (const [key,value] of Object.entries(data)) if (!known.has(key) && Array.isArray(value)) excluded += value.length;
  return {
    document: { format:'ucc-gem-workspace', version:1, entries,tasks },
    skipped, excluded, attachments:libraryFiles?.length ?? 0,
  };
}
