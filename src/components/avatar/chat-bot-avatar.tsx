import { useEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  AppState,
  Easing,
  Pressable,
  StyleSheet,
} from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

import { BotEngine, type BotFrame, type Look } from "@/components/avatar/bloub/engine";
import { EXPRESSION_BY_ID } from "@/components/avatar/bloub/expressions";
import { RADIUS } from "@/components/avatar/bloub/frame";
import { DEFAULT_SHAPE, SHAPE_BY_ID } from "@/components/avatar/bloub/skins";
import { POSES, type StateId } from "@/components/avatar/bloub/states";
import { useReducirAnimaciones } from "@/hooks/use-ajustes";
import { useColors } from "@/hooks/use-colors";

type TransformId = "rx-tilt" | "rx-bounce" | "rx-squash" | "rx-stretch";

interface ReactionCfg {
  blink?: boolean;
  state?: StateId;
  expr?: string;
  look?: Look;
  transform?: TransformId;
}

const REACTION_CONFIG = {
  idle:        { state: "idle", look: { yaw: 0, pitch: 0, mix: 0, spin: 0, wander: 1 } },
  blink:       { blink: true },
  lookLeft:    { look: { yaw: -35, pitch: 0, mix: 1, spin: 0, wander: 0 } },
  lookRight:   { look: { yaw: 35, pitch: 0, mix: 1, spin: 0, wander: 0 } },
  lookUp:      { look: { yaw: 0, pitch: -20, mix: 1, spin: 0, wander: 0 } },
  lookDown:    { look: { yaw: 0, pitch: 20, mix: 1, spin: 0, wander: 0 } },
  tiltLeft:    { transform: "rx-tilt", state: "idle", look: { yaw: -15, pitch: 5, mix: 1, spin: 0, wander: 0 } },
  tiltRight:   { transform: "rx-tilt", state: "idle", look: { yaw: 15, pitch: 5, mix: 1, spin: 0, wander: 0 } },
  stretch:     { transform: "rx-stretch", state: "idle", look: { yaw: 0, pitch: 0, mix: 0, spin: 0, wander: 1 } },
  microBounce: { transform: "rx-bounce", state: "idle", look: { yaw: 0, pitch: 0, mix: 0, spin: 0, wander: 1 } },
  microSquash: { transform: "rx-squash", state: "idle", look: { yaw: 0, pitch: 0, mix: 0, spin: 0, wander: 1 } },
  wink:        { state: "wink" },
  surprised:   { state: "wide" },
  thinking:    { state: "thinking" },
  attention:   { expr: "attentive" },
  happy:       { expr: "happy", look: { yaw: 5, pitch: 9, mix: 1, spin: 0, wander: 0 } },
  excited:     { expr: "excited", state: "idle", look: { yaw: 6, pitch: -14, mix: 1, spin: 0, wander: 0 } },
  proud:       { expr: "proud", look: { yaw: 5, pitch: 17, mix: 1, spin: 0, wander: 0 } },
  shy:         { expr: "shy", look: { yaw: -19, pitch: -14, mix: 1, spin: 0, wander: 0 } },
  relieved:    { expr: "happy", state: "idle", look: { yaw: 0, pitch: 5, mix: 0.5, spin: 0, wander: 0.5 } },
  confused:    { expr: "confused", look: { yaw: -14, pitch: 3, mix: 1, spin: 0, wander: 0 } },
  curious:     { expr: "curious", look: { yaw: 16, pitch: -9, mix: 1, spin: 0, wander: 0 } },
  bored:       { expr: "bored", look: { yaw: -22, pitch: 2, mix: 1, spin: 0, wander: 0 } },
  sleepy:      { expr: "sleepy", look: { yaw: 6, pitch: -9, mix: 1, spin: 0, wander: 0 } },
  suspicious:  { expr: "suspicious", look: { yaw: 12, pitch: 6, mix: 1, spin: 0, wander: 0 } },
  exclaim:     { state: "exclaim" },
  playful:     { state: "wink", expr: "excited", look: { yaw: 8, pitch: -5, mix: 1, spin: 0, wander: 0 } },
  nod:         { look: { yaw: 0, pitch: 12, mix: 1, spin: 0, wander: 0 } },
} satisfies Record<string, ReactionCfg>;

type BotReaction = keyof typeof REACTION_CONFIG;

const DOT_POOL = 6;

