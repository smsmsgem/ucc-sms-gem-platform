import "./exam.css";

export default function ExamPrepLoading() {
  return (
    <div className="ex-route-loading" aria-busy="true" aria-label="Loading Exam Prep">
      <div className="ex-load-inner">
        <div className="ex-load-hero" />
        <div className="ex-load-grid">
          <div className="ex-load-card" />
          <div className="ex-load-card" />
          <div className="ex-load-card" />
        </div>
      </div>
    </div>
  );
}
