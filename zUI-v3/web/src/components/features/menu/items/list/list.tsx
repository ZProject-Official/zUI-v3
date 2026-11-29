import { AnimatePresence, motion } from "framer-motion";
import { useLayoutEffect, useRef, useState, type FC } from "react";
import formatString from "@src/utils/formatString";
import Base, { type ComponentProps } from "../base/base";
import "./list.scss";

const getItemLabel = (item: string | Record<string, unknown> | undefined) => {
  if (typeof item === "string") return item;
  if (!item) return "";

  const value = item.label ?? item.title ?? item.name ?? item.value;
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
};

const Arrow: FC<{ direction: "left" | "right" }> = ({ direction }) => (
  <svg
    className={`menu_list_arrow menu_list_arrow_${direction}`}
    viewBox="0 0 7 10"
    aria-hidden="true"
  >
    <path d="M1.5 1.25 5.25 5 1.5 8.75" fill="none" />
  </svg>
);

const ScrollingLabel: FC<{ label: string; speed: number }> = ({ label, speed }) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [scrollDistance, setScrollDistance] = useState(0);

  useLayoutEffect(() => {
    const measure = () => {
      if (!viewportRef.current || !trackRef.current || !textRef.current) return;

      const textWidth = textRef.current.scrollWidth;
      const gap = Number.parseFloat(getComputedStyle(trackRef.current).columnGap) || 0;
      setScrollDistance(textWidth > viewportRef.current.clientWidth ? textWidth + gap : 0);
    };

    measure();
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);

    return () => {
      window.removeEventListener("resize", measure);
    };
  }, [label]);

  const pixelsPerSecond = Math.max(1, speed);

  return (
    <div ref={viewportRef} className="menu_list_value_viewport">
      <motion.div
        ref={trackRef}
        className={`menu_list_value_track ${scrollDistance > 0 ? "is_scrolling" : ""}`}
        animate={scrollDistance > 0 ? { x: [0, -scrollDistance] } : { x: 0 }}
        transition={
          scrollDistance > 0
            ? {
              duration: scrollDistance / pixelsPerSecond,
              ease: "linear",
              repeat: Infinity,
            }
            : { duration: 0 }
        }
      >
        <span ref={textRef}>{formatString(label)}</span>
        {scrollDistance > 0 && <span aria-hidden="true">{formatString(label)}</span>}
      </motion.div>
    </div>
  );
};

const ListItem: FC<ComponentProps> = (props) => {
  const items = props.items ?? [];
  const index = Math.max(1, Math.min(items.length || 1, props.index ?? 1));
  const label = getItemLabel(items[index - 1]);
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
      rightComponentWidth="30%"
      rightComponent={
        <div
          className={`menu_list ${properties.IsDisabled ? "menu_list_disabled" : ""}`}
          style={{ color: props.theme.colors.items.label }}
        >
          <Arrow direction="left" />
          <div className="menu_list_value">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={`${index}-${label}`}
                initial={{ opacity: 0, x: direction * 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -8 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
              >
                <ScrollingLabel label={label} speed={props.theme.list_scroll_speed} />
              </motion.span>
            </AnimatePresence>
          </div>
          <Arrow direction="right" />
        </div>
      }
    />
  );
};

export default ListItem;
