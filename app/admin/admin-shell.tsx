'use client';

import {
  ArrowLeft,
  Bell,
  BookOpen,
  CalendarClock,
  Check,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Palette,
  Search,
  ShieldCheck,
  Sun,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { AdminShellContext } from '../../lib/admin-context';
import {
  PALETTE_LIST,
  PALETTES,
  applyPaletteToDocument,
  readStoredPalette,
  writeStoredPalette,
  type PaletteKey,
} from '../../lib/palettes';
import { logout } from '../actions';

const PALETTE_EVENT = 'mms-palette-change';

function subscribePalette(onStoreChange: () => void) {
  if (typeof window === 'undefined') return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === 'mms-palette' || (event.key && event.key.endsWith(':palette'))) {
      onStoreChange();
    }
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(PALETTE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(PALETTE_EVENT, onStoreChange);
  };
}

function getServerPalette(): PaletteKey {
  return 'pink';
}

const PRIMARY_NAV = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, badgeKey: null as null | 'users' | 'admins' | 'notices' | 'pendingUsers' },
  { href: '/admin/question-bank', label: 'Question Bank', icon: BookOpen, badgeKey: null },
  { href: '/admin/assessments', label: 'Live Assessments', icon: CalendarClock, badgeKey: null },
  { href: '/admin/users', label: 'Users', icon: Users, badgeKey: 'users' as const },
  { href: '/admin/roles', label: 'Roles & Permissions', icon: ShieldCheck, badgeKey: 'admins' as const },
  { href: '/admin/notifications', label: 'Notifications', icon: Bell, badgeKey: 'notices' as const },
];

const OPERATIONS_NAV = [
  { href: '/admin/roster', label: 'Student roster', icon: UserCheck },
  { href: '/admin/courses', label: 'Courses', icon: BookOpen },
  { href: '/admin/groups', label: 'PBL groups', icon: Users },
  { href: '/admin/schedule', label: 'Class publishing', icon: CalendarClock },
];

const QUICK_PAGES = [
  ...PRIMARY_NAV.map(i => ({ id: i.href, title: i.label, meta: 'Admin Console', href: i.href })),
  ...OPERATIONS_NAV.map(i => ({ id: i.href, title: i.label, meta: 'Academic Operations', href: i.href })),
];

