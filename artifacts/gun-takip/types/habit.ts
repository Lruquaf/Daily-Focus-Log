export type FieldType =
  | "number"
  | "text"
  | "longText"
  | "checkbox"
  | "checklist"
  | "slider";

export type IconName =
  | "check-circle"
  | "book-open"
  | "book"
  | "bookmark"
  | "code"
  | "moon"
  | "sun"
  | "sunrise"
  | "sunset"
  | "edit-3"
  | "feather"
  | "heart"
  | "activity"
  | "coffee"
  | "droplet"
  | "star"
  | "target"
  | "headphones"
  | "monitor"
  | "dollar-sign"
  | "pen-tool"
  | "briefcase"
  | "smile"
  | "music"
  | "camera"
  | "wind"
  | "award"
  | "clock"
  | "calendar"
  | "message-circle"
  | "mic"
  | "globe"
  | "gift"
  | "home"
  | "map-pin"
  | "shopping-bag"
  | "watch"
  | "zap"
  | "thermometer"
  | "cloud"
  | "umbrella"
  | "compass";

export interface HabitField {
  id: string;
  label: string;
  type: FieldType;
  unit?: string;
  placeholder?: string;
  options?: string[];
  max?: number;
}

export type FieldValue = number | string | boolean | string[];

export interface Habit {
  id: string;
  title: string;
  icon: IconName;
  color: string;
  createdAt: number;
  fields: HabitField[];
  hasDailyNote?: boolean;
  archived?: boolean;
}

export interface HabitEntry {
  done: boolean;
  values?: Record<string, FieldValue>;
  note?: string;
  loggedAt?: number;
  // Legacy fields (kept for migration loading only)
  durationMin?: number;
  pages?: number;
  content?: string;
  topic?: string;
}

export interface DailyPlan {
  date: string;
  habitIds: string[];
  entries: Record<string, HabitEntry>;
  skipped?: boolean;
}

export interface AppState {
  habits: Habit[];
  plans: Record<string, DailyPlan>;
  habitOrder?: string[];
}

export interface ProfileMeta {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
}
