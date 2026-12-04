import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";

import { Row } from "./row";
import { Radius, Spacing } from "@/constants/theme";
import { useReducirAnimaciones } from "@/hooks/use-ajustes";
import { useColors } from "@/hooks/use-colors";

function Skeleton({
  width,
  height = 16,
  radius = Radius.sm,
}: {
  width: number | `${number}%`;
  height?: number;
  radius?: number;
}) {
  const C = useColors();
  const reducirAnimaciones = useReducirAnimaciones();
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reducirAnimaciones) return;
    const aclarar = Animated.timing(pulse, {
      toValue: 1,
      duration: 800,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: true,
    });
    const oscurecer = Animated.timing(pulse, {
      toValue: 0,
      duration: 800,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: true,
    });
    const loop = Animated.loop(Animated.sequence([aclarar, oscurecer]));
    loop.start();
    return () => loop.stop();
  }, [pulse, reducirAnimaciones]);

  return (
    <Animated.View
      style={{
        width,
        height,
        borderRadius: radius,
        backgroundColor: C.surface2,
        opacity: reducirAnimaciones ? 1 : pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }),
      }}
    />
  );
}

export function SkeletonList() {
  return (
    <View accessibilityLabel="Cargando" accessibilityRole="progressbar">
      {Array.from({ length: 5 }).map((_, index) => (
        <Row key={index}>
          <View style={styles.skeletonRow}>
            <Skeleton width={44} height={44} radius={Radius.xl} />
            <View style={styles.skeletonText}>
              <Skeleton width="65%" />
              <Skeleton width="42%" height={12} radius={6} />
            </View>
          </View>
        </Row>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  skeletonRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing[3],
  },
  skeletonText: {
    flex: 1,
    gap: Spacing[2],
  },
});
