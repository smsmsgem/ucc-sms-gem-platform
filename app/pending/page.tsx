import { redirect } from 'next/navigation';
import { accountHome, currentAccount } from '../../lib/session';
import { logout } from '../actions';
import { AccessShell } from '../shell';

export default async function Pending() {
  const account = await currentAccount();
  if (!account) redirect('/login');
  if (account.approval_status !== 'pending') redirect(accountHome(account));
  return <AccessShell>
    <h1>Registration pending</h1>
    <p>Your account is awaiting approval for {account.cohort_name}.</p>
    <form action={logout} className="fields"><button>Sign out</button></form>
  </AccessShell>;
}
