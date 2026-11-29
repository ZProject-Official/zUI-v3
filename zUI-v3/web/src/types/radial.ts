export type RadialInAnimationName = "none" | "fadeIn" | "popIn" | "spinIn";
export type RadialOutAnimationName = "none" | "fadeOut" | "popOut" | "spinOut";
export type RadialMode = "hold" | "toggle";

export interface RadialThemeProps {
  size: number;
  inner_radius: number;
  gap: number;
  corner_radius: number;
  max_items: number;
  position: { x: number; y: number };
  show_center_label: boolean;
  show_labels: boolean;
  overlay: boolean;
  shadow: boolean;
  sound: boolean;
  animations: {
    onOpen: RadialInAnimationName;
    onClose: RadialOutAnimationName;
  };
  colors: {
    overlay: string;
    background: string;
    segment: string;
    segment_hover: string;
    segment_disabled: string;
    primary: string;
    text: string;
    muted: string;
    border: string;
  };
  font: string;
}

export interface RadialItemProps {
  label: string;
  icon?: string;
  description?: string;
  color?: string;
  disabled?: boolean;
  submenu?: boolean;
}

export interface RadialRingPayload {
  depth: number;
  title?: string;
  path: string[];
  items: RadialItemProps[];
  direction?: "in" | "out" | "none";
}

export interface RadialOpenPayload extends RadialRingPayload {
  uid: string;
  radial_title?: string;
  mode: RadialMode;
  holding: boolean;
  theme?: Partial<RadialThemeProps>;
}

export type RadialInputPayload =
  | { type: "stick"; x: number; y: number }
  | { type: "confirm" }
  | { type: "back" }
  | { type: "release" };

export const DEFAULT_RADIAL_THEME: RadialThemeProps = {
  size: 25,
  inner_radius: 0.42,
  gap: 2.2,
  corner_radius: 2.2,
  max_items: 8,
  position: { x: 50, y: 50 },
  show_center_label: true,
  show_labels: true,
  overlay: true,
  shadow: true,
  sound: true,
  animations: { onOpen: "popIn", onClose: "popOut" },
  colors: {
    overlay: "rgba(6, 6, 8, 0.45)",
    background: "rgba(15, 15, 18, 0.92)",
    segment: "#1C1C21",
    segment_hover: "#2A2A31",
    segment_disabled: "#141417",
    primary: "#FF3837",
    text: "#F4F4F6",
    muted: "#ABABB5",
    border: "rgba(255, 255, 255, 0.06)",
  },
  font: "https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700&display=swap",
};

export const mergeRadialTheme = (
  ...themes: (Partial<RadialThemeProps> | undefined)[]
): RadialThemeProps =>
  themes.reduce<RadialThemeProps>(
    (acc, theme) =>
      theme
        ? {
            ...acc,
            ...theme,
            position: { ...acc.position, ...theme.position },
            animations: { ...acc.animations, ...theme.animations },
            colors: { ...acc.colors, ...theme.colors },
          }
        : acc,
    DEFAULT_RADIAL_THEME
  );
