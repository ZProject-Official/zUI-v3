import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FC } from "react";
import {
  getInfoInAnimation,
  getInfoOutAnimation,
  getInfoUpdateAnimation,
  infoAnimationTarget,
  infoTransition,
} from "@src/animations/info";
import type { InfoEntryProps, InfoPayloadProps } from "@src/types/info";
import { DEFAULT_THEME, type InfoThemeProps } from "@src/types/theme";
import formatString from "@src/utils/formatString";
import { useNuiEvent } from "@src/utils/useNuiEvent";
import "./info.scss";

interface InfoProps {
  app_theme: InfoThemeProps;
  editMode?: boolean;
}

const clampPercent = (value: string | number) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.min(100, parsed)) : 0;
};

const InfoRow: FC<{ entry: InfoEntryProps; theme: InfoThemeProps; index: number }> = ({
  entry,
  theme,
  index,
}) => {
  if (entry.type === "image") {
    return (
      <motion.figure
        className="info_image"
        layout
        initial={getInfoUpdateAnimation(theme.animations.onUpdate)}
        animate={infoAnimationTarget}
        transition={{ ...infoTransition, delay: index * 0.035 }}
      >
        <img src={String(entry.value)} alt="" draggable={false} />
        <figcaption>{formatString(entry.title)}</figcaption>
      </motion.figure>
    );
  }

  const valueKey = `${entry.type}-${entry.value}`;
  return (
    <motion.div
      className="info_row"
      layout
      initial={getInfoUpdateAnimation(theme.animations.onUpdate)}
      animate={infoAnimationTarget}
      transition={{ ...infoTransition, delay: index * 0.035 }}
    >
      <div className="info_row_title">{formatString(entry.title)}</div>
      <AnimatePresence mode="popLayout" initial={false}>
        {entry.type === "percent" ? (
          <motion.div
            className="info_percent"
            key={valueKey}
            initial={getInfoUpdateAnimation(theme.animations.onUpdate)}
            animate={infoAnimationTarget}
            exit={{ opacity: 0 }}
            transition={infoTransition}
          >
            <div className="info_percent_segments">
              {Array.from({ length: 10 }, (_, segment) => (
                <span
                  key={segment}
                  className={segment < Math.round(clampPercent(entry.value) / 10) ? "active" : ""}
                  style={{ backgroundColor: entry.color ?? theme.colors.primary }}
                />
              ))}
            </div>
            <span className="info_percent_value">{Math.round(clampPercent(entry.value))}%</span>
          </motion.div>
        ) : (
          <motion.div
            className="info_text_value"
            key={valueKey}
            initial={getInfoUpdateAnimation(theme.animations.onUpdate)}
            animate={infoAnimationTarget}
            exit={{ opacity: 0 }}
            transition={infoTransition}
          >
            {formatString(String(entry.value))}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

const PREVIEW_INFO: InfoPayloadProps = {
  title: "Notification d’exemple",
  subtitle: "Aperçu des informations",
  infos: [
    { type: "text", title: "Statut", value: "Disponible" },
    { type: "text", title: "Véhicule", value: "Sultan RS" },
    { type: "percent", title: "Carburant", value: 75 },
  ],
};

const Info: FC<InfoProps> = ({ app_theme, editMode = false }) => {
  const [payload, setPayload] = useState<InfoPayloadProps>();
  const [visible, setVisible] = useState(false);
  const [rotation, setRotation] = useState(0);
  const boxRef = useRef<HTMLElement>(null);
  const timeoutRef = useRef<number | undefined>(undefined);
  const theme = useMemo<InfoThemeProps>(
    () => ({
      ...DEFAULT_THEME.info,
      ...app_theme,
      ...(payload?.theme ?? {}),
      default_position: {
        ...DEFAULT_THEME.info.default_position,
        ...app_theme.default_position,
        ...payload?.theme?.default_position,
      },
      animations: {
        ...DEFAULT_THEME.info.animations,
        ...app_theme.animations,
        ...payload?.theme?.animations,
      },
      colors: {
        ...DEFAULT_THEME.info.colors,
        ...app_theme.colors,
        ...payload?.theme?.colors,
      },
    }),
    [app_theme, payload?.theme]
  );

  useNuiEvent<InfoPayloadProps>("zUIv3:webapp:info:show", (data) => {
    setPayload(data);
    setVisible(true);

    if (timeoutRef.current !== undefined) window.clearTimeout(timeoutRef.current);
    const duration = Math.max(0, data.duration ?? 500);
    if (duration > 0) {
      timeoutRef.current = window.setTimeout(() => setVisible(false), duration);
    }
  });

  useNuiEvent("zUIv3:webapp:info:hide", () => {
    if (timeoutRef.current !== undefined) window.clearTimeout(timeoutRef.current);
    setVisible(false);
  });

  useEffect(
    () => () => {
      if (timeoutRef.current !== undefined) window.clearTimeout(timeoutRef.current);
    },
    []
  );

  useEffect(() => {
    if (!theme.font) return;
    const selector = 'link[data-font="custom_info_font"]';
    let link = document.querySelector<HTMLLinkElement>(selector);
    if (!link) {
      link = document.createElement("link");
      link.rel = "stylesheet";
      link.dataset.font = "custom_info_font";
      document.head.appendChild(link);
    }
    link.href = theme.font;

    try {
      const family = new URL(theme.font).searchParams.get("family")?.split(":")[0];
      document.documentElement.style.setProperty(
        "--custom-info-font",
        family?.replace(/\+/g, " ") ?? "sans-serif"
      );
    } catch {
      document.documentElement.style.setProperty("--custom-info-font", "sans-serif");
    }
  }, [theme.font]);

  const displayPayload = editMode ? PREVIEW_INFO : payload;
  const shouldDisplay = editMode || (visible && payload !== undefined);

  useLayoutEffect(() => {
    const updateRotation = () => {
      if (!theme.perspective || !boxRef.current) {
        setRotation(0);
        return;
      }

      const rect = boxRef.current.getBoundingClientRect();
      const offset = (window.innerWidth / 2 - (rect.left + rect.width / 2)) / window.innerWidth;
      setRotation(Math.max(-8, Math.min(8, offset * 16)));
    };

    updateRotation();
    window.addEventListener("resize", updateRotation);
    return () => window.removeEventListener("resize", updateRotation);
  }, [shouldDisplay, theme.perspective]);

  return (
    <AnimatePresence>
      {shouldDisplay && displayPayload && (
        <motion.section
          ref={boxRef}
          className="info_box"
          initial={getInfoInAnimation(theme.animations.onOpen)}
          animate={{ ...infoAnimationTarget, rotateY: rotation }}
          exit={getInfoOutAnimation(theme.animations.onClose)}
          transition={infoTransition}
          style={{
            color: theme.colors.text,
            background: theme.colors.background,
            borderRadius: `${theme.corner_radius}em`,
            boxShadow: theme.shadow ? "0 8px 28px rgba(0, 0, 0, 0.38)" : "none",
            transformPerspective: theme.perspective ? 900 : undefined,
          }}
        >
          <header className="info_header">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={`${displayPayload.title}-${displayPayload.subtitle ?? ""}`}
                initial={getInfoUpdateAnimation(theme.animations.onUpdate)}
                animate={infoAnimationTarget}
                exit={{ opacity: 0 }}
                transition={infoTransition}
              >
                <h2>{formatString(displayPayload.title)}</h2>
                {displayPayload.subtitle && <p>{formatString(displayPayload.subtitle)}</p>}
              </motion.div>
            </AnimatePresence>
          </header>
          <motion.div className="info_content" layout>
            <AnimatePresence initial={false} mode="popLayout">
              {displayPayload.infos.map((entry, index) => (
                <InfoRow
                  entry={entry}
                  theme={theme}
                  index={index}
                  key={`${entry.type}-${entry.title}-${entry.value}-${index}`}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        </motion.section>
      )}
    </AnimatePresence>
  );
};

export default Info;
