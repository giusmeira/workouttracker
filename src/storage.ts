import type { LastWeights, WorkoutSession, WorkoutTemplate } from "./types";

const LS_TEMPLATES = "wt:templates";
const LS_HISTORY = "wt:history";
const LS_LAST_WEIGHTS = "wt:lastWeights";
const LS_ACTIVE_SESSION = "wt:activeSession";
const LS_SEEDED_IDS = "wt:seededDefaultIds";

export const WEIGHT_BUMP_MIN_KG = 2;
export const WEIGHT_BUMP_MAX_KG = 5;
export const DEFAULT_WEIGHT_BUMP_KG = 2.5;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

const SEED_TEMPLATES: WorkoutTemplate[] = [
  {
    id: "full-body-machines",
    name: "40-Min Session",
    eyebrow: "Full Body · Machines",
    createdAt: new Date().toISOString(),
    exercises: [
      { id: "leg_press", name: "Leg Press", sets: 3, reps: "10-12", rest: "60s" },
      { id: "hack_squat", name: "Hack Squat Machine", sets: 3, reps: "10-12", rest: "60s" },
      { id: "chest_press", name: "Chest Press Machine", sets: 3, reps: "10-12", rest: "60s" },
      { id: "seated_row", name: "Seated Row Machine", sets: 3, reps: "10-12", rest: "60s" },
      { id: "lat_pulldown", name: "Lat Pulldown", sets: 3, reps: "10-12", rest: "60s" },
      { id: "shoulder_press", name: "Shoulder Press Machine", sets: 3, reps: "10-12", rest: "60s" },
      { id: "leg_curl", name: "Seated Leg Curl", sets: 2, reps: "12-15", rest: "45s" },
      { id: "core", name: "Torso Rotation / Plank", sets: 2, reps: "12-15 or 30-45s", rest: "45s" },
    ],
  },
  {
    id: "push-day-machines",
    name: "Push Day",
    eyebrow: "Chest · Shoulders · Triceps",
    createdAt: new Date().toISOString(),
    exercises: [
      { id: "chest_press_push", name: "Chest Press Machine", sets: 3, reps: "10-12", rest: "60s" },
      { id: "incline_chest_press", name: "Incline Chest Press Machine", sets: 3, reps: "10-12", rest: "60s" },
      { id: "shoulder_press_push", name: "Shoulder Press Machine", sets: 3, reps: "10-12", rest: "60s" },
      { id: "pec_deck", name: "Pec Deck / Chest Fly", sets: 3, reps: "12-15", rest: "45s" },
      { id: "lateral_raise", name: "Lateral Raise Machine", sets: 2, reps: "12-15", rest: "45s" },
      { id: "triceps_pushdown", name: "Triceps Pushdown", sets: 3, reps: "12-15", rest: "45s" },
    ],
  },
  {
    id: "pull-day-machines",
    name: "Pull Day",
    eyebrow: "Back · Biceps",
    createdAt: new Date().toISOString(),
    exercises: [
      { id: "lat_pulldown_pull", name: "Lat Pulldown", sets: 3, reps: "10-12", rest: "60s" },
      { id: "seated_row_pull", name: "Seated Row Machine", sets: 3, reps: "10-12", rest: "60s" },
      { id: "assisted_pullup", name: "Assisted Pull-Up Machine", sets: 3, reps: "8-10", rest: "60s" },
      { id: "rear_delt_fly", name: "Rear Delt Fly Machine", sets: 2, reps: "12-15", rest: "45s" },
      { id: "bicep_curl_machine", name: "Bicep Curl Machine", sets: 3, reps: "12-15", rest: "45s" },
    ],
  },
  {
    id: "leg-day-machines",
    name: "Leg Day",
    eyebrow: "Quads · Hamstrings · Calves",
    createdAt: new Date().toISOString(),
    exercises: [
      { id: "leg_press_legs", name: "Leg Press", sets: 3, reps: "10-12", rest: "60s" },
      { id: "hack_squat_legs", name: "Hack Squat Machine", sets: 3, reps: "10-12", rest: "60s" },
      { id: "leg_extension", name: "Leg Extension", sets: 3, reps: "12-15", rest: "45s" },
      { id: "leg_curl_legs", name: "Seated Leg Curl", sets: 3, reps: "12-15", rest: "45s" },
      { id: "calf_raise", name: "Calf Raise Machine", sets: 3, reps: "15-20", rest: "45s" },
      { id: "core_legs", name: "Torso Rotation / Plank", sets: 2, reps: "12-15 or 30-45s", rest: "45s" },
    ],
  },
];

