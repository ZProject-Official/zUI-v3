import type { CSSProperties } from "react";

import isUrl from "./isUrl";

const getHoverStyle = (type: string, color: string): CSSProperties => {
  if (isUrl(color)) {
    return {
      background: `url(${color})`,
      backgroundPosition: "center",
      backgroundSize: "cover",
      backgroundRepeat: "no-repeat",
    };
  }

  switch (type) {
    case "complete":
      return { background: color };
    case "rod":
      return { borderLeft: `solid 0.25vw ${color}` };
    case "neon":
      return { background: `linear-gradient(to top, ${color}, transparent)` };
    case "border":
      return { outline: `2px solid ${color}`, outlineOffset: "-2px" };
    case "modern":
      return {
        background: `linear-gradient(to right, ${color}33, transparent)`,
        borderLeft: `solid 0.25vw ${color}`,
      };
    case "glowInset":
      return {
        background: color,
        borderRadius: "0.5rem",
        boxShadow: "inset 0 0 10px rgba(255, 255, 255, 0.5)",
      };
    case "twist":
      return {
        background: color,
        animation: "heatWave 2s infinite ease-in-out",
        borderRadius: "0.5rem",
      };
    case "liquid":
      return {
        background: color,
        animation: "liquidWobble 3s ease-in-out infinite",
        borderRadius: "0.5rem",
      };
    default:
      return { background: color };
  }
};

export default getHoverStyle;
