import { redirect } from 'next/navigation';
import { currentAccount } from '../lib/session';

export default async function Home() {
  const account = await currentAccount();
  redirect(account?.role === 'student' ? '/dashboard' : account?.role === 'admin' ? '/admin/roster' : '/login');
}
