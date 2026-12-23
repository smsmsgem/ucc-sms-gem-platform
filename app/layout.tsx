import type { Metadata } from 'next';
import './styles.css';
import InstallWorker from './install-worker';

export const metadata: Metadata = { title: process.env.APP_NAME ?? 'Saint Alice' };

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}<InstallWorker /></body></html>;
}
