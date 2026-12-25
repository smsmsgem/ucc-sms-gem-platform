import { loadAdminShellContext } from '../../lib/admin-context';
import { AdminShell } from './admin-shell';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const context = await loadAdminShellContext();
  return <AdminShell context={context}>{children}</AdminShell>;
}
