import { AnimatePresence, motion, useReducedMotion, type TargetAndTransition, type Variants } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FC } from "react";

import ItemBadge from "@src/components/shared/itemBadge/itemBadge";
import {
  mergeRadialTheme,
  type RadialInputPayload,
  type RadialOpenPayload,
  type RadialRingPayload,
  type RadialThemeProps,
} from "@src/types/radial";
import applyFont from "@src/utils/applyFont";
import { fetchNui } from "@src/utils/fetchNui";
import formatString from "@src/utils/formatString";
import { t, useLocale } from "@src/utils/i18n";
import { sendMessage } from "@src/utils/sendMessage";
import { useNuiEvent } from "@src/utils/useNuiEvent";
import {
  R_INDICATOR,
  R_PLATE,
  contentPosition,
  getRingMetrics,
  indexFromVector,
  indicatorPath,
  segmentAngle,
  segmentPath,
} from "./geometry";
import "./radial.scss";

interface RadialProps {
  app_theme: Partial<RadialThemeProps>;
}

const IN_ANIMATIONS: Record<string, TargetAndTransition> = {
  none: { opacity: 1 },
  fadeIn: { opacity: 0 },
  popIn: { opacity: 0, scale: 0.72 },
  spinIn: { opacity: 0, scale: 0.8, rotate: -40 },
};
const OUT_ANIMATIONS: Record<string, TargetAndTransition> = {
  none: { opacity: 0, transition: { duration: 0 } },
  fadeOut: { opacity: 0 },
  popOut: { opacity: 0, scale: 0.8 },
  spinOut: { opacity: 0, scale: 0.85, rotate: 30 },
};
const OPEN_TARGET: TargetAndTransition = { opacity: 1, scale: 1, rotate: 0 };
const OPEN_TRANSITION = { type: "spring", stiffness: 420, damping: 32, mass: 0.7 } as const;

type Direction = "in" | "out" | "none";
const ringVariants: Variants = {
  enter: (direction: Direction) =>
    direction === "none" ? { opacity: 1 } : { opacity: 0, scale: direction === "in" ? 0.86 : 1.12 },
  center: { opacity: 1, scale: 1, transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] } },
  exit: (direction: Direction) =>
    direction === "none"
      ? { opacity: 0, transition: { duration: 0 } }
      : { opacity: 0, scale: direction === "in" ? 1.14 : 0.86, transition: { duration: 0.14, ease: "easeIn" } },
};

const PAGE_LIMITS = { min: 3, max: 12 };

const playSound = (enabled: boolean, sound: "switch" | "enter" | "backspace") => {
  if (enabled) sendMessage("sounds:play", { sound });
};

