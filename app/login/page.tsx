import Link from 'next/link';
import { AccessForm } from '../forms';
import { AccessShell } from '../shell';

export default function Login() {
  return <AccessShell>
    <h1>Sign in</h1>
    <p className="muted">Use your index number to access your workspace.</p>
    <AccessForm />
    <Link href="/activate">Activate your student account</Link>
  </AccessShell>;
}
