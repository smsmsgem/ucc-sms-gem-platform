import { BookOpen, LayoutDashboard, LogOut, Menu, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { canAccessAdmin, type Role } from '../lib/session';
import { logout } from './actions';

function Brand() {
  return <div className="brand"><span className="mark"><BookOpen aria-hidden size={21} /></span>{process.env.APP_NAME ?? 'UCC SMS GEM'}</div>;
}

export function AccessShell({ children }: { children: React.ReactNode }) {
  return <main className="access">
    <div className="access-brand"><Brand /><p>Academic workspace</p></div>
    <div className="access-content"><div className="panel access-panel">{children}</div></div>
  </main>;
}

function WorkspaceLinks({ consolePage, showConsole }: { consolePage: boolean; showConsole: boolean }) {
  return <>
    <Link aria-current={consolePage ? undefined : 'page'} href="/dashboard"><LayoutDashboard aria-hidden size={19} />Home</Link>
    {showConsole && <Link aria-current={consolePage ? 'page' : undefined} href="/admin/roster">
      <ShieldCheck aria-hidden size={19} />Admin Console
    </Link>}
  </>;
}

export function Shell({ role, consolePage = false, children }: {
  role: Role;
  consolePage?: boolean;
  children: React.ReactNode;
}) {
  const showConsole = canAccessAdmin(role);
  return <div className={consolePage ? 'shell admin' : 'shell'}>
    <a className="skip" href="#main">Skip to content</a>
    <aside className="sidebar">
      <Brand />
      <nav className="desktop-nav" aria-label="Workspace">
        <WorkspaceLinks consolePage={consolePage} showConsole={showConsole} />
      </nav>
      <details className="mobile-menu">
        <summary><Menu aria-hidden size={22} /><span className="sr-only">Menu</span></summary>
        <nav aria-label="Workspace">
          <WorkspaceLinks consolePage={consolePage} showConsole={showConsole} />
        </nav>
      </details>
      <form action={logout}><button className="logout"><LogOut aria-hidden size={17} />Sign out</button></form>
    </aside>
    <main id="main" className="workspace">{children}</main>
  </div>;
}
