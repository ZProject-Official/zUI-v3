import type { ItemPropertiesProps } from "../properties";

export type ItemType =
  | "accordion"
  | "button"
  | "checkbox"
  | "colorlist"
  | "colorpicker"
  | "counter"
  | "line"
  | "linkbutton"
  | "list"
  | "keybind"
  | "searchbar"
  | "separator"
  | "submenu"
  | "slider"
  | "textarea";

export type SeparatorPosition = "left" | "center" | "right";

export interface ItemProps {
  uid?: string;
  type: ItemType;
  title?: string;
  description?: string;
  properties?: ItemPropertiesProps;
  state?: boolean;
  colors?: string[];
  index?: number;
  listDirection?: 1 | -1;
  value?: string;
  link?: string;
  items?: Array<string | Record<string, unknown>>;
  placeholder?: string;
  position?: SeparatorPosition;
  percentage?: number;
  count?: number;
  min?: number;
  max?: number;
  step?: number;
  expanded?: boolean;
  accordionDepth?: number;
  accordionClosing?: boolean;
  accordionOffsetRows?: number;
}
