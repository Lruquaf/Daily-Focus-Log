import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { todayKey } from "@/lib/date";
import type {
  AppState,
  DailyPlan,
  FieldType,
  Habit,
  HabitEntry,
  HabitField,
  IconName,
  ProfileMeta,
} from "@/types/habit";

// Legacy key (read-only for migration)
const V1_KEY = "@gun-takip/state-v1";
// V2 profile storage
const V2_INDEX_KEY = "@gun-takip/v2/index";
const V2_PROFILE_KEY = (id: string) => `@gun-takip/v2/profile/${id}`;

interface V2Index {
  activeId: string;
  profiles: ProfileMeta[];
}

export interface HabitTemplate {
  key: string;
  label: string;
  icon: IconName;
  color: string;
  title?: string;
  fields: Omit<HabitField, "id">[];
  hasDailyNote?: boolean;
}

export const HABIT_TEMPLATES: HabitTemplate[] = [
  // ── Genel ──────────────────────────────────────────────────────────────────
  {
    key: "blank",
    label: "Boş şablon",
    icon: "check-circle",
    color: "#475569",
    fields: [],
    hasDailyNote: true,
  },
  {
    key: "morning",
    label: "Sabah rutini",
    icon: "sunrise",
    color: "#D97706",
    title: "Sabah rutini",
    fields: [
      {
        label: "Yapılanlar",
        type: "checklist",
        options: ["Sabah namazı", "Kur'an / zikir", "Egzersiz", "Kahvaltı", "Günü planla"],
      },
    ],
    hasDailyNote: true,
  },
  {
    key: "evening",
    label: "Akşam rutini",
    icon: "sunset",
    color: "#7C3AED",
    title: "Akşam rutini",
    fields: [
      {
        label: "Yapılanlar",
        type: "checklist",
        options: ["Gün özeti yaz", "Yarını planla", "Okuma", "Yatsı namazı", "Erken yat"],
      },
      { label: "Genel his", type: "slider", max: 5 },
    ],
    hasDailyNote: true,
  },
  {
    key: "journal",
    label: "Günlük tutma",
    icon: "edit-3",
    color: "#0D9488",
    title: "Günlük",
    fields: [
      { label: "Bugünün özeti", type: "longText", placeholder: "Bugün ne yaşadın, ne hissettin?" },
      { label: "Şükranlar", type: "longText", placeholder: "3 şükranını yaz…" },
      { label: "Yarınki hedef", type: "text", placeholder: "En önemli 1 görev" },
    ],
    hasDailyNote: false,
  },
  {
    key: "gratitude",
    label: "Şükür listesi",
    icon: "smile",
    color: "#F59E0B",
    title: "Şükür listesi",
    fields: [
      { label: "Şükürler", type: "longText", placeholder: "Bugün şükrettiğin şeyler…" },
      { label: "Ruh hali", type: "slider", max: 5 },
    ],
    hasDailyNote: false,
  },
  // ── Dini / Manevi ──────────────────────────────────────────────────────────
  {
    key: "prayer",
    label: "Namaz",
    icon: "moon",
    color: "#0F766E",
    title: "Namaz",
    fields: [
      {
        label: "Vakitler",
        type: "checklist",
        options: ["Sabah", "Öğle", "İkindi", "Akşam", "Yatsı"],
      },
      { label: "Sünnetler", type: "checkbox" },
      { label: "Tesbihat", type: "checkbox" },
      { label: "Huşu", type: "slider", max: 5 },
    ],
    hasDailyNote: true,
  },
  {
    key: "quran",
    label: "Kur'an okuma",
    icon: "book",
    color: "#92400E",
    title: "Kur'an okuma",
    fields: [
      { label: "Sayfa", type: "number", unit: "sayfa", placeholder: "5" },
      { label: "Süre", type: "number", unit: "dk", placeholder: "20" },
      { label: "Ezber çalıştın mı?", type: "checkbox" },
      { label: "Tilavet kalitesi", type: "slider", max: 5 },
    ],
    hasDailyNote: true,
  },
  {
    key: "dhikr",
    label: "Dua & Zikir",
    icon: "star",
    color: "#BE185D",
    title: "Dua & Zikir",
    fields: [
      { label: "Sabah ezkarları", type: "checkbox" },
      { label: "Akşam ezkarları", type: "checkbox" },
      { label: "Salavat", type: "checkbox" },
      { label: "Zikir", type: "number", unit: "kez", placeholder: "100" },
    ],
    hasDailyNote: false,
  },
  {
    key: "worship",
    label: "İbadet / serbest",
    icon: "heart",
    color: "#9333EA",
    fields: [],
    hasDailyNote: true,
  },
  // ── Fiziksel Sağlık ────────────────────────────────────────────────────────
  {
    key: "exercise",
    label: "Spor / yürüyüş",
    icon: "activity",
    color: "#15803D",
    title: "Spor / yürüyüş",
    fields: [
      { label: "Süre", type: "number", unit: "dk", placeholder: "30" },
      { label: "Mesafe", type: "number", unit: "km", placeholder: "3" },
    ],
    hasDailyNote: true,
  },
  {
    key: "running",
    label: "Koşu antrenmanı",
    icon: "target",
    color: "#16A34A",
    title: "Koşu",
    fields: [
      { label: "Mesafe", type: "number", unit: "km", placeholder: "5" },
      { label: "Süre", type: "number", unit: "dk", placeholder: "30" },
      { label: "Adım sayısı", type: "number", unit: "adım", placeholder: "6000" },
      { label: "Hissiyat", type: "slider", max: 5 },
    ],
    hasDailyNote: false,
  },
  {
    key: "water",
    label: "Su içme",
    icon: "droplet",
    color: "#0369A1",
    title: "Su içme",
    fields: [
      { label: "Bardak sayısı", type: "number", unit: "bardak", placeholder: "8" },
      { label: "Toplam", type: "number", unit: "ml", placeholder: "2000" },
    ],
    hasDailyNote: false,
  },
  {
    key: "sleep",
    label: "Uyku takibi",
    icon: "watch",
    color: "#4338CA",
    title: "Uyku takibi",
    fields: [
      { label: "Yatış saati", type: "text", placeholder: "22:30" },
      { label: "Kalkış saati", type: "text", placeholder: "06:30" },
      { label: "Uyku süresi", type: "number", unit: "saat", placeholder: "8" },
      { label: "Uyku kalitesi", type: "slider", max: 5 },
    ],
    hasDailyNote: false,
  },
  {
    key: "nutrition",
    label: "Beslenme takibi",
    icon: "coffee",
    color: "#B45309",
    title: "Beslenme",
    fields: [
      {
        label: "Öğünler",
        type: "checklist",
        options: ["Kahvaltı", "Öğle yemeği", "Akşam yemeği"],
      },
      { label: "Sağlıklı atıştırmadım", type: "checkbox" },
      { label: "Su (bardak)", type: "number", unit: "bardak", placeholder: "8" },
    ],
    hasDailyNote: true,
  },
  // ── Zihinsel / Öğrenme ─────────────────────────────────────────────────────
  {
    key: "reading",
    label: "Kitap okuma",
    icon: "book-open",
    color: "#CA8A04",
    title: "Kitap okuma",
    fields: [
      { label: "Süre", type: "number", unit: "dk", placeholder: "30" },
      { label: "Sayfa", type: "number", unit: "sayfa", placeholder: "20" },
      { label: "Okunan içerik", type: "longText", placeholder: "Hangi bölüm / konu" },
    ],
    hasDailyNote: false,
  },
  {
    key: "technical",
    label: "Teknik çalışma",
    icon: "code",
    color: "#1D4ED8",
    title: "Teknik çalışma",
    fields: [
      { label: "Konu", type: "text", placeholder: "Örn. React Query" },
      { label: "Süre", type: "number", unit: "dk", placeholder: "45" },
    ],
    hasDailyNote: true,
  },
  {
    key: "focus",
    label: "Odak çalışması",
    icon: "zap",
    color: "#C2410C",
    title: "Odak çalışması",
    fields: [
      { label: "Pomodoro", type: "number", unit: "blok", placeholder: "4" },
      { label: "Konu", type: "text", placeholder: "Bugün neye odaklandın?" },
      { label: "Toplam süre", type: "number", unit: "dk", placeholder: "100" },
    ],
    hasDailyNote: true,
  },
  {
    key: "language",
    label: "Dil öğrenme",
    icon: "globe",
    color: "#0891B2",
    title: "Dil öğrenme",
    fields: [
      { label: "Kelime", type: "number", unit: "kelime", placeholder: "10" },
      {
        label: "Beceriler",
        type: "checklist",
        options: ["Gramer", "Dinleme", "Okuma", "Konuşma / yazma"],
      },
      { label: "Süre", type: "number", unit: "dk", placeholder: "30" },
    ],
    hasDailyNote: true,
  },
  {
    key: "meditation",
    label: "Meditasyon / nefes",
    icon: "wind",
    color: "#6D28D9",
    title: "Meditasyon",
    fields: [
      { label: "Süre", type: "number", unit: "dk", placeholder: "10" },
      { label: "Teknik", type: "text", placeholder: "Nefes, beden tarama…" },
      { label: "Odak seviyesi", type: "slider", max: 5 },
    ],
    hasDailyNote: false,
  },
  {
    key: "music",
    label: "Müzik / enstrüman",
    icon: "music",
    color: "#DB2777",
    title: "Müzik çalışması",
    fields: [
      { label: "Süre", type: "number", unit: "dk", placeholder: "30" },
      { label: "Parça / egzersiz", type: "text", placeholder: "Örn. Gam çalışması" },
      { label: "Zorluk", type: "slider", max: 5 },
    ],
    hasDailyNote: true,
  },
  // ── Sosyal / Kariyer ───────────────────────────────────────────────────────
  {
    key: "social",
    label: "Aile & sosyal bağ",
    icon: "message-circle",
    color: "#DC2626",
    title: "Aile & sosyal bağ",
    fields: [
      { label: "Aile ile iletişim", type: "checkbox" },
      { label: "Bir arkadaşa ulaştım", type: "checkbox" },
      { label: "Kimle?", type: "text", placeholder: "İsim" },
    ],
    hasDailyNote: true,
  },
  {
    key: "charity",
    label: "Sadaka & hayır işi",
    icon: "gift",
    color: "#059669",
    title: "Sadaka & hayır",
    fields: [
      { label: "Hayır işi yaptın mı?", type: "checkbox" },
      { label: "Ne yaptın?", type: "text", placeholder: "Kısaca açıkla" },
      { label: "Dua et / şükret", type: "checkbox" },
    ],
    hasDailyNote: false,
  },
  {
    key: "work",
    label: "İş / kariyer",
    icon: "briefcase",
    color: "#374151",
    title: "İş günü",
    fields: [
      { label: "En önemli görev", type: "text", placeholder: "Bugünün #1 önceliği" },
      { label: "Toplantı sayısı", type: "number", unit: "adet" },
      { label: "Verimlilik", type: "slider", max: 5 },
    ],
    hasDailyNote: true,
  },
];

