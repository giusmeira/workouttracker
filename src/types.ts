export type Difficulty = "easy" | "medium" | "hard" | null;

export type WorkoutCategory = "strength" | "cardio";

export interface ExerciseDef {
  id: string;
  name: string;
  sets: number;
  reps: string;
  rest: string;
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  eyebrow: string;
  category: WorkoutCategory;
  exercises: ExerciseDef[];
  createdAt: string;
}

export interface SetLog {
  done: boolean;
  weight: string;
  reps: string;
  difficulty: Difficulty;
  /** true if the weight value was auto-filled (carried forward / bumped) rather than typed by the user */
  autoWeight?: boolean;
}

export type ExerciseLog = SetLog[];

export interface WorkoutLog {
  [exerciseId: string]: ExerciseLog;
}

export interface WorkoutSession {
  id: string;
  templateId: string;
  templateName: string;
  date: string; // yyyy-mm-dd
  startedAt: string;
  completedAt: string | null;
  log: WorkoutLog;
}

export interface LastWeights {
  [templateId: string]: {
    [exerciseId: string]: string[];
  };
}
