import type { FC } from "react";
import type { ComponentProps } from "../base/base";
import "./line.scss";

const Line: FC<ComponentProps> = ({ colors, theme }) => {
  const background =
    colors && colors.length > 1
      ? `linear-gradient(to right, ${colors.join(", ")})`
      : (colors?.[0] ?? theme.colors.primary);

  return (
    <div className="menu_line_container">
      <div className="menu_line" style={{ background }} />
    </div>
  );
};

export default Line;
