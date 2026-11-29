import { AnimatePresence, motion, useAnimationControls, useReducedMotion, type TargetAndTransition } from "framer-motion";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FC } from "react";
import Keycap from "@src/components/shared/keycap/keycap";
import {
  DEFAULT_SKILLCHECK_THEME,
  type SkillCheckPressPayload,
  type SkillCheckStartPayload,
  type SkillCheckThemeProps,
} from "@src/types/skillcheck";
import applyFont from "@src/utils/applyFont";
import { fetchNui } from "@src/utils/fetchNui";
import formatString from "@src/utils/formatString";
import { isEnvBrowser } from "@src/utils/misc";
import { useNuiEvent } from "@src/utils/useNuiEvent";
import "./skillcheck.scss";

const FEEDBACK_MS = 400;
const MIN_ZONE_START = 70;
const END_MARGIN = 20;

type Feedback = "success" | "fail" | null;

const OPEN: Record<string, TargetAndTransition> = {
  scaleIn: { opacity: 0, scale: 0.85 },
  fadeIn: { opacity: 0 },
  slideUp: { opacity: 0, y: 24 },
  none: { opacity: 1 },
};
const CLOSE: Record<string, TargetAndTransition> = {
  scaleOut: { opacity: 0, scale: 0.85 },
  fadeOut: { opacity: 0 },
  slideDown: { opacity: 0, y: 24 },
  none: { opacity: 0, transition: { duration: 0 } },
};

const randomZoneStart = (areaSize: number) => {
  const max = Math.max(MIN_ZONE_START, 360 - areaSize - END_MARGIN);
  return MIN_ZONE_START + Math.random() * (max - MIN_ZONE_START);
};

const playSound = (sound: "enter" | "backspace") =>
  window.postMessage({ type: "sounds:play", data: { sound } }, "*");

