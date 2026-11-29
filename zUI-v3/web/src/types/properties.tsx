export interface ItemPropertiesProps {
  IsDisabled?: boolean;
  Loading?: boolean;
  Color?: string;
  ShowPercentage?: boolean;
  RightLabel?: string;
  RightBadge?: string;
  LeftBadge?: string;
  opacity?: boolean;
  Shortcut?: string;
  ShortcutLabel?: string;
  Confirm?: boolean | string | Record<string, unknown>;
  Prefix?: string;
  Suffix?: string;
}
