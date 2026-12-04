import { memo } from "react";
import Svg, { Path } from "react-native-svg";

import { RUTAS_DE_ICONOS } from "@/constants/rutas-de-iconos";
import type { IconName } from "@/types/icono";

export type { IconName };

function IconoSvg({
  name,
  size = 20,
  color,
}: {
  name: IconName;
  size?: number;
  color: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d={RUTAS_DE_ICONOS[name]}
        fill={name === "stop" ? color : "none"}
        stroke={color}
        strokeWidth={name === "send" ? 2.4 : 2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export const Icon = memo(IconoSvg);
