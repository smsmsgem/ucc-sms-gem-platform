import { BookOpen, LayoutDashboard, LogOut, Users } from 'lucide-react';
import Link from 'next/link';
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

export function Shell({ admin = false, children }: { admin?: boolean; children: React.ReactNode }) {
  const Icon = admin ? Users : LayoutDashboard;
  return <div className={admin ? 'shell admin' : 'shell'}>
    <a className="skip" href="#main">Skip to content</a>
    <aside className="sidebar">
      <Brand />
      <nav aria-label={admin ? 'Administration' : 'Student workspace'}>
        <Link aria-current="page" href={admin ? '/admin/roster' : '/dashboard'}><Icon aria-hidden size={19} />{admin ? 'Roster' : 'Home'}</Link>
      </nav>
      <form action={logout}><button className="logout"><LogOut aria-hidden size={17} />Sign out</button></form>
    </aside>
    <main id="main" className="workspace">{children}</main>
  </div>;
}
