'use client';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="workspace"><h1>Workspace unavailable</h1><p>Try again in a moment.</p><button onClick={reset}>Try again</button></main>;
}
