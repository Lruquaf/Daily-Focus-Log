import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { useColors } from "@/hooks/useColors";
import type { Habit } from "@/types/habit";

const ITEM_HEIGHT = 72;
const SPRING_CFG = { damping: 22, stiffness: 220 };

interface Props {
  habits: Habit[];
  selectedIds: string[];
  onToggle: (id: string) => void;
  onEdit: (h: Habit) => void;
  onReorder: (orderedIds: string[]) => void;
}

function clamp(val: number, min: number, max: number) {
  "worklet";
  return Math.min(Math.max(val, min), max);
}

interface DraggableRowProps {
  habit: Habit;
  index: number;
  total: number;
  selected: boolean;
  activeIndex: Animated.SharedValue<number>;
  dragTranslation: Animated.SharedValue<number>;
  onToggle: () => void;
  onEdit: () => void;
  onCommit: (from: number, to: number) => void;
}

function DraggableRow({
  habit,
  index,
  total,
  selected,
  activeIndex,
  dragTranslation,
  onToggle,
  onEdit,
  onCommit,
}: DraggableRowProps) {
  const c = useColors();

  const isDragging = useDerivedValue(() => activeIndex.value === index);

  function triggerHaptic() {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }
  }

  function commit(from: number, to: number) {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    onCommit(from, to);
  }

  const panGesture = Gesture.Pan()
    .activateAfterLongPress(400)
    .onStart(() => {
      activeIndex.value = index;
      dragTranslation.value = 0;
      runOnJS(triggerHaptic)();
    })
    .onUpdate((e) => {
      dragTranslation.value = e.translationY;
    })
    .onEnd(() => {
      const targetIndex = clamp(
        Math.round(index + dragTranslation.value / ITEM_HEIGHT),
        0,
        total - 1,
      );
      activeIndex.value = -1;
      dragTranslation.value = withSpring(0, SPRING_CFG);
      runOnJS(commit)(index, targetIndex);
    })
    .onFinalize(() => {
      if (activeIndex.value === index) {
        activeIndex.value = -1;
        dragTranslation.value = withSpring(0, SPRING_CFG);
      }
    });

  const animatedStyle = useAnimatedStyle(() => {
    if (isDragging.value) {
      return {
        zIndex: 100,
        shadowOpacity: 0.18,
        elevation: 8,
        transform: [{ translateY: dragTranslation.value }],
        opacity: 0.96,
      };
    }

    const dragIdx = activeIndex.value;
    if (dragIdx === -1) {
      return {
        zIndex: 1,
        shadowOpacity: 0,
        elevation: 0,
        transform: [{ translateY: withSpring(0, SPRING_CFG) }],
        opacity: 1,
      };
    }

    const targetIdx = clamp(
      Math.round(dragIdx + dragTranslation.value / ITEM_HEIGHT),
      0,
      total - 1,
    );

    let shift = 0;
    if (dragIdx < targetIdx) {
      if (index > dragIdx && index <= targetIdx) shift = -ITEM_HEIGHT;
    } else if (dragIdx > targetIdx) {
      if (index >= targetIdx && index < dragIdx) shift = ITEM_HEIGHT;
    }

    return {
      zIndex: 1,
      shadowOpacity: 0,
      elevation: 0,
      transform: [{ translateY: withSpring(shift, SPRING_CFG) }],
      opacity: 1,
    };
  });

  return (
    <GestureDetector gesture={panGesture}>
      <Animated.View
        style={[
          styles.row,
          {
            height: ITEM_HEIGHT,
            backgroundColor: c.card,
            borderColor: selected ? habit.color : c.border,
            borderRadius: c.radius,
            borderWidth: selected ? 2 : StyleSheet.hairlineWidth,
          },
          animatedStyle,
        ]}
      >
        {/* Drag handle */}
        <View style={styles.dragHandle}>
          <Feather name="menu" size={18} color={c.mutedForeground} />
        </View>

        {/* Icon */}
        <Pressable
          onPress={onToggle}
          style={[styles.iconBox, { backgroundColor: habit.color + "1A" }]}
        >
          <Feather name={habit.icon as any} size={18} color={habit.color} />
        </Pressable>

        {/* Title & meta */}
        <Pressable onPress={onToggle} style={styles.body}>
          <Text
            style={[styles.title, { color: c.foreground }]}
            numberOfLines={1}
          >
            {habit.title}
          </Text>
          {(habit.fields.length > 0 || habit.hasDailyNote) && (
            <Text
              style={[styles.meta, { color: c.mutedForeground }]}
              numberOfLines={1}
            >
              {habit.fields.length > 0 ? `${habit.fields.length} alan` : ""}
              {habit.fields.length > 0 && habit.hasDailyNote ? " · " : ""}
              {habit.hasDailyNote ? "not" : ""}
            </Text>
          )}
        </Pressable>

        {/* Toggle */}
        <Pressable
          onPress={onToggle}
          style={[
            styles.toggleBox,
            {
              borderColor: selected ? habit.color : c.border,
              backgroundColor: selected ? habit.color : "transparent",
            },
          ]}
        >
          {selected ? (
            <Feather name="check" size={13} color="#fff" />
          ) : null}
        </Pressable>

        {/* Edit */}
        <Pressable
          onPress={onEdit}
          hitSlop={8}
          style={({ pressed }) => [styles.editBtn, { opacity: pressed ? 0.5 : 1 }]}
        >
          <Feather name="more-horizontal" size={18} color={c.mutedForeground} />
        </Pressable>
      </Animated.View>
    </GestureDetector>
  );
}

export function SortableHabitList({
  habits,
  selectedIds,
  onToggle,
  onEdit,
  onReorder,
}: Props) {
  const [order, setOrder] = useState<string[]>([]);
  const activeIndex = useSharedValue(-1);
  const dragTranslation = useSharedValue(0);

  // Sync order with habits list
  useEffect(() => {
    setOrder((prev) => {
      const existingIds = prev.filter((id) => habits.some((h) => h.id === id));
      const newIds = habits
        .filter((h) => !prev.includes(h.id))
        .map((h) => h.id);
      return [...existingIds, ...newIds];
    });
  }, [habits]);

  const orderedHabits = order
    .map((id) => habits.find((h) => h.id === id))
    .filter((h): h is Habit => !!h);

  function commitReorder(from: number, to: number) {
    if (from === to) return;
    setOrder((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      onReorder(next);
      return next;
    });
  }

  return (
    <View style={[styles.listContainer, { height: orderedHabits.length * (ITEM_HEIGHT + 8) }]}>
      {orderedHabits.map((habit, index) => (
        <View
          key={habit.id}
          style={[styles.itemSlot, { top: index * (ITEM_HEIGHT + 8) }]}
        >
          <DraggableRow
            habit={habit}
            index={index}
            total={orderedHabits.length}
            selected={selectedIds.includes(habit.id)}
            activeIndex={activeIndex}
            dragTranslation={dragTranslation}
            onToggle={() => onToggle(habit.id)}
            onEdit={() => onEdit(habit)}
            onCommit={commitReorder}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  listContainer: {
    position: "relative",
  },
  itemSlot: {
    position: "absolute",
    left: 0,
    right: 0,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 4,
    overflow: "visible",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
  },
  dragHandle: {
    width: 36,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    flex: 1,
    gap: 2,
    paddingHorizontal: 10,
  },
  title: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  meta: { fontSize: 11, fontFamily: "Inter_400Regular" },
  toggleBox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  editBtn: {
    paddingHorizontal: 12,
    paddingVertical: 16,
  },
});
