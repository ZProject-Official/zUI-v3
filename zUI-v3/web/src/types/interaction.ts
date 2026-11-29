export type InteractionAppearAnimation = "pop" | "fade" | "none";

export interface InteractionThemeProps {
  scale: number;
  inactive_scale: number;
  min_opacity: number;
  corner_radius: number;
  shadow: boolean;
  show_label_when_inactive: boolean;
  colors: {
    background: string;
    text: string;
    muted: string;
    primary: string;
    key_background: string;
    key_text: string;
  };
  font: string;
  animations: {
    appear: InteractionAppearAnimation;
    duration: number;
  };
}

export const DEFAULT_INTERACTION_THEME: InteractionThemeProps = {
  scale: 1,
  inactive_scale: 0.86,
  min_opacity: 0.45,
  corner_radius: 0.55,
  shadow: true,
  show_label_when_inactive: false,
  colors: {
    background: "rgba(15, 15, 18, 0.92)",
    text: "#F4F4F6",
    muted: "#ABABB5",
    primary: "#FF3837",
    key_background: "#1C1C21",
    key_text: "#FFFFFF",
  },
  font: "https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700&display=swap",
  animations: { appear: "pop", duration: 0.18 },
};

export interface InteractionDefinition {
  id: number;
  label: string;
  key: string;
  pad?: string;
  theme?: Partial<InteractionThemeProps>;
}

export interface InteractionFrameItem {
  id: number;
  x: number;
  y: number;
  p: number;
  a: boolean;
}

export const mergeInteractionTheme = (
  base: Partial<InteractionThemeProps> | undefined,
  override: Partial<InteractionThemeProps> | undefined
): InteractionThemeProps => ({
  ...DEFAULT_INTERACTION_THEME,
  ...base,
  ...override,
  colors: { ...DEFAULT_INTERACTION_THEME.colors, ...base?.colors, ...override?.colors },
  animations: { ...DEFAULT_INTERACTION_THEME.animations, ...base?.animations, ...override?.animations },
});
