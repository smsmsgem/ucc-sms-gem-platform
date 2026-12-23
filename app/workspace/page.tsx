import { BookOpen, CalendarDays, ChartNoAxesCombined, ChevronRight, ClipboardList } from 'lucide-react';
import Link from 'next/link';
import { requireApprovedAccount } from '../../lib/session';
import { toolUrl, workspaceGroups } from '../../lib/workspace';
import { Shell } from '../shell';

const icons = [CalendarDays, ClipboardList, BookOpen, ChartNoAxesCombined];

export default async function WorkspaceDirectory() {
  const account = await requireApprovedAccount();
  return <Shell role={account.role} workspacePage>
    <header className="workspace-banner">
      <p className="eyebrow">Academic planner</p>
      <h1>Your workspace</h1>
      <p>Plan the week, organize your learning, and keep track of your progress.</p>
    </header>
    <div className="workspace-catalog">
      {workspaceGroups.map((group, index) => {
        const Icon = icons[index];
        const extras = group.id === 'schedule' ? [{ title: 'Class schedule', slug: '', href: '/schedule' }]
          : group.id === 'pbl' ? [{ title: 'PBL field guide', slug: 'field-guide' }]
          : group.id === 'progress' ? [{ title: 'Progress overview', slug: 'progress' }] : [];
        return <section key={group.id} id={group.id} className="panel catalog-section">
          <div className="catalog-heading"><span className="catalog-icon"><Icon aria-hidden size={22} /></span><div>
            <h2>{group.name}</h2><p className="muted">{group.description}</p>
          </div></div>
          <ul aria-label={group.name}>
            {[...Object.entries(group.tools).map(([slug, tool]) => ({ slug, title: tool.title })), ...extras].map(item => (
              <li key={item.title}><Link href={'href' in item ? String(item.href) : toolUrl(item.slug)}>{item.title}<ChevronRight aria-hidden size={17} /></Link></li>
            ))}
          </ul>
        </section>;
      })}
      <section className="panel catalog-section" id="settings">
        <h2>Settings and backup</h2>
        <ul aria-label="Settings and backup">
          <li><Link href="/workspace/settings">Account settings<ChevronRight aria-hidden size={17} /></Link></li>
          <li><Link href="/workspace/backup">Backup and restore<ChevronRight aria-hidden size={17} /></Link></li>
        </ul>
      </section>
    </div>
  </Shell>;
}
