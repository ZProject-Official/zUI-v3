export type SkillCheckOpenAnimation = "scaleIn" | "fadeIn" | "slideUp" | "none";
export type SkillCheckCloseAnimation = "scaleOut" | "fadeOut" | "slideDown" | "none";

export interface SkillCheckThemeProps {
  size: number;
  stroke_width: number;
  position: { x: string; y: string };
  shadow: boolean;
  colors: {
    background: string;
    track: string;
    zone: string;
    needle: string;
    text: string;
    muted: string;
    key_background: string;
    key_border: string;
    success: string;
    fail: string;
  };
  font: string;
  animations: {
    onOpen: SkillCheckOpenAnimation;
    onClose: SkillCheckCloseAnimation;
    feedback: boolean;
  };
  sound: boolean;
}

export interface SkillCheckRoundProps {
  area_size: number;
  duration: number;
  key: string;
  label: string;
}

export interface SkillCheckStartPayload {
  id: string;
  rounds: SkillCheckRoundProps[];
  title?: string;
  label?: string;
  theme?: Partial<SkillCheckThemeProps>;
}

export interface SkillCheckPressPayload {
  id: string;
  key: string;
}

export const DEFAULT_SKILLCHECK_THEME: SkillCheckThemeProps = {
  size: 7.5,
  stroke_width: 7,
  position: { x: "50%", y: "76%" },
  shadow: true,
  colors: {
    background: "rgba(15, 15, 18, 0.92)",
    track: "rgba(255, 255, 255, 0.08)",
    zone: "#FF3837",
    needle: "#F4F4F6",
    text: "#F4F4F6",
    muted: "#ABABB5",
    key_background: "#1C1C21",
    key_border: "rgba(255, 255, 255, 0.12)",
    success: "#4ADE9B",
    fail: "#FF6B81",
  },
  font: "https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700&display=swap",
  animations: {
    onOpen: "scaleIn",
    onClose: "fadeOut",
    feedback: true,
  },
  sound: true,
};
