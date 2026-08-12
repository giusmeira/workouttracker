import { useEffect, useState } from "react";
import { ArrowLeft, Check, Download, RotateCcw } from "lucide-react";
import type { Difficulty, WorkoutLog, WorkoutSession as WorkoutSessionType, WorkoutTemplate } from "../types";
import {
  DEFAULT_WEIGHT_BUMP_KG,
  downloadTextFile,
  getActiveSession,
  getLastWeights,
  saveSessionToHistory,
  sessionToCSV,
  setActiveSession,
  setLastWeightsForTemplate,
} from "../storage";

interface Props {
  template: WorkoutTemplate;
  onExit: () => void;
}

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function emptyLog(template: WorkoutTemplate): WorkoutLog {
  const log: WorkoutLog = {};
  for (const ex of template.exercises) {
    log[ex.id] = Array.from({ length: ex.sets }, () => ({
      done: false,
      weight: "",
      reps: "",
      difficulty: null as Difficulty,
    }));
  }
  return log;
}

function applyLastWeights(log: WorkoutLog, saved: { [exerciseId: string]: string[] } | undefined): WorkoutLog {
  if (!saved) return log;
  const next: WorkoutLog = { ...log };
  for (const exId of Object.keys(next)) {
    const savedSets = saved[exId];
    if (!savedSets) continue;
    next[exId] = next[exId].map((s, i) =>
      s.weight === "" && savedSets[i] ? { ...s, weight: savedSets[i], autoWeight: true } : s
    );
  }
  return next;
}

function roundWeight(n: number): string {
  return String(Math.round(n * 10) / 10);
}

function buildFreshSession(template: WorkoutTemplate): WorkoutSessionType {
  const lastWeights = getLastWeights()[template.id];
  return {
    id: `session_${Date.now()}`,
    templateId: template.id,
    templateName: template.name,
    date: todayKey(),
    startedAt: new Date().toISOString(),
    completedAt: null,
    log: applyLastWeights(emptyLog(template), lastWeights),
  };
}

const DIFFICULTIES: { value: Exclude<Difficulty, null>; label: string }[] = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
];

