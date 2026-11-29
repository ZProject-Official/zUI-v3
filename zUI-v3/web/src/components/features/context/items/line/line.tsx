import type { FC } from "react";

import type { ContextComponentProps } from "../base/base";

import "./line.scss";

const ContextLine: FC<ContextComponentProps> = ({ colors, theme }) => {
  const background =
    colors && colors.length > 1
      ? `linear-gradient(to right, ${colors.join(", ")})`
      : (colors?.[0] ?? theme.colors.primary);

  return (
    <div className="context_line_container">
      <div className="context_line" style={{ background }} />
    </div>
  );
};

export default ContextLine;