function instantiateFields(
  fields: Omit<HabitField, "id">[],
  prefix: string,
): HabitField[] {
  return fields.map((f, i) => ({ ...f, id: `${prefix}-${i}` }));
}

const DEFAULT_HABITS: Habit[] = [
  {
    id: "seed-prayer",
    title: "Namaz",
    icon: "moon",
    color: "#0F766E",
    createdAt: Date.now(),
    fields: instantiateFields(
      HABIT_TEMPLATES.find((t) => t.key === "prayer")!.fields,
      "seed-prayer",
    ),
    hasDailyNote: true,
  },
  {
    id: "seed-quran",
    title: "Kur'an okuma",
    icon: "book",
    color: "#B45309",
    createdAt: Date.now() + 1,
    fields: [
      { id: "seed-quran-pages", label: "Sayfa", type: "number", unit: "sayfa" },
      { id: "seed-quran-time", label: "Süre", type: "number", unit: "dk" },
    ],
    hasDailyNote: true,
  },
  {
    id: "seed-book",
    title: "Kitap okuma",
    icon: "book-open",
    color: "#CA8A04",
    createdAt: Date.now() + 2,
    fields: instantiateFields(
      HABIT_TEMPLATES.find((t) => t.key === "reading")!.fields,
      "seed-book",
    ),
  },
  {
    id: "seed-tech",
    title: "Teknik çalışma",
    icon: "code",
    color: "#1D4ED8",
    createdAt: Date.now() + 3,
    fields: instantiateFields(
      HABIT_TEMPLATES.find((t) => t.key === "technical")!.fields,
      "seed-tech",
    ),
    hasDailyNote: true,
  },
  {
    id: "seed-walk",
    title: "Yürüyüş / spor",
    icon: "activity",
    color: "#15803D",
    createdAt: Date.now() + 4,
    fields: instantiateFields(
      HABIT_TEMPLATES.find((t) => t.key === "exercise")!.fields,
      "seed-walk",
    ),
    hasDailyNote: true,
  },
];

