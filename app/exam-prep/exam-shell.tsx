"use client";

import {
  Activity,
  Award,
  BarChart3,
  Bell,
  Book,
  BookOpen,
  Calendar,
  CalendarClock,
  Check,
  CheckSquare,
  ChevronRight,
  Clock,
  Compass,
  Download,
  FileText,
  GraduationCap,
  Home,
  Info,
  Layers,
  LayoutGrid,
  LogOut,
  Menu,
  Palette,
  PenLine,
  Play,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sun,
  Target,
  User,
  Users,
  Wallet,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  applyPaletteToDocument,
  readStoredPalette,
  writeStoredPalette,
  type PaletteKey,
} from "../../lib/palettes";
import type { Role } from "../../lib/session";
import { logout } from "../actions";
import { ThemePickerModal } from "./theme-modal";

const PALETTE_EVENT = "mms-palette-change";

export type ExamNotification = {
  id: string;
  kind: "announcement" | "exam" | "assignment";
  title: string;
  meta: string;
  href: string;
};

function subscribePalette(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (
      event.key === "mms-palette" ||
      (event.key && event.key.endsWith(":palette"))
    ) {
      onStoreChange();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(PALETTE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(PALETTE_EVENT, onStoreChange);
  };
}

function getServerPalette(): PaletteKey {
  return "pink";
}

type NavEntry = {
  slug: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ size?: number; "aria-hidden"?: boolean }>;
  isNextLink?: boolean;
};

type NavSection = {
  id: string;
  label: string;
  collapsible: boolean;
  defaultOpen?: boolean;
  links: NavEntry[];
};

const SIDEBAR_SECTIONS: NavSection[] = [
  {
    id: "core",
    label: "Workspace",
    collapsible: false,
    links: [
      { slug: "dashboard", label: "Home", href: "/planner", icon: Home },
      { slug: "exam-prep", label: "Exam Prep", href: "/exam-prep", icon: GraduationCap, isNextLink: true },
      { slug: "live-assessments", label: "Live Assessments", href: "/live-assessments", icon: CalendarClock, isNextLink: true },
      { slug: "academicworld", label: "Academic World", href: "/planner?page=academicworld", icon: Compass },
      { slug: "academics", label: "My Timetable", href: "/planner?page=academics", icon: Calendar },
      { slug: "classes", label: "My Classes", href: "/planner?page=classes", icon: Clock },
      { slug: "daytodo", label: "My day to-do", href: "/planner?page=daytodo", icon: CheckSquare },
    ],
  },
  {
    id: "study",
    label: "Study & library",
    collapsible: true,
    defaultOpen: true,
    links: [
      { slug: "learning", label: "Learning Studio", href: "/planner?page=learning", icon: BookOpen },
      { slug: "revision", label: "Revision room", href: "/planner?page=revision", icon: RotateCcw },
      { slug: "questions", label: "Past questions", href: "/planner?page=questions", icon: FileText },
      { slug: "visualboard", label: "Visual Study Board", href: "/planner?page=visualboard", icon: LayoutGrid },
      { slug: "youtube", label: "Learning videos", href: "/planner?page=youtube", icon: Play },
      { slug: "notebook", label: "Class Notebook", href: "/planner?page=notebook", icon: PenLine },
      { slug: "library", label: "Academic Library", href: "/planner?page=library", icon: BookOpen },
      { slug: "subjects", label: "My Subjects", href: "/planner?page=subjects", icon: Book },
      { slug: "resources", label: "Modules & resources", href: "/planner?page=resources", icon: Layers },
      { slug: "study", label: "Study Together", href: "/planner?page=study", icon: Users },
    ],
  },
  {
    id: "pbl",
    label: "PBL Centre",
    collapsible: true,
    defaultOpen: false,
    links: [
      { slug: "pbl", label: "PBL Overview", href: "/planner?page=pbl", icon: Users },
      { slug: "cases", label: "PBL Case journals", href: "/planner?page=cases", icon: FileText },
      { slug: "calendar", label: "PBL timetable & roles", href: "/planner?page=calendar", icon: Calendar },
      { slug: "roletimetable", label: "Role schedule", href: "/planner?page=roletimetable", icon: Clock },
      { slug: "pblrotation", label: "Role rotation", href: "/planner?page=pblrotation", icon: RotateCcw },
      { slug: "secretary", label: "Secretary minutes", href: "/planner?page=secretary", icon: PenLine },
      { slug: "tasks", label: "Tasks & research", href: "/planner?page=tasks", icon: CheckSquare },
      { slug: "guide", label: "PBL field guide", href: "/planner?page=guide", icon: Info },
    ],
  },
  {
    id: "progress",
    label: "Progress & tracking",
    collapsible: true,
    defaultOpen: false,
    links: [
      { slug: "progress", label: "My Progress", href: "/planner?page=progress", icon: BarChart3 },
      { slug: "assignments", label: "Assignments & exams", href: "/planner?page=assignments", icon: Check },
      { slug: "examtracker", label: "Exam results & resits", href: "/planner?page=examtracker", icon: Award },
      { slug: "attendance", label: "Attendance tracker", href: "/planner?page=attendance", icon: Calendar },
      { slug: "countdown", label: "Revision countdown", href: "/planner?page=countdown", icon: Clock },
      { slug: "weaktopics", label: "Topics to strengthen", href: "/planner?page=weaktopics", icon: Target },
      { slug: "practicallog", label: "Practical skills log", href: "/planner?page=practicallog", icon: Activity },
      { slug: "performance", label: "Semester performance", href: "/planner?page=performance", icon: BarChart3 },
    ],
  },
  {
    id: "personal",
    label: "Personal planning",
    collapsible: true,
    defaultOpen: false,
    links: [
      { slug: "goals", label: "Academic Goals", href: "/planner?page=goals", icon: Award },
      { slug: "weekend", label: "Weekend review", href: "/planner?page=weekend", icon: Sun },
      { slug: "finance", label: "Personal finance", href: "/planner?page=finance", icon: Wallet },
    ],
  },
];

