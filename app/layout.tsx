import type { Metadata } from 'next';
import './styles.css';
import InstallWorker from './install-worker';

const envName = process.env.APP_NAME?.trim();
const appTitle = envName && !/saint\s*alice/i.test(envName) ? envName : 'My Medical School';

export const metadata: Metadata = { title: appTitle };

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <script src="/saint-alice-cleanup.js" async />
      </head>
      <body>
        {children}
        <InstallWorker />
      </body>
    </html>
  );
}
