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
  Habit,
  HabitEntry,
  HabitType,
  IconName,
} from "@/types/habit";

const STORAGE_KEY = "@gun-takip/state-v1";

const DEFAULT_HABITS: Habit[] = [
  {
    id: "seed-quran",
    title: "Kur'an okuma",
    type: "worship",
    icon: "moon",
    color: "#0F766E",
    createdAt: Date.now(),
  },
  {
    id: "seed-book",
    title: "Kitap okuma",
    type: "reading",
    icon: "book-open",
    color: "#B45309",
    createdAt: Date.now() + 1,
  },
  {
    id: "seed-tech",
    title: "Teknik çalışma",
    type: "technical",
    icon: "code",
    color: "#1D4ED8",
    createdAt: Date.now() + 2,
  },
  {
    id: "seed-walk",
    title: "Yürüyüş / spor",
    type: "generic",
    icon: "activity",
    color: "#15803D",
    createdAt: Date.now() + 3,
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
  getPlan: (date: string) => DailyPlan;
  addHabit: (
    h: Omit<Habit, "id" | "createdAt"> & Partial<Pick<Habit, "id">>,
  ) => Habit;
  updateHabit: (id: string, patch: Partial<Habit>) => void;
  deleteHabit: (id: string) => void;
  setPlanHabits: (date: string, habitIds: string[]) => void;
  toggleInPlan: (date: string, habitId: string) => void;
  setEntry: (date: string, habitId: string, entry: HabitEntry) => void;
  resetAll: () => Promise<void>;
}

const HabitContext = createContext<HabitContextValue | null>(null);

function genId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function emptyPlan(date: string): DailyPlan {
  return { date, habitIds: [], entries: {} };
}

export function HabitProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(EMPTY_STATE);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!mounted) return;
        if (raw) {
          try {
            const parsed = JSON.parse(raw) as AppState;
            setState({
              habits: parsed.habits ?? DEFAULT_HABITS,
              plans: parsed.plans ?? {},
            });
          } catch {
            setState(EMPTY_STATE);
          }
        }
        setReady(true);
      })
      .catch(() => setReady(true));
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, ready]);

  const getPlan = useCallback(
    (date: string): DailyPlan => state.plans[date] ?? emptyPlan(date),
    [state.plans],
  );

  const todayPlan = useMemo(() => getPlan(todayKey()), [getPlan]);

  const addHabit: HabitContextValue["addHabit"] = useCallback((h) => {
    const habit: Habit = {
      id: h.id ?? genId(),
      title: h.title,
      type: h.type,
      icon: h.icon,
      color: h.color,
      createdAt: Date.now(),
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
        habits: s.habits.filter((h) => h.id !== id),
        plans,
      };
    });
  }, []);

  const setPlanHabits = useCallback((date: string, habitIds: string[]) => {
    setState((s) => {
      const existing = s.plans[date] ?? emptyPlan(date);
      return {
        ...s,
        plans: {
          ...s.plans,
          [date]: { ...existing, habitIds },
        },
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
        plans: {
          ...s.plans,
          [date]: { ...existing, habitIds },
        },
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

  const resetAll = useCallback(async () => {
    await AsyncStorage.removeItem(STORAGE_KEY);
    setState(EMPTY_STATE);
  }, []);

  const value = useMemo<HabitContextValue>(
    () => ({
      state,
      ready,
      todayPlan,
      getPlan,
      addHabit,
      updateHabit,
      deleteHabit,
      setPlanHabits,
      toggleInPlan,
      setEntry,
      resetAll,
    }),
    [
      state,
      ready,
      todayPlan,
      getPlan,
      addHabit,
      updateHabit,
      deleteHabit,
      setPlanHabits,
      toggleInPlan,
      setEntry,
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

export const HABIT_TYPE_LABELS: Record<HabitType, string> = {
  reading: "Okuma",
  technical: "Teknik çalışma",
  worship: "İbadet / pratik",
  generic: "Genel",
};

export const ICON_OPTIONS: IconName[] = [
  "check-circle",
  "book-open",
  "code",
  "moon",
  "edit-3",
  "feather",
  "heart",
  "activity",
  "coffee",
  "sun",
  "droplet",
  "star",
];

export const COLOR_OPTIONS: string[] = [
  "#0F766E",
  "#B45309",
  "#1D4ED8",
  "#15803D",
  "#7C3AED",
  "#DB2777",
  "#0369A1",
  "#CA8A04",
  "#DC2626",
  "#475569",
];
