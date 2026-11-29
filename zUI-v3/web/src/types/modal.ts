import type { ModalThemeProps } from "./theme";

export type ModalInputType =
  | "text"
  | "password"
  | "number"
  | "date"
  | "textarea"
  | "checkbox"
  | "colorpicker"
  | "select"
  | "range";

export interface ModalSelectOption {
  label: string;
  value: string | number;
  description?: string;
}

export interface ModalInputProps {
  type: ModalInputType;
  key?: string;
  name: string;
  label?: string;
  description?: string;
  placeholder?: string;
  isRequired?: boolean;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  step?: number;
  format?: string;
  defaultValue?: string | number | boolean;
  options?: Array<ModalSelectOption | string | number>;
  presets?: string[];
}

export type ModalThemeOverrides = Omit<
  Partial<ModalThemeProps>,
  "colors" | "typography" | "animations"
> & {
  colors?: Partial<ModalThemeProps["colors"]>;
  typography?: Partial<ModalThemeProps["typography"]>;
  animations?: Partial<ModalThemeProps["animations"]>;
  PrincipalColor?: string;
  backgroundColor?: string;
  inputColor?: string;
  inputTextColor?: string;
  color?: string;
  borderRadius?: number;
};

export interface ModalPayload {
  request_id: string;
  title: string;
  description?: string;
  inputs: ModalInputProps[];
  submit_label: string;
  cancel_label: string;
  closable: boolean;
  danger?: boolean;
  theme?: Partial<ModalThemeProps>;
  styles?: ModalThemeOverrides;
}

export type ModalValues = Record<string, string | number | boolean>;