const EMPTY_STATE: AppState = {
  habits: DEFAULT_HABITS,
  plans: {},
};

interface HabitContextValue {
  state: AppState;
  ready: boolean;
  todayPlan: DailyPlan;
  sortedHabits: Habit[];
  getPlan: (date: string) => DailyPlan;
  addHabit: (
    h: Omit<Habit, "id" | "createdAt"> & Partial<Pick<Habit, "id">>,
  ) => Habit;
  updateHabit: (id: string, patch: Partial<Habit>) => void;
  deleteHabit: (id: string) => void;
  setPlanHabits: (date: string, habitIds: string[]) => void;
  toggleInPlan: (date: string, habitId: string) => void;
  setEntry: (date: string, habitId: string, entry: HabitEntry) => void;
  removeEntry: (date: string, habitId: string) => void;
  reorderHabits: (orderedIds: string[]) => void;
  skipDay: (date: string, skipped: boolean) => void;
  exportData: () => string;
  profiles: ProfileMeta[];
  activeProfileId: string;
  switchProfile: (id: string) => Promise<void>;
  createProfile: (name: string, initialData?: AppState) => Promise<ProfileMeta>;
  deleteProfile: (id: string) => Promise<void>;
  renameProfile: (id: string, name: string) => void;
  resetAll: () => Promise<void>;
}

