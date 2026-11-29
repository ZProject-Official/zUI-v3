import { AnimatePresence, motion } from "framer-motion";
import type { FC } from "react";
import Base, { type ComponentProps } from "../base/base";
import "./slider.scss";

const Slider: FC<ComponentProps> = (props) => {
  const percentage = Math.max(0, Math.min(100, props.percentage ?? 0));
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
      rightComponentWidth="45%"
      rightComponent={
        <div className="menu_slider">
          {props.properties?.ShowPercentage && (
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={percentage}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.15 }}
              >
                {percentage}%
              </motion.span>
            </AnimatePresence>
          )}
          <div className="menu_slider_track">
            <div
              className="menu_slider_progress"
              style={{
                width: `${percentage}%`,
                backgroundColor: props.theme.colors.primary,
              }}
            />
          </div>
        </div>
      }
    />
  );
};

export default Slider;
