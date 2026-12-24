import Link from 'next/link';
import { AccessShell } from '../shell';

export default function PasswordHelp() {
  return <AccessShell>
    <h1>Forgot password?</h1>
    <p className="muted">Contact your class administrator for help recovering your account.</p>
    <Link href="/login">Back to sign in</Link>
  </AccessShell>;
}