const HabitContext = createContext<HabitContextValue | null>(null);

export function genId(prefix = ""): string {
  return (
    prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
  );
}

function emptyPlan(date: string): DailyPlan {
  return { date, habitIds: [], entries: {} };
}

// Migrate legacy habits (with `type` field) into the new field-based schema.
function migrateState(raw: unknown): AppState {
  if (!raw || typeof raw !== "object") return EMPTY_STATE;
  const obj = raw as Partial<AppState> & { habits?: unknown[] };
  const habits: Habit[] = Array.isArray(obj.habits)
    ? obj.habits.map((h: any) => migrateHabit(h)).filter(Boolean)
    : DEFAULT_HABITS;
  const plans: Record<string, DailyPlan> = {};
  if (obj.plans && typeof obj.plans === "object") {
    for (const [k, p] of Object.entries(
      obj.plans as Record<string, DailyPlan>,
    )) {
      const entries: Record<string, HabitEntry> = {};
      for (const [hid, e] of Object.entries(p.entries ?? {})) {
        entries[hid] = migrateEntry(e, habits.find((x) => x.id === hid));
      }
      plans[k] = {
        date: p.date ?? k,
        habitIds: Array.isArray(p.habitIds) ? p.habitIds : [],
        entries,
      };
    }
  }
  return { habits, plans, habitOrder: (obj as any).habitOrder };
}

function migrateHabit(h: any): Habit {
  if (Array.isArray(h.fields)) {
    return {
      id: h.id,
      title: h.title,
      icon: h.icon,
      color: h.color,
      createdAt: h.createdAt ?? Date.now(),
      fields: h.fields,
      hasDailyNote: h.hasDailyNote,
      archived: h.archived,
    };
  }
  // Legacy migration based on h.type
  const typeKey =
    h.type === "reading"
      ? "reading"
      : h.type === "technical"
        ? "technical"
        : h.type === "worship"
          ? "worship"
          : "blank";
  const tpl = HABIT_TEMPLATES.find((t) => t.key === typeKey);
  return {
    id: h.id,
    title: h.title,
    icon: h.icon,
    color: h.color,
    createdAt: h.createdAt ?? Date.now(),
    fields: tpl ? instantiateFields(tpl.fields, h.id) : [],
    hasDailyNote: tpl?.hasDailyNote ?? true,
  };
}

function migrateEntry(e: any, habit?: Habit): HabitEntry {
  const entry: HabitEntry = { done: !!e.done, loggedAt: e.loggedAt };
  if (e.values && typeof e.values === "object") {
    entry.values = e.values;
    if (typeof e.note === "string") entry.note = e.note;
    return entry;
  }
  // Legacy entry — values inline. Remap by habit fields by label.
  const values: Record<string, any> = {};
  if (habit) {
    for (const f of habit.fields) {
      const lower = f.label.toLowerCase();
      if (
        f.type === "number" &&
        (lower.includes("süre") || f.unit === "dk") &&
        typeof e.durationMin === "number"
      ) {
        values[f.id] = e.durationMin;
      } else if (
        f.type === "number" &&
        lower.includes("sayfa") &&
        typeof e.pages === "number"
      ) {
        values[f.id] = e.pages;
      } else if (
        f.type === "longText" &&
        lower.includes("içerik") &&
        typeof e.content === "string"
      ) {
        values[f.id] = e.content;
      } else if (
        f.type === "text" &&
        lower.includes("konu") &&
        typeof e.topic === "string"
      ) {
        values[f.id] = e.topic;
      }
    }
  }
  if (Object.keys(values).length > 0) entry.values = values;
  if (typeof e.note === "string") entry.note = e.note;
  return entry;
}