const Radial: FC<RadialProps> = ({ app_theme }) => {
  useLocale();
  const reduceMotion = useReducedMotion();
  const [meta, setMeta] = useState<RadialOpenPayload>();
  const [ring, setRing] = useState<RadialRingPayload>();
  const [visible, setVisible] = useState(false);
  const [direction, setDirection] = useState<Direction>("none");
  const [page, setPage] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);
  const [centerHover, setCenterHover] = useState(false);
  const [indicator, setIndicator] = useState({ rotation: 0, snap: true });

  const theme = useMemo(() => mergeRadialTheme(app_theme, meta?.theme), [app_theme, meta?.theme]);

  useEffect(() => {
    if (theme.font) applyFont(theme, "radial");
  }, [theme.font]);

  const items = ring?.items ?? [];
  const pageSize = Math.round(Math.min(PAGE_LIMITS.max, Math.max(PAGE_LIMITS.min, theme.max_items || 8)));
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const pageItems = useMemo(
    () => items.slice(safePage * pageSize, safePage * pageSize + pageSize),
    [items, safePage, pageSize]
  );
  const metrics = useMemo(
    () => getRingMetrics(pageItems.length, theme.inner_radius, theme.gap),
    [pageItems.length, theme.inner_radius, theme.gap]
  );

  const live = useRef({ visible, ring, pageItems, metrics, hovered, centerHover, safePage, pageSize, pageCount, theme });
  live.current = { visible, ring, pageItems, metrics, hovered, centerHover, safePage, pageSize, pageCount, theme };
  const pendingRef = useRef<number | undefined>(undefined);
  const rotationRef = useRef<{ index: number | null; rotation: number }>({ index: null, rotation: 0 });

  const clearPending = () => {
    if (pendingRef.current !== undefined) window.clearTimeout(pendingRef.current);
    pendingRef.current = undefined;
  };
  const lock = () => {
    clearPending();
    pendingRef.current = window.setTimeout(() => (pendingRef.current = undefined), 500);
  };

  const resetHover = () => {
    rotationRef.current = { index: null, rotation: 0 };
    setHovered(null);
    setCenterHover(false);
  };

  const hover = useCallback((index: number | null, center = false) => {
    const state = live.current;
    setCenterHover(center);
    if (index === state.hovered) return;
    setHovered(index);
    if (index === null) {
      rotationRef.current.index = null;
      return;
    }

    const target = index * state.metrics.step;
    const previous = rotationRef.current;
    if (previous.index === null) {
      rotationRef.current = { index, rotation: target };
      setIndicator({ rotation: target, snap: true });
    } else {
      const delta = ((((target - previous.rotation) % 360) + 540) % 360) - 180;
      rotationRef.current = { index, rotation: previous.rotation + delta };
      setIndicator({ rotation: previous.rotation + delta, snap: false });
    }
    if (!state.pageItems[index]?.disabled) playSound(state.theme.sound, "switch");
  }, []);

  const select = useCallback((index: number | null) => {
    const state = live.current;
    if (pendingRef.current !== undefined || !state.ring || index === null) return;
    const item = state.pageItems[index];
    if (!item || item.disabled) return;
    lock();
    playSound(state.theme.sound, "enter");
    void fetchNui("zUIv3:webapp:radial:select", {
      index: state.safePage * state.pageSize + index + 1,
      depth: state.ring.depth,
    }).catch(() => undefined);
  }, []);

  const close = useCallback(() => {
    if (pendingRef.current !== undefined) return;
    lock();
    void fetchNui("zUIv3:webapp:radial:close").catch(() => undefined);
  }, []);

  const back = useCallback(() => {
    const state = live.current;
    if (pendingRef.current !== undefined || !state.ring) return;
    if (state.ring.depth <= 1) return close();
    lock();
    playSound(state.theme.sound, "backspace");
    void fetchNui("zUIv3:webapp:radial:back", { depth: state.ring.depth }).catch(() => undefined);
  }, [close]);

  const changePage = useCallback((delta: number) => {
    const state = live.current;
    if (state.pageCount <= 1) return;
    setPage((state.safePage + delta + state.pageCount) % state.pageCount);
    resetHover();
    playSound(state.theme.sound, "switch");
  }, []);

  const pointerToHover = useCallback(
    (clientX: number, clientY: number) => {
      const state = live.current;
      const cx = (window.innerWidth * state.theme.position.x) / 100;
      const cy = (window.innerHeight * state.theme.position.y) / 100;
      const radiusPx = (window.innerWidth * state.theme.size) / 200;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const deadzone = (state.metrics.rCenter / 100) * radiusPx;
      if (dx * dx + dy * dy < deadzone * deadzone) hover(null, true);
      else hover(indexFromVector(state.metrics, dx, dy));
    },
    [hover]
  );

  useNuiEvent<RadialOpenPayload>("zUIv3:webapp:radial:open", (data) => {
    clearPending();
    resetHover();
    setMeta(data);
    setRing(data);
    setPage(0);
    setDirection("none");
    setVisible(true);
  });

  useNuiEvent<RadialRingPayload>("zUIv3:webapp:radial:ring", (data) => {
    clearPending();
    resetHover();
    setDirection(data.direction ?? "none");
    setRing(data);
    if (data.direction !== "none") setPage(0);
  });

  useNuiEvent("zUIv3:webapp:radial:hide", () => {
    clearPending();
    setVisible(false);
  });

  useNuiEvent<RadialInputPayload>("zUIv3:webapp:radial:input", (input) => {
    const state = live.current;
    if (!state.visible) return;
    if (input.type === "stick") {
      hover(indexFromVector(state.metrics, input.x, input.y));
    } else if (input.type === "confirm") {
      if (state.hovered !== null) select(state.hovered);
    } else if (input.type === "back") {
      back();
    } else if (input.type === "release") {
      const item = state.hovered !== null ? state.pageItems[state.hovered] : undefined;
      if (item && !item.disabled) select(state.hovered);
      else close();
    }
  });

  useEffect(() => {
    if (!visible) return;

    const onMove = (event: MouseEvent) => pointerToHover(event.clientX, event.clientY);
    const onDown = (event: MouseEvent) => {
      if (event.button !== 0) return;
      const state = live.current;
      if (state.centerHover) back();
      else select(state.hovered);
    };
    const onContext = (event: MouseEvent) => {
      event.preventDefault();
      back();
    };
    const onWheel = (event: WheelEvent) => changePage(event.deltaY > 0 ? 1 : -1);
    const onKey = (event: KeyboardEvent) => {
      const state = live.current;
      const count = state.pageItems.length;
      if (event.key === "Escape") return close();
      if (event.key === "Backspace") return back();
      if (event.key === "Enter" || event.key === " ") return select(state.hovered);
      if (event.key === "PageDown") return changePage(1);
      if (event.key === "PageUp") return changePage(-1);
      if (/^[0-9]$/.test(event.key)) {
        const index = event.key === "0" ? 9 : Number(event.key) - 1;
        if (index < count) select(index);
        return;
      }
      const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
      if (step === 0 || count === 0) return;
      event.preventDefault();
      let next = state.hovered ?? (step > 0 ? -1 : 0);
      for (let i = 0; i < count; i++) {
        next = (next + step + count) % count;
        if (!state.pageItems[next].disabled) return hover(next);
      }
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mousedown", onDown);
    window.addEventListener("contextmenu", onContext);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("contextmenu", onContext);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
    };
  }, [visible, back, changePage, close, hover, pointerToHover, select]);

  useEffect(() => clearPending, []);

  const openFrom = reduceMotion ? IN_ANIMATIONS.fadeIn : IN_ANIMATIONS[theme.animations.onOpen] ?? IN_ANIMATIONS.popIn;
  const closeTo = reduceMotion ? OUT_ANIMATIONS.fadeOut : OUT_ANIMATIONS[theme.animations.onClose] ?? OUT_ANIMATIONS.popOut;

  const hoveredItem = hovered !== null ? pageItems[hovered] : undefined;
  const accent = hoveredItem?.color ?? theme.colors.primary;
  const depth = ring?.depth ?? 1;
  const ringTitle = ring?.title ?? meta?.radial_title;
  const ringKey = `${depth}:${(ring?.path ?? []).join("/")}:${safePage}`;
  const corner = Math.max(0, theme.corner_radius);

  const rootStyle = {
    "--radial-size": `${theme.size}vw`,
    "--radial-primary": theme.colors.primary,
    "--radial-accent": accent,
    "--radial-text": theme.colors.text,
    "--radial-muted": theme.colors.muted,
    "--radial-border": theme.colors.border,
    "--radial-background": theme.colors.background,
    "--radial-segment": theme.colors.segment,
    "--radial-segment-hover": theme.colors.segment_hover,
    "--radial-segment-disabled": theme.colors.segment_disabled,
  } as CSSProperties;

  return (
    <AnimatePresence>
      {visible && ring && (
        <motion.div
          className="radial_layer"
          style={rootStyle}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.16 } }}
          transition={{ duration: 0.16 }}
        >
          {theme.overlay && (
            <div
              className="radial_overlay"
              style={{
                background: `radial-gradient(circle at ${theme.position.x}% ${theme.position.y}%, ${theme.colors.overlay} 0%, transparent 70%)`,
              }}
            />
          )}

          <motion.div
            className="radial_box"
            style={{ left: `${theme.position.x}%`, top: `${theme.position.y}%` }}
            initial={openFrom}
            animate={OPEN_TARGET}
            exit={closeTo}
            transition={reduceMotion ? { duration: 0.12 } : OPEN_TRANSITION}
          >
            <div
              className={`radial_plate${theme.shadow ? " shadow" : ""}`}
              style={{ width: `${R_PLATE}%`, height: `${R_PLATE}%` }}
            />

            <svg className="radial_indicator_guide" viewBox="-100 -100 200 200" aria-hidden="true">
              <circle r={R_INDICATOR} />
            </svg>

            <AnimatePresence initial={false} custom={direction}>
              <motion.div
                key={ringKey}
                className="radial_ring"
                custom={direction}
                variants={reduceMotion ? undefined : ringVariants}
                initial="enter"
                animate="center"
                exit="exit"
              >
                <svg className="radial_svg" viewBox="-100 -100 200 200" aria-hidden="true">
                  {pageItems.length === 0 && (
                    <circle
                      className="radial_track"
                      r={(metrics.rIn + 87) / 2}
                      strokeWidth={87 - metrics.rIn}
                    />
                  )}
                  {pageItems.map((item, index) => {
                    const angle = (segmentAngle(metrics, index) * Math.PI) / 180;
                    const isHovered = hovered === index;
                    const pop = isHovered && !item.disabled && pageItems.length > 1 ? 2.4 : 0;
                    return (
                      <g
                        key={index}
                        className="radial_segment_reveal"
                        style={{ animationDelay: `${index * 22}ms` }}
                      >
                        <g
                          className={`radial_segment${isHovered ? " hovered" : ""}${item.disabled ? " disabled" : ""}`}
                          style={{
                            transform: `translate(${(Math.cos(angle) * pop).toFixed(2)}px, ${(Math.sin(angle) * pop).toFixed(2)}px)`,
                          }}
                        >
                          <path
                            d={segmentPath(metrics, index, theme.gap, corner)}
                            strokeWidth={corner}
                            fillRule="evenodd"
                          />
                          {item.submenu && (
                            <circle
                              className="radial_submenu_dot"
                              cx={(Math.cos(angle) * (87 - corner / 2 - 4.5)).toFixed(2)}
                              cy={(Math.sin(angle) * (87 - corner / 2 - 4.5)).toFixed(2)}
                              r={1.3}
                            />
                          )}
                        </g>
                      </g>
                    );
                  })}
                  {pageItems.length > 0 && (
                    <path
                      className={`radial_indicator${indicator.snap ? " snap" : ""}${hoveredItem && !hoveredItem.disabled ? " visible" : ""}`}
                      d={indicatorPath(metrics, theme.gap)}
                      style={{ transform: `rotate(${indicator.rotation}deg)` }}
                    />
                  )}
                </svg>

                {pageItems.map((item, index) => {
                  const position = contentPosition(metrics, index);
                  const width = ((87 - metrics.rIn) * 1.15) / 2;
                  return (
                    <div
                      key={index}
                      className={`radial_content${hovered === index ? " hovered" : ""}${item.disabled ? " disabled" : ""}`}
                      style={{
                        left: `${position.left}%`,
                        top: `${position.top}%`,
                        width: `${width}%`,
                        animationDelay: `${index * 22 + 40}ms`,
                        ...(hovered === index && item.color ? ({ "--radial-accent": item.color } as CSSProperties) : {}),
                      }}
                    >
                      {item.icon && <ItemBadge value={item.icon} className="radial_icon" />}
                      {theme.show_labels && <span className="radial_label">{formatString(item.label)}</span>}
                    </div>
                  );
                })}
              </motion.div>
            </AnimatePresence>

            <div
              className={`radial_center${centerHover ? " hovered" : ""}`}
              style={{ width: `${metrics.rCenter}%`, height: `${metrics.rCenter}%` }}
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div
                  key={hoveredItem ? `item:${hovered}:${hoveredItem.label}` : centerHover ? "center" : `title:${ringKey}`}
                  className="radial_center_inner"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.12 }}
                >
                  {hoveredItem && theme.show_center_label ? (
                    <>
                      <span className="radial_center_title">{formatString(hoveredItem.label)}</span>
                      {hoveredItem.disabled ? (
                        <span className="radial_center_description">{t("radial.disabled")}</span>
                      ) : (
                        hoveredItem.description && (
                          <span className="radial_center_description">{formatString(hoveredItem.description)}</span>
                        )
                      )}
                    </>
                  ) : centerHover || (!hoveredItem && !theme.show_center_label) ? (
                    <span className="radial_center_action">
                      <ItemBadge value={depth > 1 ? "FaArrowLeft" : "FaXmark"} className="radial_center_action_icon" />
                      <span>{depth > 1 ? t("radial.back") : t("radial.close")}</span>
                    </span>
                  ) : (
                    !hoveredItem && (
                      <>
                        {ring.path.length > 1 && (
                          <span className="radial_breadcrumb">
                            {formatString(ring.path.slice(0, -1).join("  ›  "))}
                          </span>
                        )}
                        {ringTitle && <span className="radial_center_title">{formatString(ringTitle)}</span>}
                        {pageItems.length === 0 && (
                          <span className="radial_center_description">{t("radial.empty")}</span>
                        )}
                        {depth > 1 && (
                          <span className="radial_back_hint">
                            <ItemBadge value="FaArrowLeft" className="radial_back_hint_icon" />
                            {t("radial.back")}
                          </span>
                        )}
                      </>
                    )
                  )}
                </motion.div>
              </AnimatePresence>

              {pageCount > 1 && (
                <div className="radial_pages" aria-label={t("radial.page", { current: safePage + 1, total: pageCount })}>
                  {Array.from({ length: pageCount }, (_, index) => (
                    <span key={index} className={index === safePage ? "active" : ""} />
                  ))}
                </div>
              )}
            </div>

          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default Radial;
