import { ArrowLeft, Download, Trash2 } from "lucide-react";
import { deleteSessionFromHistory, downloadTextFile, getHistory, getTemplates, sessionToCSV } from "../storage";

interface Props {
  sessionId: string;
  onBack: () => void;
}

const DIFF_COLOR: Record<string, string> = {
  easy: "var(--easy)",
  medium: "var(--medium)",
  hard: "var(--hard)",
};

export default function HistoryDetail({ sessionId, onBack }: Props) {
  const session = getHistory().find((s) => s.id === sessionId);
  if (!session) {
    return (
      <div className="page">
        <div className="container">
          <div className="empty-state">Session not found.</div>
          <button className="btn btn-block" style={{ marginTop: 12 }} onClick={onBack}>
            Back
          </button>
        </div>
      </div>
    );
  }

  const template = getTemplates().find((t) => t.id === session.templateId);
  const category = template?.category ?? "strength";
  const exerciseNames: Record<string, string> = {};
  for (const exId of Object.keys(session.log)) {
    exerciseNames[exId] = template?.exercises.find((e) => e.id === exId)?.name ?? exId;
  }

  function handleExport(format: "json" | "csv") {
    if (!session) return;
    if (format === "json") {
      downloadTextFile(`${session.templateId}-${session.date}.json`, JSON.stringify(session, null, 2));
    } else {
      downloadTextFile(
        `${session.templateId}-${session.date}.csv`,
        sessionToCSV(session, exerciseNames, category),
        "text/csv"
      );
    }
  }

  function handleDelete() {
    if (!session) return;
    if (!window.confirm("Delete this workout record? This can't be undone.")) return;
    deleteSessionFromHistory(session.id);
    onBack();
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
              <div className="eyebrow">{session.date}</div>
              <h1 className="title">{session.templateName}</h1>
            </div>
          </div>
          <button className="icon-btn" onClick={handleDelete} aria-label="Delete session">
            <Trash2 size={16} strokeWidth={2.5} />
          </button>
        </div>

        <div className="list">
          {Object.entries(session.log).map(([exId, sets]) => (
            <div key={exId} className="card">
              <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>{exerciseNames[exId]}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {sets.map((s, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "48px 1fr 1fr 1fr",
                      gap: 6,
                      fontSize: 13,
                      alignItems: "center",
                    }}
                  >
                    <span style={{ color: "var(--muted)", fontSize: 11 }}>SET {idx + 1}</span>
                    <span>{s.weight ? (category === "cardio" ? s.weight : `${s.weight} kg`) : "—"}</span>
                    <span>{s.reps ? (category === "cardio" ? `${s.reps} min` : `${s.reps} reps`) : "—"}</span>
                    <span style={{ color: s.difficulty ? DIFF_COLOR[s.difficulty] : "var(--muted)", fontWeight: 700, textTransform: "capitalize" }}>
                      {s.difficulty ?? (s.done ? "done" : "—")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
          <button className="btn btn-sm" style={{ flex: 1 }} onClick={() => handleExport("json")}>
            <Download size={13} strokeWidth={2.5} />
            Export JSON
          </button>
          <button className="btn btn-sm" style={{ flex: 1 }} onClick={() => handleExport("csv")}>
            <Download size={13} strokeWidth={2.5} />
            Export CSV
          </button>
        </div>
      </div>
    </div>
  );
}