const AUTO_REACTIONS: BotReaction[] = [
  "blink", "wink", "blink", "wink",
  "lookLeft", "lookRight", "lookUp", "lookDown",
  "tiltLeft", "tiltRight",
  "microBounce", "microSquash", "stretch",
  "surprised", "thinking", "attention",
  "happy", "excited", "proud", "shy", "relieved",
  "curious", "confused", "playful", "nod",
  "bored", "sleepy", "exclaim", "suspicious",
];

const TRANSFORM_MS: Record<TransformId, number> = {
  "rx-tilt": 900,
  "rx-bounce": 800,
  "rx-squash": 800,
  "rx-stretch": 800,
};

function applyConfig(engine: BotEngine, cfg: ReactionCfg, t: number) {
  if (cfg.blink) {
    engine.forceBlink(t);
    return;
  }
  if (cfg.state) engine.setState(cfg.state, t);
  if (cfg.expr) engine.setExpression(EXPRESSION_BY_ID.get(cfg.expr) ?? null, t);
  if (cfg.look) engine.setLook(cfg.look, t);
}

function buildTransform(
  kind: TransformId | "",
  rx: Animated.Value,
  size: number
) {
  if (kind === "rx-tilt") {
    return [
      {
        rotate: rx.interpolate({
          inputRange: [0, 0.4, 0.7, 1],
          outputRange: ["0deg", "-9deg", "4deg", "0deg"],
        }),
      },
    ];
  }

  if (kind === "rx-bounce") {
    return [
      {
        translateY: rx.interpolate({
          inputRange: [0, 0.3, 0.55, 0.75, 1],
          outputRange: [0, -size * 0.12, 0, -size * 0.05, 0],
        }),
      },
    ];
  }

  if (kind === "rx-squash" || kind === "rx-stretch") {
    let peakScaleX = 0.92;
    let peakScaleY = 1.12;
    if (kind === "rx-squash") {
      peakScaleX = 1.08;
      peakScaleY = 0.84;
    }
    return [
      {
        scaleX: rx.interpolate({
          inputRange: [0, 0.45, 1],
          outputRange: [1, peakScaleX, 1],
        }),
      },
      {
        scaleY: rx.interpolate({
          inputRange: [0, 0.45, 1],
          outputRange: [1, peakScaleY, 1],
        }),
      },
    ];
  }

  return [];
}

interface Props {
  size?: number;
  static?: boolean;
  pausado?: boolean;
}