export function AdminShell({
  context,
  children,
}: {
  context: AdminShellContext;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const isDashboard = pathname === '/admin';

  const paletteKey = useSyncExternalStore(subscribePalette, readStoredPalette, getServerPalette);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [opsOpen, setOpsOpen] = useState(true);
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [notifModalOpen, setNotifModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    applyPaletteToDocument(paletteKey);
  }, [paletteKey]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  useEffect(() => {
    const onDocClick = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setSearchFocused(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        setThemeModalOpen(false);
        setNotifModalOpen(false);
        setSearchFocused(false);
      }
    };
    const onResize = () => {
      if (!window.matchMedia('(max-width: 1024px)').matches) {
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const handleChoosePalette = (key: PaletteKey) => {
    writeStoredPalette(key);
    applyPaletteToDocument(key);
    window.dispatchEvent(new Event(PALETTE_EVENT));
  };

  const activePalette = PALETTES[paletteKey];
  const pendingBadgeCount = context.counts.pendingUsers;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return QUICK_PAGES.slice(0, 6);
    const pageHits = QUICK_PAGES.filter(
      p => p.title.toLowerCase().includes(q) || p.meta.toLowerCase().includes(q)
    );
    const dataHits = context.searchItems.filter(
      item => item.title.toLowerCase().includes(q) || item.meta.toLowerCase().includes(q)
    );
    return [...pageHits, ...dataHits].slice(0, 8);
  }, [searchQuery, context.searchItems]);

  const isActive = (href: string) => {
    if (href === '/admin') return pathname === '/admin';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const isMobileViewport = () =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 1024px)').matches;

  const toggleMenu = () => {
    if (isMobileViewport()) {
      setMobileOpen(prev => !prev);
    } else {
      setSidebarCollapsed(prev => !prev);
    }
  };

  const closeSidebarControl = () => {
    if (isMobileViewport()) {
      setMobileOpen(false);
    } else {
      setSidebarCollapsed(true);
    }
  };

  const closeMobileDrawer = () => setMobileOpen(false);

  return (
    <div
      className={`adm-layout${sidebarCollapsed ? ' is-collapsed' : ''}${isDashboard ? ' is-dashboard' : ''}`}
      data-admin-shell="true"
    >
      <a className="skip" href="#admin-main">Skip to content</a>

      {mobileOpen && (
        <div
          className="adm-backdrop"
          aria-hidden="true"
          onClick={closeMobileDrawer}
        />
      )}

      <aside
        id="adminSidebar"
        className={`adm-sidebar${mobileOpen ? ' is-open' : ''}`}
        aria-label="Admin Console navigation"
      >
        <div className="adm-brand">
          <Link href="/admin" className="adm-brand-title" onClick={closeMobileDrawer}>
            My Medical School
          </Link>
          <button
            type="button"
            className="adm-icon-btn adm-sidebar-close"
            onClick={closeSidebarControl}
            aria-label="Close navigation"
          >
            <X size={18} aria-hidden />
          </button>
        </div>

        <nav className="adm-nav" aria-label="Primary administration">
          <div className="adm-nav-group">
            {PRIMARY_NAV.map(item => {
              const Icon = item.icon;
              const active = isActive(item.href);
              const badgeVal =
                item.badgeKey === 'users'
                  ? context.counts.users
                  : item.badgeKey === 'admins'
                    ? context.counts.admins
                    : item.badgeKey === 'notices'
                      ? context.counts.notices + context.counts.pendingUsers
                      : 0;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`adm-nav-item${active ? ' is-active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={closeMobileDrawer}
                >
                  <Icon size={18} aria-hidden />
                  <span className="adm-nav-text">{item.label}</span>
                  {badgeVal > 0 && (
                    <span className={`adm-nav-count${item.href === '/admin/notifications' && pendingBadgeCount > 0 ? ' is-highlight' : ''}`}>
                      {badgeVal > 99 ? '99+' : badgeVal}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          <div className="adm-nav-divider" />

          <div className={`adm-nav-section${opsOpen ? ' is-open' : ''}`}>
            <button
              type="button"
              className="adm-group-toggle"
              onClick={() => setOpsOpen(prev => !prev)}
              aria-expanded={opsOpen}
            >
              <span>Academic operations</span>
              <ChevronRight size={14} className="adm-chevron" aria-hidden />
            </button>
            {opsOpen && (
              <div className="adm-nav-group">
                {OPERATIONS_NAV.map(item => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`adm-nav-item${active ? ' is-active' : ''}`}
                      aria-current={active ? 'page' : undefined}
                      onClick={closeMobileDrawer}
                    >
                      <Icon size={18} aria-hidden />
                      <span className="adm-nav-text">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </nav>

        <div className="adm-sidebar-foot">
          <Link href="/planner" prefetch={false} className="adm-nav-item" onClick={closeMobileDrawer}>
            <ArrowLeft size={18} aria-hidden />
            <span className="adm-nav-text">Student Workspace</span>
          </Link>
          <form action={logout}>
            <button type="submit" className="adm-nav-item adm-logout-btn">
              <LogOut size={18} aria-hidden />
              <span className="adm-nav-text">Sign out</span>
            </button>
          </form>
        </div>
      </aside>

      <div className="adm-main-wrap">
        <header className="adm-topbar">
          <div className="adm-top-left">
            <button
              type="button"
              className="adm-top-circle adm-menu-btn"
              onClick={toggleMenu}
              aria-label={mobileOpen ? 'Close menu' : 'Toggle menu'}
              aria-controls="adminSidebar"
              aria-expanded={mobileOpen || !sidebarCollapsed}
            >
              <Menu size={19} aria-hidden />
            </button>

            {isDashboard && (
              <div className="adm-search-wrap" ref={searchRef}>
                <label className="adm-search" htmlFor="adminTopSearch">
                  <Search size={17} aria-hidden />
                  <input
                    id="adminTopSearch"
                    type="search"
                    value={searchQuery}
                    onFocus={() => setSearchFocused(true)}
                    onChange={e => {
                      setSearchQuery(e.target.value);
                      setSearchFocused(true);
                    }}
                    placeholder="Search users, roles, notifications…"
                    autoComplete="off"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      className="adm-search-clear"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                    >
                      <X size={14} aria-hidden />
                    </button>
                  )}
                </label>

                {searchFocused && (
                  <div className="adm-search-results" role="listbox" aria-label="Search results">
                    {searchResults.length ? (
                      searchResults.map(hit => (
                        <button
                          key={hit.id}
                          type="button"
                          className="adm-search-hit"
                          onClick={() => {
                            setSearchFocused(false);
                            setSearchQuery('');
                            router.push(hit.href);
                          }}
                        >
                          <b>{hit.title}</b>
                          <small>{hit.meta}</small>
                        </button>
                      ))
                    ) : (
                      <p className="adm-search-empty">No matching users or pages found.</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="adm-top-right">
            <button
              type="button"
              className="adm-top-circle"
              onClick={() => setThemeModalOpen(true)}
              aria-label="Choose theme"
              aria-haspopup="dialog"
            >
              <Palette size={19} aria-hidden />
            </button>
            <button
              type="button"
              className="adm-top-circle adm-bell-btn"
              onClick={() => setNotifModalOpen(true)}
              aria-label={pendingBadgeCount ? `Notifications (${pendingBadgeCount} pending)` : 'Notifications'}
              aria-haspopup="dialog"
            >
              <Bell size={19} aria-hidden />
              {pendingBadgeCount > 0 && (
                <span className="adm-bell-badge">{pendingBadgeCount > 99 ? '99+' : pendingBadgeCount}</span>
              )}
            </button>
          </div>
        </header>

        <main id="admin-main" className="adm-content">
          {children}
        </main>
      </div>

      {/* Mobile bottom navigator matching workspace dock */}
      <nav className="adm-mobile-dock" aria-label="Admin navigation">
        <Link
          href="/admin"
          className={`adm-dock-item${isActive('/admin') ? ' is-active' : ''}`}
          aria-current={isActive('/admin') ? 'page' : undefined}
        >
          <LayoutDashboard size={19} aria-hidden />
          <small>Dashboard</small>
        </Link>
        <Link
          href="/admin/question-bank"
          className={`adm-dock-item${isActive('/admin/question-bank') ? ' is-active' : ''}`}
          aria-current={isActive('/admin/question-bank') ? 'page' : undefined}
        >
          <BookOpen size={19} aria-hidden />
          <small>Bank</small>
        </Link>
        <Link
          href="/admin/users"
          className={`adm-dock-item${isActive('/admin/users') ? ' is-active' : ''}`}
          aria-current={isActive('/admin/users') ? 'page' : undefined}
        >
          <Users size={19} aria-hidden />
          <small>Users</small>
        </Link>
        <Link
          href="/admin/roles"
          className={`adm-dock-item${isActive('/admin/roles') ? ' is-active' : ''}`}
          aria-current={isActive('/admin/roles') ? 'page' : undefined}
        >
          <ShieldCheck size={19} aria-hidden />
          <small>Roles</small>
        </Link>
        <button
          type="button"
          className={`adm-dock-item${mobileOpen ? ' is-active' : ''}`}
          onClick={() => setMobileOpen(prev => !prev)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-controls="adminSidebar"
          aria-expanded={mobileOpen}
        >
          <Menu size={19} aria-hidden />
          <small>Menu</small>
        </button>
      </nav>

      {/* Theme Picker Modal (exact match with workspace 8 themes) */}
      {themeModalOpen && (
        <div
          className="adm-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admThemeTitle"
          onClick={e => {
            if (e.target === e.currentTarget) setThemeModalOpen(false);
          }}
        >
          <div className="adm-theme-modal">
            <header className="adm-theme-banner">
              <div>
                <h2 id="admThemeTitle">Choose a theme</h2>
                <p>{activePalette.name} · {activePalette.mode === 'light' ? 'Light' : 'Dark'}</p>
              </div>
              <button
                type="button"
                className="adm-modal-close on-banner"
                onClick={() => setThemeModalOpen(false)}
                aria-label="Close themes"
              >
                <X size={18} aria-hidden />
              </button>
            </header>

            <div className="adm-theme-body">
              {(['light', 'dark'] as const).map(mode => (
                <fieldset key={mode} className="adm-palette-group">
                  <legend>
                    <span className="adm-legend-ico" aria-hidden>
                      {mode === 'light' ? <Sun size={14} /> : <Moon size={14} />}
                    </span>
                    {mode === 'light' ? 'Light themes' : 'Dark themes'}
                  </legend>
                  <div className="adm-palette-grid">
                    {PALETTE_LIST.filter(p => p.mode === mode).map(p => {
                      const selected = paletteKey === p.key;
                      return (
                        <button
                          key={p.key}
                          type="button"
                          className={`adm-palette-card${selected ? ' is-selected' : ''}`}
                          onClick={() => handleChoosePalette(p.key)}
                          aria-pressed={selected}
                        >
                          <span
                            className="adm-palette-preview"
                            style={{
                              background: p.bg,
                              borderColor: p.line,
                            }}
                            aria-hidden
                          >
                            <i className="adm-pp-pill" style={{ background: p.accent }} />
                            <i className="adm-pp-wide" style={{ background: `linear-gradient(125deg, ${p.word}, ${p.accent})` }} />
                            <i className="adm-pp-half" style={{ background: p.surface, borderColor: p.line }} />
                            <i className="adm-pp-half" style={{ background: p.soft, borderColor: p.line }} />
                          </span>
                          <span className="adm-palette-meta">
                            <span>{p.name}</span>
                            {selected && (
                              <span className="adm-palette-check" aria-hidden>
                                <Check size={12} strokeWidth={3} />
                              </span>
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              ))}
              <div className="adm-theme-foot">
                <button
                  type="button"
                  className="adm-btn-primary"
                  onClick={() => setThemeModalOpen(false)}
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Notifications Quick Modal */}
      {notifModalOpen && (
        <div
          className="adm-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admNotifTitle"
          onClick={e => {
            if (e.target === e.currentTarget) setNotifModalOpen(false);
          }}
        >
          <div className="adm-notif-modal">
            <div className="adm-notif-head">
              <div>
                <h2 id="admNotifTitle">Notifications</h2>
                <p>
                  {context.counts.pendingUsers
                    ? `${context.counts.pendingUsers} pending ${context.counts.pendingUsers === 1 ? 'approval' : 'approvals'}`
                    : 'All registrations reviewed'}
                  {' · '}
                  {context.counts.notices} active {context.counts.notices === 1 ? 'notice' : 'notices'}
                </p>
              </div>
              <button
                type="button"
                className="adm-modal-close"
                onClick={() => setNotifModalOpen(false)}
                aria-label="Close notifications"
              >
                <X size={18} aria-hidden />
              </button>
            </div>

            <div className="adm-notif-list">
              {context.alerts.length ? (
                context.alerts.map(alert => (
                  <button
                    key={alert.id}
                    type="button"
                    className={`adm-notif-row${alert.kind === 'pending_user' ? ' is-pending' : ''}`}
                    onClick={() => {
                      setNotifModalOpen(false);
                      router.push(alert.href);
                    }}
                  >
                    <span className="adm-notif-ico" aria-hidden>
                      {alert.kind === 'pending_user' ? <UserCheck size={17} /> : <Bell size={17} />}
                    </span>
                    <span className="adm-notif-copy">
                      <b>{alert.title}</b>
                      <small>{alert.meta}</small>
                    </span>
                    <ChevronRight size={15} className="adm-notif-arrow" aria-hidden />
                  </button>
                ))
              ) : (
                <div className="adm-notif-empty">
                  <b>All clear</b>
                  <p>No pending approvals or active notices right now.</p>
                </div>
              )}
            </div>

            <div className="adm-notif-foot">
              <Link
                href="/admin/notifications"
                className="adm-btn-primary adm-full-btn"
                onClick={() => setNotifModalOpen(false)}
              >
                Open Notifications Centre
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
