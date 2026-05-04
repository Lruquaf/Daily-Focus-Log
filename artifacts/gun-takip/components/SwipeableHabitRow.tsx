import { Feather } from "@expo/vector-icons";
import React from "react";
import { Platform, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { HabitRow } from "@/components/HabitRow";
import { useColors } from "@/hooks/useColors";
import type { Habit, HabitEntry } from "@/types/habit";

const THRESHOLD = 88;

interface Props {
  habit: Habit;
  entry?: HabitEntry;
  onToggle: () => void;
  onPress: () => void;
}

export function SwipeableHabitRow({ habit, entry, onToggle, onPress }: Props) {
  const c = useColors();
  const translateX = useSharedValue(0);
  const done = !!entry?.done;

  const pan = Gesture.Pan()
    .activeOffsetX([-12, 12])
    .failOffsetY([-20, 20])
    .onUpdate((e) => {
      // Resist past threshold to give spring feel
      const raw = e.translationX;
      if (raw > 0) {
        translateX.value = raw < THRESHOLD ? raw : THRESHOLD + (raw - THRESHOLD) * 0.2;
      } else {
        translateX.value = 0;
      }
    })
    .onEnd((e) => {
      if (e.translationX > THRESHOLD) {
        runOnJS(onToggle)();
      }
      translateX.value = withSpring(0, { damping: 20, stiffness: 250 });
    })
    .onFinalize(() => {
      translateX.value = withSpring(0, { damping: 20, stiffness: 250 });
    });

  const rowStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const bgStyle = useAnimatedStyle(() => {
    const progress = Math.min(translateX.value / THRESHOLD, 1);
    return {
      opacity: progress,
    };
  });

  const iconStyle = useAnimatedStyle(() => {
    const progress = Math.min(translateX.value / THRESHOLD, 1);
    return {
      transform: [{ scale: 0.6 + progress * 0.4 }],
    };
  });

  // On web, swipe gestures feel odd — skip the gesture wrapper
  if (Platform.OS === "web") {
    return (
      <HabitRow
        habit={habit}
        entry={entry}
        onToggle={onToggle}
        onPress={onPress}
      />
    );
  }

  return (
    <View style={styles.container}>
      {/* Background revealed on swipe */}
      <Animated.View
        style={[
          styles.swipeBg,
          { backgroundColor: done ? c.muted : c.success, borderRadius: c.radius },
          bgStyle,
        ]}
      >
        <Animated.View style={iconStyle}>
          <Feather
            name={done ? "x-circle" : "check-circle"}
            size={26}
            color={done ? c.mutedForeground : c.primaryForeground}
          />
        </Animated.View>
        <Animated.Text
          style={[
            styles.swipeLabel,
            { color: done ? c.mutedForeground : c.primaryForeground },
            iconStyle,
          ]}
        >
          {done ? "Geri al" : "Tamamla"}
        </Animated.Text>
      </Animated.View>

      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.rowWrapper, rowStyle]}>
          <HabitRow
            habit={habit}
            entry={entry}
            onToggle={onToggle}
            onPress={onPress}
          />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: "relative" },
  swipeBg: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 20,
    gap: 8,
  },
  swipeLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  rowWrapper: { backgroundColor: "transparent" },
});
