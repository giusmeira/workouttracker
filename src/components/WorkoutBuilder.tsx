import { useState } from "react";
import { Activity, ArrowDown, ArrowLeft, ArrowUp, Dumbbell, Trash2, Plus } from "lucide-react";
import type { ExerciseDef, WorkoutCategory, WorkoutTemplate } from "../types";
import { getTemplates, upsertTemplate } from "../storage";

interface Props {
  templateId: string | null;
  initialCategory: WorkoutCategory;
  onDone: () => void;
  onCancel: () => void;
}

function slugify(name: string) {
  return (
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "exercise"
  );
}

function newExercise(category: WorkoutCategory): ExerciseDef {
  return {
    id: `ex_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: "",
    sets: category === "cardio" ? 1 : 3,
    reps: category === "cardio" ? "10 min" : "10-12",
    rest: category === "cardio" ? "–" : "60s",
  };
}

export default function WorkoutBuilder({ templateId, initialCategory, onDone, onCancel }: Props) {
  const existing = templateId ? getTemplates().find((t) => t.id === templateId) : null;

  const [category, setCategory] = useState<WorkoutCategory>(existing?.category ?? initialCategory);
  const [name, setName] = useState(existing?.name ?? "");
  const [eyebrow, setEyebrow] = useState(existing?.eyebrow ?? "");
  const [exercises, setExercises] = useState<ExerciseDef[]>(existing?.exercises ?? [newExercise(initialCategory)]);
  const [error, setError] = useState("");

  function updateExercise(idx: number, patch: Partial<ExerciseDef>) {
    setExercises((prev) => prev.map((ex, i) => (i === idx ? { ...ex, ...patch } : ex)));
  }

  function removeExercise(idx: number) {
    setExercises((prev) => prev.filter((_, i) => i !== idx));
  }

  function moveExercise(idx: number, dir: -1 | 1) {
    setExercises((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  }

  function addExercise() {
    setExercises((prev) => [...prev, newExercise(category)]);
  }

  function handleSave() {
    if (!name.trim()) {
      setError("Give this workout a name.");
      return;
    }
    const cleanExercises = exercises
      .filter((ex) => ex.name.trim())
      .map((ex) => ({ ...ex, id: ex.id || slugify(ex.name) }));
    if (cleanExercises.length === 0) {
      setError("Add at least one exercise.");
      return;
    }
    const template: WorkoutTemplate = {
      id: existing?.id ?? `${slugify(name)}_${Date.now()}`,
      name: name.trim(),
      eyebrow: eyebrow.trim() || "Workout",
      category,
      exercises: cleanExercises,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    upsertTemplate(template);
    onDone();
  }

  return (
    <div className="page">
      <div className="container">
        <div className="header-row">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button className="icon-btn" onClick={onCancel} aria-label="Back">
              <ArrowLeft size={16} strokeWidth={2.5} />
            </button>
            <div>
              <div className="eyebrow">{existing ? "Edit Workout" : "New Workout"}</div>
              <h1 className="title">Define Your Session</h1>
            </div>
          </div>
        </div>

        <div className="tab-row">
          <button
            className={`tab-btn${category === "strength" ? " active" : ""}`}
            onClick={() => setCategory("strength")}
          >
            <Dumbbell size={13} strokeWidth={2.5} style={{ verticalAlign: -2, marginRight: 6 }} />
            Strength
          </button>
          <button className={`tab-btn${category === "cardio" ? " active" : ""}`} onClick={() => setCategory("cardio")}>
            <Activity size={13} strokeWidth={2.5} style={{ verticalAlign: -2, marginRight: 6 }} />
            Cardio
          </button>
        </div>

        <div className="card" style={{ marginBottom: 12 }}>
          <label className="label">Workout Name</label>
          <input
            className="input"
            placeholder="e.g. Push Day, Leg Day, Full Body"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{ marginBottom: 10 }}
          />
          <label className="label">Category / Tag (optional)</label>
          <input
            className="input"
            placeholder="e.g. Upper Body · Machines"
            value={eyebrow}
            onChange={(e) => setEyebrow(e.target.value)}
          />
        </div>

        <div className="list">
          {exercises.map((ex, idx) => (
            <div key={ex.id} className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <div className="eyebrow" style={{ marginBottom: 0 }}>
                  {category === "cardio" ? "Segment" : "Exercise"} {idx + 1}
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button className="icon-btn" onClick={() => moveExercise(idx, -1)} aria-label="Move up" disabled={idx === 0}>
                    <ArrowUp size={13} strokeWidth={2.5} />
                  </button>
                  <button
                    className="icon-btn"
                    onClick={() => moveExercise(idx, 1)}
                    aria-label="Move down"
                    disabled={idx === exercises.length - 1}
                  >
                    <ArrowDown size={13} strokeWidth={2.5} />
                  </button>
                  <button className="icon-btn" onClick={() => removeExercise(idx)} aria-label="Remove exercise">
                    <Trash2 size={13} strokeWidth={2.5} />
                  </button>
                </div>
              </div>
              <input
                className="input"
                placeholder={category === "cardio" ? "Segment name, e.g. Running (Treadmill)" : "Exercise name"}
                value={ex.name}
                onChange={(e) => updateExercise(idx, { name: e.target.value })}
                style={{ marginBottom: 8 }}
              />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                <div>
                  <label className="label">{category === "cardio" ? "Rounds" : "Sets"}</label>
                  <input
                    className="input"
                    type="number"
                    min={1}
                    value={ex.sets}
                    onChange={(e) => updateExercise(idx, { sets: Math.max(1, Number(e.target.value) || 1) })}
                  />
                </div>
                <div>
                  <label className="label">{category === "cardio" ? "Duration" : "Reps"}</label>
                  <input
                    className="input"
                    placeholder={category === "cardio" ? "10 min" : "10-12"}
                    value={ex.reps}
                    onChange={(e) => updateExercise(idx, { reps: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Rest</label>
                  <input
                    className="input"
                    placeholder={category === "cardio" ? "–" : "60s"}
                    value={ex.rest}
                    onChange={(e) => updateExercise(idx, { rest: e.target.value })}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <button className="btn btn-block" style={{ marginTop: 12 }} onClick={addExercise}>
          <Plus size={14} strokeWidth={2.5} />
          Add {category === "cardio" ? "Segment" : "Exercise"}
        </button>

        {error && <div className="banner banner-warn">{error}</div>}

        <button className="btn btn-primary btn-block" style={{ marginTop: 18 }} onClick={handleSave}>
          Save Workout
        </button>
      </div>
    </div>
  );
}
