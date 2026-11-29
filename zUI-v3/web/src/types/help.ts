import type { HelpThemeProps } from "./theme";

export interface HelpKeyProps {
  key: string;
  label?: string;
}

export interface HelpPayloadProps {
  theme_overrides?: Partial<HelpThemeProps>;
  id?: string;
  message?: string;
  keys: HelpKeyProps[];
  duration?: number;
  theme?: Partial<HelpThemeProps>;
}
