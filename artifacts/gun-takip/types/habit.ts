export type HabitType = "reading" | "technical" | "worship" | "generic";

export type IconName =
  | "book-open"
  | "code"
  | "moon"
  | "check-circle"
  | "edit-3"
  | "feather"
  | "heart"
  | "activity"
  | "coffee"
  | "sun"
  | "droplet"
  | "star";

export interface Habit {
  id: string;
  title: string;
  type: HabitType;
  icon: IconName;
  color: string;
  createdAt: number;
  archived?: boolean;
}

export interface HabitEntry {
  done: boolean;
  durationMin?: number;
  pages?: number;
  content?: string;
  topic?: string;
  note?: string;
  loggedAt?: number;
}

export interface DailyPlan {
  date: string;
  habitIds: string[];
  entries: Record<string, HabitEntry>;
}

export interface AppState {
  habits: Habit[];
  plans: Record<string, DailyPlan>;
}