const SkillCheck: FC<{ app_theme?: Partial<SkillCheckThemeProps> }> = ({ app_theme }) => {
  const [session, setSession] = useState<SkillCheckStartPayload>();
  const [visible, setVisible] = useState(false);
  const [roundIndex, setRoundIndex] = useState(0);
  const [zoneStart, setZoneStart] = useState(0);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const reducedMotion = useReducedMotion();
  const pulse = useAnimationControls();

  const needleRef = useRef<SVGGElement>(null);
  const frameRef = useRef<number>();
  const timeoutRef = useRef<number>();
  const startRef = useRef(0);
  const runningRef = useRef(false);
  const sessionRef = useRef<SkillCheckStartPayload>();
  const roundRef = useRef(0);
  const zoneRef = useRef(0);

  const theme = useMemo<SkillCheckThemeProps>(() => {
    const payload = session?.theme ?? {};
    return {
      ...DEFAULT_SKILLCHECK_THEME,
      ...app_theme,
      ...payload,
      position: { ...DEFAULT_SKILLCHECK_THEME.position, ...app_theme?.position, ...payload.position },
      colors: { ...DEFAULT_SKILLCHECK_THEME.colors, ...app_theme?.colors, ...payload.colors },
      animations: { ...DEFAULT_SKILLCHECK_THEME.animations, ...app_theme?.animations, ...payload.animations },
    };
  }, [app_theme, session?.theme]);

  useEffect(() => {
    if (theme.font) applyFont(theme, "skillcheck");
  }, [theme.font]);

  const setNeedle = (angle: number) => {
    needleRef.current?.setAttribute("transform", `rotate(${angle} 50 50)`);
  };

  const stopLoop = () => {
    runningRef.current = false;
    if (frameRef.current !== undefined) cancelAnimationFrame(frameRef.current);
    frameRef.current = undefined;
  };

  const clearTimer = () => {
    if (timeoutRef.current !== undefined) window.clearTimeout(timeoutRef.current);
    timeoutRef.current = undefined;
  };

  const themeRef = useRef(theme);
  themeRef.current = theme;
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  const resolveRound = useCallback((success: boolean) => {
    const current = sessionRef.current;
    if (!current || !runningRef.current) return;
    stopLoop();

    const index = roundRef.current;
    const isLast = index + 1 >= current.rounds.length;
    const t = themeRef.current;
    setFeedback(success ? "success" : "fail");
    if (t.sound) playSound(success ? "enter" : "backspace");
    if (t.animations.feedback && !reducedMotionRef.current) {
      void pulse.start({ scale: [1, success ? 1.06 : 0.95, 1], transition: { duration: 0.28, ease: "easeOut" } });
    }
    void fetchNui("zUIv3:webapp:skillcheck:round", { id: current.id, round: index + 1, success }).catch(() => undefined);

    clearTimer();
    timeoutRef.current = window.setTimeout(() => {
      if (sessionRef.current?.id !== current.id) return;
      if (success && !isLast) {
        roundRef.current = index + 1;
        setRoundIndex(index + 1);
      } else {
        sessionRef.current = undefined;
        setVisible(false);
      }
    }, FEEDBACK_MS);
  }, [pulse]);

  useLayoutEffect(() => {
    const current = sessionRef.current;
    if (!visible || !current) return;
    const round = current.rounds[roundIndex];
    if (!round) return;

    const zone = randomZoneStart(round.area_size);
    zoneRef.current = zone;
    setZoneStart(zone);
    setFeedback(null);
    setNeedle(0);

    startRef.current = performance.now();
    runningRef.current = true;
    const tick = (now: number) => {
      if (!runningRef.current) return;
      const angle = ((now - startRef.current) / round.duration) * 360;
      if (angle >= 360) {
        setNeedle(360);
        resolveRound(false);
        return;
      }
      setNeedle(angle);
      frameRef.current = requestAnimationFrame(tick);
    };
    frameRef.current = requestAnimationFrame(tick);
    return stopLoop;
  }, [visible, session?.id, roundIndex, resolveRound]);

  useNuiEvent<SkillCheckStartPayload>("zUIv3:webapp:skillcheck:start", (data) => {
    if (!data?.id || !Array.isArray(data.rounds) || data.rounds.length === 0) return;
    stopLoop();
    clearTimer();
    sessionRef.current = data;
    roundRef.current = 0;
    setSession(data);
    setRoundIndex(0);
    setVisible(true);
  });

  const handlePress = useCallback((data: SkillCheckPressPayload) => {
    const current = sessionRef.current;
    if (!current || data?.id !== current.id || !runningRef.current) return;
    const round = current.rounds[roundRef.current];
    const angle = ((performance.now() - startRef.current) / round.duration) * 360;
    const zone = zoneRef.current;
    resolveRound(data.key === round.key && angle >= zone && angle <= zone + round.area_size);
  }, [resolveRound]);

  useNuiEvent<SkillCheckPressPayload>("zUIv3:webapp:skillcheck:press", handlePress);

  useNuiEvent<{ id: string }>("zUIv3:webapp:skillcheck:stop", (data) => {
    if (!sessionRef.current || (data?.id && data.id !== sessionRef.current.id)) return;
    stopLoop();
    clearTimer();
    sessionRef.current = undefined;
    setVisible(false);
  });

  useEffect(() => {
    if (!isEnvBrowser()) return;
    const onKey = (event: KeyboardEvent) => {
      const id = sessionRef.current?.id;
      if (!id || event.repeat) return;
      handlePress({ id, key: event.key === " " ? "SPACE" : event.key.toUpperCase() });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handlePress]);

  useEffect(() => () => { stopLoop(); clearTimer(); }, []);

  const round = session?.rounds[roundIndex];
  const total = session?.rounds.length ?? 0;
  const stroke = Math.max(1, Math.min(20, theme.stroke_width));
  const radius = 50 - stroke / 2 - 4;
  const circumference = 2 * Math.PI * radius;
  const zoneLength = round ? (Math.min(round.area_size, 360) / 360) * circumference : 0;
  const stateColor = feedback === "success" ? theme.colors.success : feedback === "fail" ? theme.colors.fail : undefined;
  const openAnim = reducedMotion ? OPEN.fadeIn : OPEN[theme.animations.onOpen] ?? OPEN.scaleIn;
  const closeAnim = reducedMotion ? CLOSE.fadeOut : CLOSE[theme.animations.onClose] ?? CLOSE.fadeOut;

  return (
    <AnimatePresence>
      {visible && session && round && (
        <motion.section
          key={session.id}
          className="skillcheck"
          role="status"
          aria-live="polite"
          initial={openAnim}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={closeAnim}
          transition={{ duration: 0.18, ease: "easeOut" }}
          style={{
            left: theme.position.x,
            top: theme.position.y,
            color: theme.colors.text,
          }}
        >
          {session.title && <div className="skillcheck_title">{formatString(session.title)}</div>}
          <motion.div
            className={`skillcheck_dial${feedback ? ` is-${feedback}` : ""}`}
            animate={pulse}
            style={{
              width: `${theme.size}em`,
              height: `${theme.size}em`,
              filter: theme.shadow ? "drop-shadow(0 8px 20px rgba(0, 0, 0, 0.38))" : undefined,
            }}
          >
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="50" fill={theme.colors.background} />
              <circle
                className="skillcheck_track"
                cx="50" cy="50" r={radius}
                fill="none"
                stroke={stateColor ?? theme.colors.track}
                strokeOpacity={stateColor ? 0.28 : 1}
                strokeWidth={stroke}
              />
              <circle
                className="skillcheck_zone"
                cx="50" cy="50" r={radius}
                fill="none"
                stroke={stateColor ?? theme.colors.zone}
                strokeWidth={stroke}
                strokeDasharray={`${zoneLength} ${circumference}`}
                transform={`rotate(${zoneStart - 90} 50 50)`}
              />
              <g ref={needleRef} transform="rotate(0 50 50)">
                <line
                  x1="50" y1={50 - radius - stroke / 2 - 2}
                  x2="50" y2={50 - radius + stroke / 2 + 3}
                  stroke={stateColor ?? theme.colors.needle}
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </g>
            </svg>
            <div className="skillcheck_center">
              <Keycap
                value={round.label}
                style={{
                  color: stateColor ?? theme.colors.text,
                  background: theme.colors.key_background,
                  borderColor: theme.colors.key_border,
                  borderRadius: "0.4rem",
                  fontSize: "0.8rem",
                  minWidth: "2.1rem",
                  minHeight: "2.05rem",
                }}
              />
            </div>
          </motion.div>
          {(session.label || total > 1) && (
            <div className="skillcheck_footer">
              {session.label && <div className="skillcheck_label" style={{ color: theme.colors.muted }}>{formatString(session.label)}</div>}
              {total > 1 && (
                <div className="skillcheck_rounds" aria-label={`${roundIndex + 1}/${total}`}>
                  {session.rounds.map((_, index) => (
                    <span
                      key={index}
                      style={{
                        background:
                          index < roundIndex || (index === roundIndex && feedback === "success")
                            ? theme.colors.success
                            : index === roundIndex && feedback === "fail"
                              ? theme.colors.fail
                              : index === roundIndex
                                ? theme.colors.zone
                                : theme.colors.track,
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </motion.section>
      )}
    </AnimatePresence>
  );
};

export default SkillCheck;