export default function WorkoutSession({ template, onExit }: Props) {
  const [session, setSession] = useState<WorkoutSessionType>(() => {
    const draft = getActiveSession();
    if (draft && draft.templateId === template.id && !draft.completedAt) {
      // Merge onto a full skeleton in case the template's exercises changed
      // (added/removed) since this draft was saved.
      return { ...draft, log: { ...emptyLog(template), ...draft.log } };
    }
    return buildFreshSession(template);
  });
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (finished) return;
    const timeout = setTimeout(() => setActiveSession(session), 300);
    return () => clearTimeout(timeout);
  }, [session, finished]);

  const totalSets = template.exercises.reduce((a, ex) => a + ex.sets, 0);
  const doneSets = template.exercises.reduce((a, ex) => a + session.log[ex.id].filter((s) => s.done).length, 0);
  const pct = totalSets === 0 ? 0 : Math.round((doneSets / totalSets) * 100);

  function updateSet(exId: string, idx: number, patch: Partial<WorkoutLog[string][number]>) {
    setSession((prev) => {
      const sets = [...prev.log[exId]];
      const current = { ...sets[idx], ...patch };
      if (patch.weight !== undefined) current.autoWeight = false;
      sets[idx] = current;

      if (
        template.category === "strength" &&
        (patch.weight !== undefined || patch.difficulty !== undefined) &&
        idx + 1 < sets.length
      ) {
        const base = parseFloat(current.weight);
        if (current.weight !== "" && !Number.isNaN(base)) {
          const nextSet = sets[idx + 1];
          const canOverwrite = !nextSet.done && (nextSet.weight === "" || nextSet.autoWeight === true);
          if (canOverwrite) {
            const bumped = current.difficulty === "easy" ? base + DEFAULT_WEIGHT_BUMP_KG : base;
            sets[idx + 1] = { ...nextSet, weight: roundWeight(bumped), autoWeight: true };
          }
        }
      }

      return { ...prev, log: { ...prev.log, [exId]: sets } };
    });
  }

  function resetSession() {
    if (!window.confirm("Reset all progress for this session?")) return;
    setSession(buildFreshSession(template));
  }

  function finishWorkout() {
    const completed: WorkoutSessionType = { ...session, completedAt: new Date().toISOString() };
    saveSessionToHistory(completed);
    const weights: { [exerciseId: string]: string[] } = {};
    for (const ex of template.exercises) {
      weights[ex.id] = completed.log[ex.id].map((s) => s.weight || "");
    }
    setLastWeightsForTemplate(template.id, weights);
    setActiveSession(null);
    setSession(completed);
    setFinished(true);
  }

  function exportSession(format: "json" | "csv") {
    const stamp = session.date;
    if (format === "json") {
      downloadTextFile(`${template.id}-${stamp}.json`, JSON.stringify(session, null, 2));
    } else {
      const names: Record<string, string> = {};
      for (const ex of template.exercises) names[ex.id] = ex.name;
      downloadTextFile(`${template.id}-${stamp}.csv`, sessionToCSV(session, names, template.category), "text/csv");
    }
  }

  return (
    <div className="page">
      <div className="container">
        <div className="header-row">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button className="icon-btn" onClick={onExit} aria-label="Back">
              <ArrowLeft size={16} strokeWidth={2.5} />
            </button>
            <div>
              <div className="eyebrow">{template.eyebrow}</div>
              <h1 className="title">{template.name}</h1>
            </div>
          </div>
          {!finished && (
            <button className="icon-btn" onClick={resetSession} aria-label="Reset workout">
              <RotateCcw size={16} strokeWidth={2.5} />
            </button>
          )}
        </div>

        <div style={{ marginBottom: 20 }}>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
          <div className="progress-label">
            {doneSets} / {totalSets} SETS
          </div>
        </div>

        <div className="list">
          {template.exercises.map((ex, exIdx) => {
            const sets = session.log[ex.id];
            const exDone = sets.filter((s) => s.done).length;
            const complete = exDone === ex.sets;
            return (
              <div key={ex.id} className={`card${complete ? " card-complete" : ""}`}>
                <div style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 12 }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: "var(--accent)", paddingTop: 2 }}>
                    {String(exIdx + 1).padStart(2, "0")}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>{ex.name}</div>
                    <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                      {template.category === "cardio"
                        ? ex.sets > 1
                          ? `${ex.sets} × ${ex.reps}`
                          : ex.reps
                        : `${ex.sets} × ${ex.reps} · rest ${ex.rest}`}
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {sets.map((s, idx) => (
                    <div key={idx} style={{ borderTop: idx > 0 ? "1px solid var(--border)" : "none", paddingTop: idx > 0 ? 10 : 0 }}>
                      <div style={{ display: "grid", gridTemplateColumns: "48px 1fr 1fr 40px", gap: 6, alignItems: "center", marginBottom: 8 }}>
                        <div className="label" style={{ marginBottom: 0 }}>
                          SET {idx + 1}
                        </div>
                        <input
                          className="input"
                          type={template.category === "cardio" ? "text" : "number"}
                          inputMode="decimal"
                          placeholder={template.category === "cardio" ? "lvl/km" : "kg"}
                          value={s.weight}
                          onChange={(e) => updateSet(ex.id, idx, { weight: e.target.value })}
                          disabled={finished}
                        />
                        <input
                          className="input"
                          type="number"
                          inputMode="numeric"
                          placeholder={template.category === "cardio" ? "min" : "reps"}
                          value={s.reps}
                          onChange={(e) => updateSet(ex.id, idx, { reps: e.target.value })}
                          disabled={finished}
                        />
                        <button
                          className="icon-btn"
                          style={s.done ? { background: "var(--accent)", borderColor: "var(--accent)", color: "#15161a" } : undefined}
                          onClick={() => updateSet(ex.id, idx, { done: !s.done })}
                          aria-label={s.done ? "Mark set incomplete" : "Mark set complete"}
                          disabled={finished}
                        >
                          <Check size={16} strokeWidth={3} />
                        </button>
                      </div>
                      <div className="diff-row">
                        {DIFFICULTIES.map((d) => (
                          <button
                            key={d.value}
                            className={`diff-btn ${d.value}${s.difficulty === d.value ? " active" : ""}`}
                            onClick={() => updateSet(ex.id, idx, { difficulty: s.difficulty === d.value ? null : d.value })}
                            disabled={finished}
                          >
                            {d.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {!finished && pct === 100 && (
          <div className="banner banner-success">ALL SETS LOGGED — READY TO FINISH</div>
        )}

        {!finished && (
          <button className="btn btn-primary btn-block" style={{ marginTop: 18 }} onClick={finishWorkout}>
            Finish &amp; Save Workout
          </button>
        )}

        {finished && (
          <>
            <div className="banner banner-success" style={{ marginTop: 18 }}>
              WORKOUT SAVED — NICE WORK
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button className="btn btn-sm" style={{ flex: 1 }} onClick={() => exportSession("json")}>
                <Download size={13} strokeWidth={2.5} />
                Export JSON
              </button>
              <button className="btn btn-sm" style={{ flex: 1 }} onClick={() => exportSession("csv")}>
                <Download size={13} strokeWidth={2.5} />
                Export CSV
              </button>
            </div>
            <button className="btn btn-block" style={{ marginTop: 12 }} onClick={onExit}>
              Back to Home
            </button>
          </>
        )}
      </div>
    </div>
  );
}
