import type { FC } from "react";
import type { ComponentProps } from "../base/base";
import formatString from "@src/utils/formatString";
import "./separator.scss";

const positions = {
    left: "flex-start",
    center: "center",
    right: "flex-end",
} as const;

const Separator: FC<ComponentProps> = ({ title, position = "center", theme }) => (
    <div
        className="menu_separator"
        style={{
            alignItems: positions[position],
            color: theme.colors.items.label,
            fontFamily: "var(--custom-menu-font, sans-serif)",
        }}
    >
        <span>{formatString(title ?? "")}</span>
    </div>
);

export default Separator;
