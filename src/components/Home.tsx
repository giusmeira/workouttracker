import { useRef, useState } from "react";
import { Activity, Dumbbell, History as HistoryIcon, Pencil, Plus, Trash2, Upload, Download, X } from "lucide-react";
import type { WorkoutCategory, WorkoutSession, WorkoutTemplate } from "../types";
import { deleteTemplate, downloadTextFile, exportAllData, importAllData } from "../storage";

interface Props {
  templates: WorkoutTemplate[];
  draftSession: WorkoutSession | null;
  onStart: (templateId: string) => void;
  onResumeDraft: (templateId: string) => void;
  onDiscardDraft: () => void;
  onEdit: (templateId: string) => void;
  onNew: (category: WorkoutCategory) => void;
  onHistory: () => void;
  onTemplatesChanged: () => void;
}

function cardioSummary(t: WorkoutTemplate): string {
  const totalMinutes = t.exercises.reduce((a, ex) => {
    const match = ex.reps.match(/\d+/);
    return a + (match ? parseInt(match[0], 10) : 0);
  }, 0);
  return `${t.exercises.length} segment${t.exercises.length === 1 ? "" : "s"} · ~${totalMinutes} min`;
}

function strengthSummary(t: WorkoutTemplate): string {
  return `${t.exercises.length} exercise${t.exercises.length === 1 ? "" : "s"} · ${t.exercises.reduce(
    (a, ex) => a + ex.sets,
    0
  )} sets`;
}

export default function Home({
  templates,
  draftSession,
  onStart,
  onResumeDraft,
  onDiscardDraft,
  onEdit,
  onNew,
  onHistory,
  onTemplatesChanged,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<WorkoutCategory>("strength");

  const visibleTemplates = templates.filter((t) => t.category === tab);
  const draftTemplate = draftSession ? templates.find((t) => t.id === draftSession.templateId) : undefined;
  const draftDoneSets = draftSession
    ? Object.values(draftSession.log).reduce((a, sets) => a + sets.filter((s) => s.done).length, 0)
    : 0;
  const draftTotalSets = draftSession
    ? draftTemplate
      ? draftTemplate.exercises.reduce((a, ex) => a + ex.sets, 0)
      : Object.values(draftSession.log).reduce((a, sets) => a + sets.length, 0)
    : 0;

  function handleDiscardDraft() {
    if (!window.confirm("Discard this in-progress workout? Anything logged so far will be lost.")) return;
    onDiscardDraft();
  }

  function handleDelete(id: string, name: string) {
    if (!window.confirm(`Delete workout "${name}"? This won't delete past history.`)) return;
    deleteTemplate(id);
    onTemplatesChanged();
  }

  function handleExport() {
    const data = exportAllData();
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(`workout-tracker-backup-${stamp}.json`, data);
  }

  function handleImportClick() {
    fileInputRef.current?.click();
  }

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const text = await file.text();
    const result = importAllData(text);
    if (result.ok) {
      onTemplatesChanged();
      window.alert("Backup imported.");
    } else {
      window.alert(`Import failed: ${result.error}`);
    }
  }

  return (
    <div className="page">
      <div className="container">
        <div className="header-row">
          <div>
            <div className="eyebrow">Workout Tracker</div>
            <h1 className="title">Your Workouts</h1>
          </div>
          <button className="icon-btn" onClick={onHistory} aria-label="History">
            <HistoryIcon size={16} strokeWidth={2.5} />
          </button>
        </div>

        {draftSession && (
          <div className="card" style={{ marginBottom: 14, borderColor: "var(--accent)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
              <div>
                <div className="eyebrow">In Progress</div>
                <div style={{ fontSize: 16, fontWeight: 700 }}>{draftTemplate?.name ?? draftSession.templateName}</div>
                <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
                  {draftDoneSets}/{draftTotalSets} sets logged · {draftSession.date}
                </div>
              </div>
              <button className="icon-btn" onClick={handleDiscardDraft} aria-label="Discard in-progress workout">
                <X size={14} strokeWidth={2.5} />
              </button>
            </div>
            <button
              className="btn btn-primary btn-block"
              style={{ marginTop: 12 }}
              onClick={() => onResumeDraft(draftSession.templateId)}
            >
              Resume Workout
            </button>
          </div>
        )}

        <div className="tab-row">
          <button className={`tab-btn${tab === "strength" ? " active" : ""}`} onClick={() => setTab("strength")}>
            <Dumbbell size={13} strokeWidth={2.5} style={{ verticalAlign: -2, marginRight: 6 }} />
            Strength
          </button>
          <button className={`tab-btn${tab === "cardio" ? " active" : ""}`} onClick={() => setTab("cardio")}>
            <Activity size={13} strokeWidth={2.5} style={{ verticalAlign: -2, marginRight: 6 }} />
            Cardio
          </button>
        </div>

        {visibleTemplates.length === 0 ? (
          <div className="empty-state">
            No {tab} workouts yet. Create one to get started.
          </div>
        ) : (
          <div className="list">
            {visibleTemplates.map((t) => (
              <div key={t.id} className="card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                  <div style={{ flex: 1 }} className="card-clickable" onClick={() => onStart(t.id)}>
                    <div className="eyebrow">{t.eyebrow || "Workout"}</div>
                    <div style={{ fontSize: 16, fontWeight: 700 }}>{t.name}</div>
                    <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
                      {t.category === "cardio" ? cardioSummary(t) : strengthSummary(t)}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button className="icon-btn" onClick={() => onEdit(t.id)} aria-label="Edit workout">
                      <Pencil size={14} strokeWidth={2.5} />
                    </button>
                    <button className="icon-btn" onClick={() => handleDelete(t.id, t.name)} aria-label="Delete workout">
                      <Trash2 size={14} strokeWidth={2.5} />
                    </button>
                  </div>
                </div>
                <button
                  className="btn btn-primary btn-block"
                  style={{ marginTop: 12 }}
                  onClick={() => onStart(t.id)}
                >
                  {t.category === "cardio" ? (
                    <Activity size={14} strokeWidth={2.5} />
                  ) : (
                    <Dumbbell size={14} strokeWidth={2.5} />
                  )}
                  Start Workout
                </button>
              </div>
            ))}
          </div>
        )}

        <button className="btn btn-block" style={{ marginTop: 14 }} onClick={() => onNew(tab)}>
          <Plus size={14} strokeWidth={2.5} />
          New {tab === "cardio" ? "Cardio" : "Strength"} Workout
        </button>

        <div style={{ display: "flex", gap: 8, marginTop: 24 }}>
          <button className="btn btn-sm" style={{ flex: 1 }} onClick={handleExport}>
            <Download size={13} strokeWidth={2.5} />
            Export Backup
          </button>
          <button className="btn btn-sm" style={{ flex: 1 }} onClick={handleImportClick}>
            <Upload size={13} strokeWidth={2.5} />
            Import Backup
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            style={{ display: "none" }}
            onChange={handleImportFile}
          />
        </div>
      </div>
    </div>
  );
}
