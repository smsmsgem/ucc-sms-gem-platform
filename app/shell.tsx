import { BookOpen, LayoutDashboard, LibraryBig, LogOut, Menu, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { canAccessAdmin, type Role } from '../lib/session';
import { logout } from './actions';

function Brand() {
  const envName = process.env.APP_NAME?.trim();
  const label = envName && !/saint\s*alice/i.test(envName) ? envName : 'My Medical School';
  return <div className="brand"><span className="mark"><BookOpen aria-hidden size={21} /></span>{label}</div>;
}

export function AccessShell({ children }: { children: React.ReactNode }) {
  return <main className="access">
    <div className="access-brand"><span className="access-emblem" aria-hidden>✳</span><p>My Medical School</p></div>
    <div className="access-content"><div className="panel access-panel">{children}</div></div>
  </main>;
}

function WorkspaceLinks({ consolePage, workspacePage, examPage, showConsole }: { consolePage: boolean; workspacePage: boolean; examPage: boolean; showConsole: boolean }) {
  return <>
    <Link aria-current={consolePage || workspacePage || examPage ? undefined : 'page'} href="/planner"><LayoutDashboard aria-hidden size={19} />Home</Link>
    <Link href="/exam-prep" aria-current={examPage ? 'page' : undefined}><BookOpen aria-hidden size={19} />Exam Prep</Link>
    <Link href="/workspace" aria-current={workspacePage ? 'page' : undefined}><LibraryBig aria-hidden size={19} />Workspace</Link>
    {showConsole && <Link aria-current={consolePage ? 'page' : undefined} href="/admin">
      <ShieldCheck aria-hidden size={19} />Admin Console
    </Link>}
  </>;
}

export function Shell({ role, consolePage = false, workspacePage = false, examPage = false, children }: {
  role: Role;
  consolePage?: boolean;
  workspacePage?: boolean;
  examPage?: boolean;
  children: React.ReactNode;
}) {
  const showConsole = canAccessAdmin(role);
  return <div className={consolePage ? 'shell admin' : examPage ? 'shell exam-workspace-shell' : 'shell'}>
    <a className="skip" href="#main">Skip to content</a>
    <aside className="sidebar">
      <Brand />
      <nav className="desktop-nav" aria-label="Workspace">
        <WorkspaceLinks consolePage={consolePage} workspacePage={workspacePage} examPage={examPage} showConsole={showConsole} />
      </nav>
      <details className="mobile-menu">
        <summary><Menu aria-hidden size={22} /><span className="sr-only">Menu</span></summary>
        <nav aria-label="Workspace">
          <WorkspaceLinks consolePage={consolePage} workspacePage={workspacePage} examPage={examPage} showConsole={showConsole} />
        </nav>
      </details>
      <form action={logout}><button className="logout"><LogOut aria-hidden size={17} />Sign out</button></form>
    </aside>
    <main id="main" className="workspace">{children}</main>
  </div>;
}
