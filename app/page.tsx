import { redirect } from 'next/navigation';
import { accountHome, currentAccount } from '../lib/session';

export default async function Home() {
  const account = await currentAccount();
  redirect(account ? accountHome(account) : '/login');
}
