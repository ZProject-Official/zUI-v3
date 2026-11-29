export type InfoEntryType = "text" | "percent" | "image";

export interface InfoEntryProps {
  type: InfoEntryType;
  title: string;
  value: string | number;
  color?: string;
}

export interface InfoPayloadProps {
  title: string;
  subtitle?: string;
  infos: InfoEntryProps[];
  theme?: Partial<import("./theme").InfoThemeProps>;
  duration?: number;
}
