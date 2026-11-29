import type { NotificationThemeProps } from "./theme";

export type NotificationKind = "info" | "success" | "warning" | "error";

export interface NotificationPayload {
  theme_overrides?: Partial<NotificationThemeProps>;
  id: string;
  title: string;
  description: string;
  type?: NotificationKind | { content?: string; color?: string };
  icon?: string;
  banner?: string;
  image?: string;
  duration?: number;
  theme?: Partial<NotificationThemeProps>;
}
