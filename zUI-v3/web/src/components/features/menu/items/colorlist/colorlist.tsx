import { AnimatePresence, motion } from "framer-motion";
import type { FC } from "react";
import Base, { type ComponentProps } from "../base/base";
import "./colorlist.scss";

const Arrow: FC<{ direction: "left" | "right" }> = ({ direction }) => (
  <svg
    className={`menu_colorlist_arrow menu_colorlist_arrow_${direction}`}
    viewBox="0 0 7 10"
    aria-hidden="true"
  >
    <path d="M1.5 1.25 5.25 5 1.5 8.75" fill="none" />
  </svg>
);

const ColorList: FC<ComponentProps> = (props) => {
  const colors = props.colors ?? [];
  const index = Math.max(1, Math.min(colors.length || 1, props.index ?? 1));
  const color = colors[index - 1] ?? "transparent";
  const direction = props.listDirection ?? 1;
  const properties = {
    IsDisabled: false,
    RightLabel: "",
    RightBadge: "",
    LeftBadge: "",
    ...props.properties,
  };

  return (
    <Base
      {...props}
      properties={properties}
      rightComponentWidth="17%"
      rightComponent={
        <div
          className={`menu_colorlist ${properties.IsDisabled ? "menu_colorlist_disabled" : ""}`}
          style={{ color: props.theme.colors.items.label }}
        >
          <Arrow direction="left" />
          <div className="menu_colorlist_viewport">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={`${index}-${color}`}
                className="menu_colorlist_swatch"
                style={{ background: color }}
                initial={{ opacity: 0, x: direction * 8, scale: 0.75 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: direction * -8, scale: 0.75 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
              />
            </AnimatePresence>
          </div>
          <Arrow direction="right" />
        </div>
      }
    />
  );
};

export default ColorList;
