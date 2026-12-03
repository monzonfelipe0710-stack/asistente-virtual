import { useEffect, useRef, useState } from "react";
import { type StyleProp, type TextStyle } from "react-native";

import { Text } from "./text";
import { useReducirAnimaciones } from "@/hooks/use-ajustes";

export function CountUp({
  value,
  style,
}: {
  value: number;
  style?: StyleProp<TextStyle>;
}) {
  const reducirAnimaciones = useReducirAnimaciones();
  const [shown, setShown] = useState(0);
  const ultimoMostrado = useRef(0);

  useEffect(() => {
    if (reducirAnimaciones) {
      ultimoMostrado.current = value;
      return;
    }
    const start = Date.now();
    const from = ultimoMostrado.current;
    let frame = 0;

    function step() {
      const progress = Math.min(1, (Date.now() - start) / 550);
      const eased = 1 - Math.pow(1 - progress, 3);
      const siguiente = Math.round(from + (value - from) * eased);
      ultimoMostrado.current = siguiente;
      setShown(siguiente);
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      } else {
        ultimoMostrado.current = value;
      }
    }

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, reducirAnimaciones]);

  return <Text style={style}>{reducirAnimaciones ? value : shown}</Text>;
}
