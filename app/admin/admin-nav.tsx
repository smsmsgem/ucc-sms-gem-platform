import Link from 'next/link';

const links = [
  ['/admin/roster', 'Roster'],
  ['/admin/courses', 'Courses'],
  ['/admin/groups', 'PBL groups'],
  ['/admin/schedule', 'Class publishing'],
] as const;

export function AdminNav({ active }: { active: (typeof links)[number][0] }) {
  return <nav className="admin-subnav" aria-label="Admin console sections">
    {links.map(([href, label]) => (
      <Link key={href} href={href} aria-current={active === href ? 'page' : undefined}>
        {label}
      </Link>
    ))}
  </nav>;
}
