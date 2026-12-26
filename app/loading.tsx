export default function Loading() {
  return (
    <div className="app-route-loading" role="status" aria-busy="true" aria-label="Loading">
      <aside className="app-load-sidebar" aria-hidden="true">
        <div className="app-skel app-load-brand" />
        <div className="app-skel app-load-nav" />
        <div className="app-skel app-load-nav" />
        <div className="app-skel app-load-nav is-short" />
        <div className="app-skel app-load-nav" />
      </aside>
      <div className="app-load-main" aria-hidden="true">
        <div className="app-load-topbar">
          <div className="app-skel app-load-circle app-load-menu-only" />
          <div className="app-skel app-load-pill" />
          <div className="app-load-top-right">
            <div className="app-skel app-load-circle" />
            <div className="app-skel app-load-circle" />
          </div>
        </div>
        <div className="app-load-body">
          <div className="app-load-kpi-row">
            <div className="app-skel app-load-kpi" />
            <div className="app-skel app-load-kpi" />
            <div className="app-skel app-load-kpi" />
            <div className="app-skel app-load-kpi" />
          </div>
          <div className="app-skel app-load-banner" />
          <div className="app-load-cards">
            <div className="app-skel app-load-card" />
            <div className="app-skel app-load-card" />
            <div className="app-skel app-load-card" />
          </div>
        </div>
      </div>
    </div>
  );
}
