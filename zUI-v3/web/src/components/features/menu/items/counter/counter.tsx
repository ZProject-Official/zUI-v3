import { AnimatePresence, motion } from "framer-motion";
import type { FC } from "react";
import formatString from "@src/utils/formatString";
import Base, { type ComponentProps } from "../base/base";
import "../list/list.scss";
import "./counter.scss";

const Arrow: FC<{ direction: "left" | "right"; disabled: boolean }> = ({ direction, disabled }) => (
  <svg
    className={`menu_list_arrow menu_list_arrow_${direction}${disabled ? " menu_counter_arrow_disabled" : ""}`}
    viewBox="0 0 7 10"
    aria-hidden="true"
  >
    <path d="M1.5 1.25 5.25 5 1.5 8.75" fill="none" />
  </svg>
);

const formatCount = (value: number) => String(Math.round(value * 10000) / 10000);

const Counter: FC<ComponentProps> = (props) => {
  const properties = { IsDisabled: false, ...props.properties };
  const min = props.min ?? Number.NEGATIVE_INFINITY;
  const max = props.max ?? Number.POSITIVE_INFINITY;
  const count = props.count ?? 0;
  const direction = props.listDirection ?? 1;
  const label = `${properties.Prefix ?? ""}${formatCount(count)}${properties.Suffix ?? ""}`;

  return (
    <Base
      {...props}
      properties={properties}
      rightComponentWidth="30%"
      rightComponent={
        <div
          className={`menu_list menu_counter ${properties.IsDisabled ? "menu_list_disabled" : ""}`}
          style={{ color: props.theme.colors.items.label }}
        >
          <Arrow direction="left" disabled={count <= min} />
          <div className="menu_list_value menu_counter_value">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={count}
                initial={{ opacity: 0, y: direction * -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: direction * 6 }}
                transition={{ duration: 0.12, ease: "easeOut" }}
              >
                {formatString(label)}
              </motion.span>
            </AnimatePresence>
          </div>
          <Arrow direction="right" disabled={count >= max} />
        </div>
      }
    />
  );
};

export default Counter;
