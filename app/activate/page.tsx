import Link from 'next/link';
import { AccessForm } from '../forms';
import { AccessShell } from '../shell';

export default function Activate() {
  return <AccessShell>
    <h1>Activate your account</h1>
    <p className="muted">Enter the activation code provided by your cohort administrator.</p>
    <AccessForm activation />
    <Link href="/login">Back to sign in</Link>
  </AccessShell>;
}
