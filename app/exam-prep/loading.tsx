import "./exam.css";

export default function ExamPrepLoading() {
  return (
    <div
      className="ex-route-loading"
      role="status"
      aria-busy="true"
      aria-label="Loading Exam Prep"
    >
      <aside className="app-load-sidebar" aria-hidden="true">
        <div className="app-skel app-load-brand" />
        <div className="app-skel app-load-nav" />
        <div className="app-skel app-load-nav" />
        <div className="app-skel app-load-nav is-short" />
        <div className="app-skel app-load-nav" />
        <div className="app-skel app-load-nav is-short" />
      </aside>

      <div className="app-load-main" aria-hidden="true">
        <div className="app-load-topbar">
          <div className="app-skel app-load-circle app-load-menu-only" />
          <div className="app-skel app-load-pill" />
          <div className="app-skel app-load-toggle" />
          <div className="app-load-top-right">
            <div className="app-skel app-load-circle" />
            <div className="app-skel app-load-circle" />
          </div>
        </div>

        <div className="ex-load-inner">
          <div className="ex-load-kpi-grid">
            <div className="app-skel ex-load-kpi" />
            <div className="app-skel ex-load-kpi" />
            <div className="app-skel ex-load-kpi" />
            <div className="app-skel ex-load-kpi" />
          </div>

          <div className="ex-load-head-row">
            <div className="app-skel ex-load-heading" />
            <div className="ex-load-head-pills">
              <div className="app-skel ex-load-chip" />
              <div className="app-skel ex-load-chip" />
            </div>
          </div>

          <div className="ex-load-grid">
            <div className="app-skel ex-load-folder" />
            <div className="app-skel ex-load-folder" />
            <div className="app-skel ex-load-folder" />
            <div className="app-skel ex-load-folder" />
            <div className="app-skel ex-load-folder" />
            <div className="app-skel ex-load-folder" />
          </div>
        </div>

        <div className="ex-load-dock" aria-hidden="true">
          <div className="app-skel ex-load-dock-pill" />
          <div className="app-skel ex-load-dock-pill" />
          <div className="app-skel ex-load-dock-pill" />
          <div className="app-skel ex-load-dock-pill" />
          <div className="app-skel ex-load-dock-pill" />
        </div>
      </div>
    </div>
  );
}
