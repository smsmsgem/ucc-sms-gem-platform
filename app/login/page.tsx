import Link from 'next/link';
import { connection } from 'next/server';
import { AccessForm } from '../forms';
import { registrationOpen } from '../../lib/enrollment';
import { AccessShell } from '../shell';

export default async function Login() {
  await connection();
  return <AccessShell>
    <h1>Sign in</h1>
    <AccessForm />
    {registrationOpen() && <p><Link href="/register">Create a student account</Link></p>}
    <Link href="/forgot-password">Forgot password?</Link>
  </AccessShell>;
}
