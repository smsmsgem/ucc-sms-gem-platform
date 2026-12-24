import Link from 'next/link';
import { connection } from 'next/server';
import { demoLogin } from '../actions';
import { AccessForm } from '../forms';
import { registrationOpen } from '../../lib/enrollment';
import { AccessShell } from '../shell';

export default async function Login() {
  await connection();
  const isLocalDemo = !process.env.VERCEL && !process.env.DATABASE_URL;
  return <AccessShell>
    <h1>Sign in</h1>
    <AccessForm />
    {isLocalDemo && <div className="fields mt-5">
      <p className="muted text-sm">Local preview accounts (password: <code>Fictional classroom only!</code>)</p>
      <form action={demoLogin}>
        <input type="hidden" name="role" value="student" />
        <button type="submit" className="secondary">Enter as Demo Student (DEMO-PBL)</button>
      </form>
      <form action={demoLogin}>
        <input type="hidden" name="role" value="admin" />
        <button type="submit" className="secondary">Enter as Demo Admin (DEMO-ADMIN)</button>
      </form>
    </div>}
    {registrationOpen() && <p><Link href="/register">Create a student account</Link></p>}
    <Link href="/forgot-password">Forgot password?</Link>
  </AccessShell>;
}