const MOBILE_DOCK_ITEMS: NavEntry[] = [
  { slug: "dashboard", label: "Home", href: "/planner", icon: Home },
  { slug: "academics", label: "Timetable", href: "/planner?page=academics", icon: Calendar },
  { slug: "learning", label: "Study", href: "/planner?page=learning", icon: BookOpen },
  { slug: "pbl", label: "PBL", href: "/planner?page=pbl", icon: Users },
  { slug: "exam-prep", label: "Exam Prep", href: "/exam-prep", icon: GraduationCap, isNextLink: true },
];

export function ExamShell({
  role,
  focusMode = false,
  heroGradient = false,
  currentSection = "exam-prep",
  notifications = [],
  headerControls,
  mobileHeaderExtra,
  children,
}: {
  role: Role;
  focusMode?: boolean;
  heroGradient?: boolean;
  currentSection?: "exam-prep" | "live-assessments";
  notifications?: ExamNotification[];
  headerControls?: React.ReactNode;
  mobileHeaderExtra?: React.ReactNode;
  children: React.ReactNode;
}) {
  const paletteKey = useSyncExternalStore(
    subscribePalette,
    readStoredPalette,
    getServerPalette,
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [notifModalOpen, setNotifModalOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    study: true,
    pbl: false,
    progress: false,
    personal: false,
  });

  const showAdmin = role === "admin" || role === "super_admin";
  const notifCount = notifications.length;

  useEffect(() => {
    applyPaletteToDocument(paletteKey);
  }, [paletteKey]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        setThemeModalOpen(false);
        setNotifModalOpen(false);
      }
    };
    const onResize = () => {
      if (!window.matchMedia("(max-width: 1024px)").matches) {
        setMobileOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const handleChoosePalette = (key: PaletteKey) => {
    writeStoredPalette(key);
    applyPaletteToDocument(key);
    window.dispatchEvent(new Event(PALETTE_EVENT));
  };

  if (focusMode) {
    return <div className="ex-focus-root">{children}</div>;
  }

  const isMobileViewport = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(max-width: 1024px)").matches;

  const toggleMenu = () => {
    if (isMobileViewport()) setMobileOpen((prev) => !prev);
    else setSidebarCollapsed((prev) => !prev);
  };

  const closeSidebarControl = () => {
    if (isMobileViewport()) setMobileOpen(false);
    else setSidebarCollapsed(true);
  };

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div
      className={`adm-layout ex-shell${heroGradient ? " is-dashboard ex-hub" : ""}${sidebarCollapsed ? " is-collapsed" : ""}`}
    >
      <a className="skip" href="#main">
        Skip to content
      </a>

      {mobileOpen && (
        <div
          className="adm-backdrop"
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        id="examSidebar"
        className={`adm-sidebar ex-synced-sidebar${mobileOpen ? " is-open" : ""}`}
        aria-label="Main navigation"
      >
        <div className="adm-brand">
          {/* The planner is an HTML route handler, not an App Router page. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            href="/planner"
            className="adm-brand-title"
            onClick={() => setMobileOpen(false)}
          >
            My Medical School
          </a>
          <button
            type="button"
            className="adm-icon-btn adm-sidebar-close"
            onClick={closeSidebarControl}
            aria-label="Close navigation"
          >
            <X size={18} aria-hidden />
          </button>
        </div>

        <nav className="adm-nav ex-synced-nav" aria-label="Main navigation">
          {SIDEBAR_SECTIONS.map((section) => {
            const isOpen = !section.collapsible || Boolean(openGroups[section.id]);
            return (
              <div
                key={section.id}
                className={`ex-sb-section${!section.collapsible ? " is-core" : ""}${isOpen ? " is-open" : ""}`}
              >
                {section.collapsible && (
                  <button
                    type="button"
                    className="adm-group-toggle"
                    onClick={() => toggleGroup(section.id)}
                    aria-expanded={isOpen}
                  >
                    <span>{section.label}</span>
                    <ChevronRight size={14} className="adm-chevron" aria-hidden />
                  </button>
                )}

                {isOpen && (
                  <div className="adm-nav-group">
                    {section.links.map((item) => {
                      const Icon = item.icon;
                      const isActive = item.slug === currentSection;
                      if (item.isNextLink) {
                        return (
                          <Link
                            key={item.slug}
                            href={item.href}
                            className={`adm-nav-item${isActive ? " is-active" : ""}`}
                            aria-current={isActive ? "page" : undefined}
                            onClick={() => setMobileOpen(false)}
                          >
                            <Icon size={18} aria-hidden />
                            <span className="adm-nav-text">{item.label}</span>
                          </Link>
                        );
                      }
                      return (
                        <a
                          key={item.slug}
                          href={item.href}
                          className="adm-nav-item"
                          onClick={() => setMobileOpen(false)}
                        >
                          <Icon size={18} aria-hidden />
                          <span className="adm-nav-text">{item.label}</span>
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="adm-sidebar-foot">
          <Link
            href="/planner?page=profile"
            prefetch={false}
            className="adm-nav-item"
            onClick={() => setMobileOpen(false)}
          >
            <User size={18} aria-hidden />
            <span className="adm-nav-text">Profile</span>
          </Link>
          <Link
            href="/planner?page=settings"
            prefetch={false}
            className="adm-nav-item"
            onClick={() => setMobileOpen(false)}
          >
            <Settings size={18} aria-hidden />
            <span className="adm-nav-text">Settings &amp; backup</span>
          </Link>
          <Link
            href="/planner?page=backup"
            prefetch={false}
            className="adm-nav-item"
            onClick={() => setMobileOpen(false)}
          >
            <Download size={18} aria-hidden />
            <span className="adm-nav-text">Backup &amp; restore</span>
          </Link>
          {showAdmin && (
            <Link
              href="/admin"
              className="adm-nav-item"
              onClick={() => setMobileOpen(false)}
            >
              <ShieldCheck size={18} aria-hidden />
              <span className="adm-nav-text">Admin Console</span>
            </Link>
          )}
          <form action={logout}>
            <button type="submit" className="adm-nav-item adm-logout-btn">
              <LogOut size={18} aria-hidden />
              <span className="adm-nav-text">Sign out</span>
            </button>
          </form>
        </div>
      </aside>

      <div className="adm-main-wrap">
        <header
          className={`adm-topbar ex-topbar${headerControls ? " has-controls" : ""}`}
        >
          <div className="ex-topbar-row">
            <div className="adm-top-left ex-top-left">
              <button
                type="button"
                className="adm-top-circle adm-menu-btn"
                onClick={toggleMenu}
                aria-label={mobileOpen ? "Close menu" : "Toggle menu"}
                aria-controls="examSidebar"
                aria-expanded={mobileOpen || !sidebarCollapsed}
              >
                <Menu size={19} aria-hidden />
              </button>
              {headerControls ? (
                <div className="ex-header-controls">{headerControls}</div>
              ) : (
                !heroGradient && (
                  <span className="ex-topbar-title">{currentSection === "live-assessments" ? "Live Assessments" : "Exam Prep"}</span>
                )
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
                aria-label={
                  notifCount
                    ? `Notifications (${notifCount} updates)`
                    : "Notifications"
                }
                aria-haspopup="dialog"
              >
                <Bell size={19} aria-hidden />
                {notifCount > 0 && (
                  <span className="adm-bell-badge">
                    {notifCount > 99 ? "99+" : notifCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {mobileHeaderExtra && (
            <div className="ex-topbar-mobile-extra">{mobileHeaderExtra}</div>
          )}
        </header>

        <main id="main" className="adm-content ex-main-content">
          {children}
        </main>
      </div>

      {/* Exact 5-button floating pill mobile dock synced with the Student App */}
      <nav className="ex-mobile-dock" aria-label="Mobile navigation">
        {MOBILE_DOCK_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.slug === currentSection;
          if (item.isNextLink) {
            return (
              <Link
                key={item.slug}
                href={item.href}
                className={`ex-dock-item${isActive ? " is-active" : ""}`}
                aria-current={isActive ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
              >
                <Icon size={20} aria-hidden />
                <small>{item.label}</small>
              </Link>
            );
          }
          return (
            <a
              key={item.slug}
              href={item.href}
              className="ex-dock-item"
              onClick={() => setMobileOpen(false)}
            >
              <Icon size={20} aria-hidden />
              <small>{item.label}</small>
            </a>
          );
        })}
      </nav>

      {/* Home-Synced Theme Picker Modal */}
      {themeModalOpen && (
        <ThemePickerModal
          titleId="exThemeTitle"
          paletteKey={paletteKey}
          onChoose={handleChoosePalette}
          onClose={() => setThemeModalOpen(false)}
        />
      )}

      {/* Notifications Modal (synced with Home & Admin Console) */}
      {notifModalOpen && (
        <div
          className="adm-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="exNotifTitle"
          onClick={(e) => {
            if (e.target === e.currentTarget) setNotifModalOpen(false);
          }}
        >
          <div className="adm-notif-modal">
            <div className="adm-notif-head">
              <div>
                <h2 id="exNotifTitle">Notifications</h2>
                <p>
                  {notifCount
                    ? `${notifCount} class ${notifCount === 1 ? "update" : "updates"}`
                    : "You are all caught up"}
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
              {notifications.length ? (
                notifications.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    prefetch={false}
                    className="adm-notif-row"
                    onClick={() => setNotifModalOpen(false)}
                  >
                    <span className="adm-notif-ico" aria-hidden>
                      {item.kind === "announcement" ? (
                        <Bell size={17} />
                      ) : (
                        <CalendarClock size={17} />
                      )}
                    </span>
                    <span className="adm-notif-copy">
                      <b>{item.title}</b>
                      <small>{item.meta}</small>
                    </span>
                    <ChevronRight size={15} className="adm-notif-arrow" aria-hidden />
                  </Link>
                ))
              ) : (
                <div className="adm-notif-empty">
                  <b>All clear</b>
                  <p>No class notices or upcoming deadlines right now.</p>
                </div>
              )}
            </div>

            <div className="adm-notif-foot">
              <Link
                href="/planner?page=assignments"
                prefetch={false}
                className="adm-btn-primary adm-full-btn"
                onClick={() => setNotifModalOpen(false)}
              >
                View Assignments &amp; Exams
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