export function ChatBotAvatar({
  size = 44,
  static: isStatic = false,
  pausado = false,
}: Props) {
  const C = useColors();
  const bodyColor = C.bot;
  const eyeColor = C.botEye;

  const [frame, setFrame] = useState<BotFrame | null>(null);
  const [autoReaction, setAutoReaction] = useState<BotReaction | null>(null);
  const [reduceMotionSO, setReduceMotion] = useState(false);
  const reducirAnimaciones = useReducirAnimaciones();
  const reduceMotion = reduceMotionSO || reducirAnimaciones;
  const [rxKind, setRxKind] = useState<TransformId | "">("");

  const engineRef = useRef<BotEngine | null>(null);
  const clockRef = useRef(0);
  const reactionRef = useRef<BotReaction>("idle");
  const drawRef = useRef<(() => void) | null>(null);
  const pausadoRef = useRef(pausado);
  const iniciarBucleRef = useRef<(() => void) | null>(null);
  const detenerBucleRef = useRef<(() => void) | null>(null);

  const [rx] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (alive) setReduceMotion(enabled);
      })
      .catch(() => {
        if (alive) setReduceMotion(false);
      });
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduceMotion
    );
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);

  useEffect(() => {
    const engine = new BotEngine(
      RADIUS,
      "idle",
      SHAPE_BY_ID.get(DEFAULT_SHAPE)?.radii ?? null,
      null
    );
    engineRef.current = engine;
    clockRef.current = 0;

    const drawStatic = () => {
      const cfg: ReactionCfg = REACTION_CONFIG[reactionRef.current];
      const st = cfg.state ?? "idle";
      if (!cfg.blink) applyConfig(engine, cfg, 0);
      setFrame(engine.sample(POSES[st] ?? 1));
    };
    drawRef.current = drawStatic;

    if (isStatic || reduceMotion) {
      drawStatic();
      return () => {
        engineRef.current = null;
        drawRef.current = null;
      };
    }

    let raf = 0;
    let clock = 0;
    let last = 0;

    const tick = (ms: number) => {
      raf = requestAnimationFrame(tick);
      const dt = last ? Math.min((ms - last) / 1000, 0.064) : 0;
      last = ms;
      clock += dt;
      clockRef.current = clock;
      setFrame(engine.sample(clock));
    };

    const start = () => {
      cancelAnimationFrame(raf);
      last = 0;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => cancelAnimationFrame(raf);

    iniciarBucleRef.current = start;
    detenerBucleRef.current = stop;

    if (!pausadoRef.current) start();

    const appSub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        if (!pausadoRef.current) start();
      } else stop();
    });

    return () => {
      stop();
      appSub.remove();
      iniciarBucleRef.current = null;
      detenerBucleRef.current = null;
      engineRef.current = null;
      drawRef.current = null;
    };
  }, [isStatic, reduceMotion]);

  useEffect(() => {
    pausadoRef.current = pausado;
    if (pausado) detenerBucleRef.current?.();
    else iniciarBucleRef.current?.();
  }, [pausado]);

  useEffect(() => {
    const eff = autoReaction ?? "idle";
    reactionRef.current = eff;

    const engine = engineRef.current;
    if (!engine) return;

    const cfg: ReactionCfg = REACTION_CONFIG[eff];
    applyConfig(engine, cfg, clockRef.current);

    let kind: TransformId | "" = "";
    if (cfg.transform && !reduceMotion) kind = cfg.transform;
    setRxKind(kind);

    if (kind) {
      rx.setValue(0);
      Animated.timing(rx, {
        toValue: 1,
        duration: TRANSFORM_MS[kind],
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }).start();
    }

    if (reduceMotion || isStatic) drawRef.current?.();
  }, [autoReaction, isStatic, reduceMotion, rx]);

  useEffect(() => {
    if (isStatic || reduceMotion) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const clear = () => {
      if (timer) clearTimeout(timer);
      timer = null;
    };
    const schedule = () => {
      clear();
      timer = setTimeout(() => {
        setAutoReaction(
          AUTO_REACTIONS[Math.floor(Math.random() * AUTO_REACTIONS.length)]
        );
        timer = setTimeout(() => {
          setAutoReaction(null);
          timer = setTimeout(schedule, 3200 + Math.random() * 3000);
        }, 1100 + Math.random() * 900);
      }, 2400 + Math.random() * 3200);
    };
    schedule();

    return () => {
      clear();
      setAutoReaction(null);
    };
  }, [isStatic, reduceMotion]);

  const transform = useMemo(
    () => buildTransform(rxKind, rx, size),
    [rxKind, rx, size]
  );

  const blinkOnTap = () => {
    engineRef.current?.forceBlink(clockRef.current);
  };

  const vb = RADIUS * 1.04;

  return (
    <Pressable
      onPress={blinkOnTap}
      disabled={isStatic}
      accessibilityRole={isStatic ? "image" : "button"}
      accessibilityLabel={
        isStatic
          ? "Avatar del asistente ChatAP"
          : "Avatar del asistente ChatAP. Tocalo para que pestañee."
      }
      style={[styles.wrap, { width: size, height: size }]}
    >
      <Animated.View style={{ transform }}>
        <Svg
          width={size}
          height={size}
          viewBox={`${-vb} ${-vb} ${vb * 2} ${vb * 2}`}
        >
          {frame && (
            <>
              <Path
                d={frame.bodyPath}
                fill={bodyColor}
                opacity={frame.bodyAlpha}
              />
              {frame.eyes.map((eye, i) => {
                if (eye.alpha > 0.01) {
                  return (
                    <Path
                      key={`eye-${i}`}
                      d={eye.d}
                      transform={eye.matrix}
                      fill={eyeColor}
                      opacity={eye.alpha}
                    />
                  );
                }
                return null;
              })}
              {Array.from({ length: DOT_POOL }).map((_, i) => {
                const d = frame.dots[i];
                if (!d || d.opacity <= 0.01 || d.r <= 0.0005) return null;
                return (
                  <Circle
                    key={`dot-${i}`}
                    cx={d.x}
                    cy={d.y}
                    r={d.r}
                    fill={bodyColor}
                    opacity={d.opacity}
                  />
                );
              })}
            </>
          )}
        </Svg>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
  },
});
