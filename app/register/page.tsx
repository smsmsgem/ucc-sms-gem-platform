import Link from 'next/link';
import { connection } from 'next/server';
import { registrationOpen } from '../../lib/enrollment';
import { RegistrationForm } from '../forms';
import { AccessShell } from '../shell';

export default async function Register() {
  await connection();
  const open = registrationOpen();
  return <AccessShell>
    <h1>Create a student account</h1>
    {open ? <RegistrationForm /> : <p>Student registration is currently closed.</p>}
    <Link href="/login">Back to sign in</Link>
  </AccessShell>;
}
