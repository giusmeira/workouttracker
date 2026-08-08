import { ArrowLeft, Download } from "lucide-react";
import { downloadTextFile, exportAllData, getHistory } from "../storage";

interface Props {
  onBack: () => void;
  onOpen: (sessionId: string) => void;
}

export default function History({ onBack, onOpen }: Props) {
  const history = getHistory();

  function handleExportAll() {
    const data = exportAllData();
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(`workout-tracker-backup-${stamp}.json`, data);
  }

  return (
    <div className="page">
      <div className="container">
        <div className="header-row">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button className="icon-btn" onClick={onBack} aria-label="Back">
              <ArrowLeft size={16} strokeWidth={2.5} />
            </button>
            <div>
              <div className="eyebrow">Workout Tracker</div>
              <h1 className="title">History</h1>
            </div>
          </div>
          <button className="icon-btn" onClick={handleExportAll} aria-label="Export all history">
            <Download size={16} strokeWidth={2.5} />
          </button>
        </div>

        {history.length === 0 ? (
          <div className="empty-state">No completed workouts yet.</div>
        ) : (
          <div className="list">
            {history.map((s) => {
              const totalSets = Object.values(s.log).reduce((a, sets) => a + sets.length, 0);
              const doneSets = Object.values(s.log).reduce((a, sets) => a + sets.filter((x) => x.done).length, 0);
              return (
                <div key={s.id} className="card card-clickable" onClick={() => onOpen(s.id)}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 700 }}>{s.templateName}</div>
                      <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                        {s.date} · {doneSets}/{totalSets} sets{s.completedAt ? "" : " · in progress"}
                      </div>
                    </div>
                    <span className="tag">{s.completedAt ? "Done" : "Draft"}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
