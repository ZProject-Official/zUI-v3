import type { FC } from "react";

import type { ContextComponentProps } from "../base/base";
import formatString from "@src/utils/formatString";

import "./separator.scss";

const positions = {
  left: "flex-start",
  center: "center",
  right: "flex-end",
} as const;

const ContextSeparator: FC<ContextComponentProps> = ({
  title,
  position = "center",
  theme,
}) => (
  <div
    className="context_separator"
    style={{
      alignItems: positions[position],
      color: theme.colors.items.label,
      fontFamily: "var(--custom-context-font, sans-serif)",
    }}
  >
    <span>{formatString(title ?? "")}</span>
  </div>
);

export default ContextSeparator;
