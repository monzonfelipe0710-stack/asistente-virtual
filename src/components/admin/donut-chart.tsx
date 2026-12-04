import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Circle, G } from "react-native-svg";

import { CountUp } from "@/components/ui/count-up";
import { Text } from "@/components/ui/text";
import { Radius, Spacing, Type, Weight } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";

export interface Segment {
  label: string;
  value: number;
  color: string;
}

const SIZE = 224;
const THICKNESS = 22;
const SEPARACION = 4;

export function DonutChart({ segments }: { segments: Segment[] }) {
  const C = useColors();
  const [active, setActive] = useState<number | null>(null);

  let total = 0;
  for (const segment of segments) {
    total = total + segment.value;
  }
  const r = 92;
  const circumference = 2 * Math.PI * r;

  let activeSeg: Segment | null = null;
  if (active !== null && segments[active]) {
    activeSeg = segments[active];
  }

  let activePct = 0;
  if (activeSeg && total) {
    activePct = Math.round((activeSeg.value / total) * 100);
  }

  let segmentosConValor = 0;
  for (const segment of segments) {
    if (segment.value > 0) {
      segmentosConValor = segmentosConValor + 1;
    }
  }
  let separacion = 0;
  if (segmentosConValor > 1) {
    separacion = SEPARACION;
  }

  const arcs: { seg: Segment; index: number; len: number; offset: number }[] = [];
  if (total > 0) {
    let recorrido = 0;
    for (let index = 0; index < segments.length; index++) {
      const seg = segments[index];
      const fraccion = seg.value / total;
      let len = 0;
      if (seg.value) {
        len = Math.max(fraccion * circumference - separacion, 3);
      }
      if (len > 0) {
        arcs.push({ seg, index, len, offset: -recorrido });
      }
      recorrido = recorrido + fraccion * circumference;
    }
  }

  return (
    <View style={{ alignItems: "center" }}>
      <View style={{ width: SIZE, height: SIZE }}>
        <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
          <G transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}>
            <Circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={r}
              fill="none"
              strokeWidth={THICKNESS}
              stroke={C.surface}
            />
            {arcs.map((arc) => (
              <Circle
                key={arc.seg.label}
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={r}
                fill="none"
                stroke={arc.seg.color}
                strokeWidth={active === arc.index ? THICKNESS + 6 : THICKNESS}
                strokeDasharray={`${arc.len} ${circumference - arc.len}`}
                strokeDashoffset={arc.offset}
                opacity={active === null || active === arc.index ? 1 : 0.28}
              />
            ))}
          </G>
        </Svg>

        <View style={[StyleSheet.absoluteFill, styles.donutCenter]} pointerEvents="none">
          {activeSeg ? (
            <>
              <Text style={[styles.donutBig, { color: activeSeg.color }]}>
                {activePct}%
              </Text>
              <View
                style={[styles.donutRule, { backgroundColor: activeSeg.color, opacity: 0.5 }]}
              />
              <Text style={[styles.donutLabel, { color: C.ink }]}>{activeSeg.label}</Text>
              <Text style={[styles.donutHint, { color: C.ink2 }]}>
                {activeSeg.value} expedientes
              </Text>
            </>
          ) : (
            <>
              <CountUp value={total} style={[styles.donutBig, { color: C.ink }]} />
              <View style={[styles.donutRule, { backgroundColor: C.border }]} />
              <Text style={[styles.donutHint, { color: C.ink2 }]}>expedientes</Text>
              <Text style={[styles.donutHint, styles.donutHintContinuacion, { color: C.ink2 }]}>en total</Text>
            </>
          )}
        </View>
      </View>

      <View style={styles.legend}>
        {segments.map((s, i) => (
          <Pressable
            key={s.label}
            onPress={() => setActive(active === i ? null : i)}
            accessibilityRole="button"
            accessibilityState={{ selected: active === i }}
            accessibilityLabel={`${s.label}: ${s.value} expedientes`}
            style={styles.legendItem}
          >
            <View style={[styles.legendDot, { backgroundColor: s.color }]} />
            <Text style={[styles.legendText, { color: active === i ? C.ink : C.ink2 }]}>
              {s.label} ({s.value})
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  donutCenter: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing[8],
  },
  donutBig: {
    fontSize: 30,
    lineHeight: 34,
    fontWeight: Weight.semibold,
  },
  donutRule: {
    width: 32,
    height: 2,
    borderRadius: Radius.full,
    marginTop: Spacing[2],
  },
  donutLabel: {
    ...Type.metaStrong,
    marginTop: 6,
    textAlign: "center",
  },
  donutHint: {
    ...Type.meta,
    marginTop: 2,
    textAlign: "center",
  },
  donutHintContinuacion: {
    marginTop: 0,
  },
  legend: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: Spacing[3],
    marginTop: Spacing[4],
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing[2],
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: Radius.full,
  },
  legendText: {
    fontSize: 13,
  },
});