export function getTemplates(): WorkoutTemplate[] {
  const templates = read<WorkoutTemplate[]>(LS_TEMPLATES, []);
  const seededIds = new Set(read<string[]>(LS_SEEDED_IDS, []));
  const existingIds = new Set(templates.map((t) => t.id));

  let changed = false;
  for (const seed of SEED_TEMPLATES) {
    if (seededIds.has(seed.id)) continue;
    seededIds.add(seed.id);
    if (!existingIds.has(seed.id)) {
      templates.push(seed);
      existingIds.add(seed.id);
    }
    changed = true;
  }

  if (changed) {
    write(LS_TEMPLATES, templates);
    write(LS_SEEDED_IDS, [...seededIds]);
  }

  return templates;
}

export function saveTemplates(templates: WorkoutTemplate[]) {
  write(LS_TEMPLATES, templates);
}

export function upsertTemplate(template: WorkoutTemplate) {
  const templates = getTemplates();
  const idx = templates.findIndex((t) => t.id === template.id);
  if (idx === -1) templates.push(template);
  else templates[idx] = template;
  saveTemplates(templates);
}

export function deleteTemplate(id: string) {
  saveTemplates(getTemplates().filter((t) => t.id !== id));
}

export function getHistory(): WorkoutSession[] {
  return read<WorkoutSession[]>(LS_HISTORY, []);
}

export function saveSessionToHistory(session: WorkoutSession) {
  const history = getHistory();
  const idx = history.findIndex((s) => s.id === session.id);
  if (idx === -1) history.unshift(session);
  else history[idx] = session;
  write(LS_HISTORY, history);
}

export function deleteSessionFromHistory(id: string) {
  write(
    LS_HISTORY,
    getHistory().filter((s) => s.id !== id)
  );
}

export function getLastWeights(): LastWeights {
  return read<LastWeights>(LS_LAST_WEIGHTS, {});
}

export function setLastWeightsForTemplate(
  templateId: string,
  weights: { [exerciseId: string]: string[] }
) {
  const all = getLastWeights();
  all[templateId] = weights;
  write(LS_LAST_WEIGHTS, all);
}

export function getActiveSession(): WorkoutSession | null {
  return read<WorkoutSession | null>(LS_ACTIVE_SESSION, null);
}

export function setActiveSession(session: WorkoutSession | null) {
  if (session === null) localStorage.removeItem(LS_ACTIVE_SESSION);
  else write(LS_ACTIVE_SESSION, session);
}

export function exportAllData(): string {
  const payload = {
    exportedAt: new Date().toISOString(),
    templates: getTemplates(),
    history: getHistory(),
    lastWeights: getLastWeights(),
  };
  return JSON.stringify(payload, null, 2);
}

export function downloadTextFile(filename: string, contents: string, mime = "application/json") {
  const blob = new Blob([contents], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function importAllData(jsonText: string): { ok: boolean; error?: string } {
  try {
    const parsed = JSON.parse(jsonText);
    if (parsed.templates) write(LS_TEMPLATES, parsed.templates);
    if (parsed.history) write(LS_HISTORY, parsed.history);
    if (parsed.lastWeights) write(LS_LAST_WEIGHTS, parsed.lastWeights);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Invalid file" };
  }
}

export function sessionToCSV(session: WorkoutSession, exerciseNames: Record<string, string>): string {
  const rows = [["Exercise", "Set", "Weight (kg)", "Reps", "Difficulty", "Done"]];
  for (const [exId, sets] of Object.entries(session.log)) {
    sets.forEach((s, i) => {
      rows.push([
        exerciseNames[exId] ?? exId,
        String(i + 1),
        s.weight,
        s.reps,
        s.difficulty ?? "",
        s.done ? "yes" : "no",
      ]);
    });
  }
  return rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
}