async function loadV2Storage(): Promise<{ index: V2Index; data: AppState }> {
  const indexRaw = await AsyncStorage.getItem(V2_INDEX_KEY);
  if (indexRaw) {
    const index = JSON.parse(indexRaw) as V2Index;
    const dataRaw = await AsyncStorage.getItem(V2_PROFILE_KEY(index.activeId));
    const data = dataRaw ? migrateState(JSON.parse(dataRaw)) : EMPTY_STATE;
    return { index, data };
  }
  // First run: migrate from V1 if exists
  const v1Raw = await AsyncStorage.getItem(V1_KEY);
  let v1Data = EMPTY_STATE;
  if (v1Raw) {
    try { v1Data = migrateState(JSON.parse(v1Raw)); } catch { /* ignore */ }
  }
  const id = genId("p");
  const defaultProfile: ProfileMeta = {
    id,
    name: "Ana Profil",
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  const index: V2Index = { activeId: id, profiles: [defaultProfile] };
  await AsyncStorage.setItem(V2_INDEX_KEY, JSON.stringify(index));
  await AsyncStorage.setItem(V2_PROFILE_KEY(id), JSON.stringify(v1Data));
  return { index, data: v1Data };
}

export function HabitProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(EMPTY_STATE);
  const [ready, setReady] = useState(false);
  const [profiles, setProfiles] = useState<ProfileMeta[]>([]);
  const [activeProfileId, setActiveProfileId] = useState("");

  // Load on mount
  useEffect(() => {
    let mounted = true;
    loadV2Storage()
      .then(({ index, data }) => {
        if (!mounted) return;
        setProfiles(index.profiles);
        setActiveProfileId(index.activeId);
        setState(data);
        setReady(true);
      })
      .catch(() => { if (mounted) setReady(true); });
    return () => { mounted = false; };
  }, []);

  // Auto-save state to active profile
  useEffect(() => {
    if (!ready || !activeProfileId) return;
    AsyncStorage.setItem(V2_PROFILE_KEY(activeProfileId), JSON.stringify(state)).catch(() => {});
  }, [state, ready, activeProfileId]);

  // Persist profile index whenever profiles list or active ID changes
  useEffect(() => {
    if (!ready || profiles.length === 0) return;
    const index: V2Index = { activeId: activeProfileId, profiles };
    AsyncStorage.setItem(V2_INDEX_KEY, JSON.stringify(index)).catch(() => {});
  }, [profiles, activeProfileId, ready]);

  const getPlan = useCallback(
    (date: string): DailyPlan => state.plans[date] ?? emptyPlan(date),
    [state.plans],
  );

  const todayPlan = useMemo(() => getPlan(todayKey()), [getPlan]);

  const sortedHabits = useMemo<Habit[]>(() => {
    const order = state.habitOrder;
    const active = state.habits.filter((h) => !h.archived);
    if (order && order.length > 0) {
      const ordered = order
        .map((id) => active.find((h) => h.id === id))
        .filter((h): h is Habit => !!h);
      const rest = active.filter((h) => !order.includes(h.id));
      return [...ordered, ...rest];
    }
    return [...active].sort((a, b) => a.createdAt - b.createdAt);
  }, [state.habits, state.habitOrder]);

  const reorderHabits = useCallback((orderedIds: string[]) => {
    setState((s) => ({ ...s, habitOrder: orderedIds }));
  }, []);

  const skipDay = useCallback((date: string, skipped: boolean) => {
    setState((s) => {
      const existing = s.plans[date] ?? emptyPlan(date);
      return {
        ...s,
        plans: { ...s.plans, [date]: { ...existing, skipped } },
      };
    });
  }, []);

  const exportData = useCallback((): string => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  const switchProfile = useCallback(async (id: string) => {
    // Save current profile's updatedAt
    const now = Date.now();
    setProfiles((prev) =>
      prev.map((p) => (p.id === activeProfileId ? { ...p, updatedAt: now } : p)),
    );
    // Load target profile data
    const dataRaw = await AsyncStorage.getItem(V2_PROFILE_KEY(id));
    const data = dataRaw ? migrateState(JSON.parse(dataRaw)) : EMPTY_STATE;
    setActiveProfileId(id);
    setState(data);
  }, [activeProfileId]);

  const createProfile = useCallback(async (name: string, initialData: AppState = EMPTY_STATE): Promise<ProfileMeta> => {
    const id = genId("p");
    const profile: ProfileMeta = {
      id,
      name: name.trim() || "Yeni Profil",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await AsyncStorage.setItem(V2_PROFILE_KEY(id), JSON.stringify(initialData));
    setProfiles((prev) => [...prev, profile]);
    return profile;
  }, []);

  const deleteProfile = useCallback(async (id: string) => {
    await AsyncStorage.removeItem(V2_PROFILE_KEY(id));
    const remaining = profiles.filter((p) => p.id !== id);
    setProfiles(remaining);
    if (id === activeProfileId && remaining.length > 0) {
      const next = remaining[0];
      const dataRaw = await AsyncStorage.getItem(V2_PROFILE_KEY(next.id));
      const data = dataRaw ? migrateState(JSON.parse(dataRaw)) : EMPTY_STATE;
      setActiveProfileId(next.id);
      setState(data);
    }
  }, [profiles, activeProfileId]);

  const renameProfile = useCallback((id: string, name: string) => {
    setProfiles((prev) =>
      prev.map((p) => (p.id === id ? { ...p, name: name.trim() || p.name } : p)),
    );
  }, []);

  const addHabit: HabitContextValue["addHabit"] = useCallback((h) => {
    const habit: Habit = {
      id: h.id ?? genId(),
      title: h.title,
      icon: h.icon,
      color: h.color,
      createdAt: Date.now(),
      fields: h.fields ?? [],
      hasDailyNote: h.hasDailyNote,
    };
    setState((s) => ({ ...s, habits: [...s.habits, habit] }));
    return habit;
  }, []);

  const updateHabit = useCallback((id: string, patch: Partial<Habit>) => {
    setState((s) => ({
      ...s,
      habits: s.habits.map((h) => (h.id === id ? { ...h, ...patch } : h)),
    }));
  }, []);

  const deleteHabit = useCallback((id: string) => {
    setState((s) => {
      const plans: Record<string, DailyPlan> = {};
      for (const [k, plan] of Object.entries(s.plans)) {
        const { [id]: _omit, ...restEntries } = plan.entries;
        plans[k] = {
          ...plan,
          habitIds: plan.habitIds.filter((x) => x !== id),
          entries: restEntries,
        };
      }
      return {
        ...s,
        habits: s.habits.filter((h) => h.id !== id),
        plans,
        habitOrder: s.habitOrder?.filter((x) => x !== id),
      };
    });
  }, []);

  const setPlanHabits = useCallback((date: string, habitIds: string[]) => {
    setState((s) => {
      const existing = s.plans[date] ?? emptyPlan(date);
      return {
        ...s,
        plans: { ...s.plans, [date]: { ...existing, habitIds } },
      };
    });
  }, []);

  const toggleInPlan = useCallback((date: string, habitId: string) => {
    setState((s) => {
      const existing = s.plans[date] ?? emptyPlan(date);
      const has = existing.habitIds.includes(habitId);
      const habitIds = has
        ? existing.habitIds.filter((x) => x !== habitId)
        : [...existing.habitIds, habitId];
      return {
        ...s,
        plans: { ...s.plans, [date]: { ...existing, habitIds } },
      };
    });
  }, []);

  const setEntry = useCallback(
    (date: string, habitId: string, entry: HabitEntry) => {
      setState((s) => {
        const existing = s.plans[date] ?? emptyPlan(date);
        const habitIds = existing.habitIds.includes(habitId)
          ? existing.habitIds
          : [...existing.habitIds, habitId];
        return {
          ...s,
          plans: {
            ...s.plans,
            [date]: {
              ...existing,
              habitIds,
              entries: {
                ...existing.entries,
                [habitId]: { ...entry, loggedAt: Date.now() },
              },
            },
          },
        };
      });
    },
    [],
  );

  const removeEntry = useCallback((date: string, habitId: string) => {
    setState((s) => {
      const existing = s.plans[date];
      if (!existing) return s;
      const { [habitId]: _omit, ...restEntries } = existing.entries;
      return {
        ...s,
        plans: {
          ...s.plans,
          [date]: { ...existing, entries: restEntries },
        },
      };
    });
  }, []);

  const resetAll = useCallback(async () => {
    // Clear active profile data only
    if (activeProfileId) {
      await AsyncStorage.setItem(V2_PROFILE_KEY(activeProfileId), JSON.stringify(EMPTY_STATE));
    }
    setState(EMPTY_STATE);
  }, [activeProfileId]);

  const value = useMemo<HabitContextValue>(
    () => ({
      state,
      ready,
      todayPlan,
      sortedHabits,
      getPlan,
      addHabit,
      updateHabit,
      deleteHabit,
      setPlanHabits,
      toggleInPlan,
      setEntry,
      removeEntry,
      reorderHabits,
      skipDay,
      exportData,
      profiles,
      activeProfileId,
      switchProfile,
      createProfile,
      deleteProfile,
      renameProfile,
      resetAll,
    }),
    [
      state,
      ready,
      todayPlan,
      sortedHabits,
      getPlan,
      addHabit,
      updateHabit,
      deleteHabit,
      setPlanHabits,
      toggleInPlan,
      setEntry,
      removeEntry,
      reorderHabits,
      skipDay,
      exportData,
      profiles,
      activeProfileId,
      switchProfile,
      createProfile,
      deleteProfile,
      renameProfile,
      resetAll,
    ],
  );

  return (
    <HabitContext.Provider value={value}>{children}</HabitContext.Provider>
  );
}

export function useHabits(): HabitContextValue {
  const ctx = useContext(HabitContext);
  if (!ctx) throw new Error("useHabits must be used within HabitProvider");
  return ctx;
}

export const FIELD_TYPE_LABELS: Record<FieldType, string> = {
  number: "Sayı",
  text: "Kısa metin",
  longText: "Uzun metin",
  checkbox: "Onay kutusu",
  checklist: "Çoklu onay",
  slider: "1-N seviye",
};

export const FIELD_TYPE_ICONS: Record<FieldType, IconName> = {
  number: "target",
  text: "edit-3",
  longText: "feather",
  checkbox: "check-circle",
  checklist: "check-circle",
  slider: "sun",
};

export const ICON_OPTIONS: IconName[] = [
  "check-circle",
  "book-open",
  "book",
  "bookmark",
  "code",
  "moon",
  "sun",
  "sunrise",
  "sunset",
  "edit-3",
  "feather",
  "heart",
  "activity",
  "coffee",
  "droplet",
  "star",
  "target",
  "headphones",
  "monitor",
  "dollar-sign",
  "pen-tool",
  "briefcase",
  "smile",
  "music",
  "camera",
  "wind",
  "award",
  "clock",
  "calendar",
  "message-circle",
  "mic",
  "globe",
  "gift",
  "home",
  "map-pin",
  "shopping-bag",
  "watch",
  "zap",
  "thermometer",
  "cloud",
  "umbrella",
  "compass",
];

export const COLOR_OPTION_GROUPS: Array<{
  label: string;
  values: string[];
}> = [
  {
    label: "Toprak",
    values: ["#92400E", "#B45309", "#C2410C", "#D97706", "#CA8A04", "#A16207"],
  },
  {
    label: "Canlı",
    values: ["#DC2626", "#E11D48", "#DB2777", "#C026D3", "#A21CAF", "#BE185D"],
  },
  {
    label: "Doğa",
    values: ["#166534", "#15803D", "#16A34A", "#059669", "#0F766E", "#0D9488"],
  },
  {
    label: "Ferah",
    values: ["#0891B2", "#0284C7", "#0369A1", "#2563EB", "#1D4ED8", "#0EA5E9"],
  },
  {
    label: "Derin",
    values: ["#4338CA", "#4F46E5", "#6D28D9", "#7C3AED", "#7E22CE", "#9333EA"],
  },
  {
    label: "Nötr",
    values: ["#475569", "#334155", "#374151", "#1F2937", "#78716C", "#57534E"],
  },
];

export const COLOR_OPTIONS: string[] = COLOR_OPTION_GROUPS.reduce<string[]>(
  (all, group) => [...all, ...group.values],
  [],
);
