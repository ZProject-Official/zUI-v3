import Keycap from "@src/components/shared/keycap/keycap";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type FC } from "react";
import { getMenuInAnimation, getMenuOutAnimation, menuAnimationTarget, menuTransition } from "@src/animations/menu";
import type { HelpPayloadProps } from "@src/types/help";
import { DEFAULT_THEME, type HelpThemeProps } from "@src/types/theme";
import formatString from "@src/utils/formatString";
import { useNuiEvent } from "@src/utils/useNuiEvent";
import "./help.scss";

interface HelpProps {
  app_theme: HelpThemeProps;
  editMode?: boolean;
}

const PREVIEW_HELP: HelpPayloadProps = {
  keys: [{ key: "E", label: "Interagir" }, { key: "BACKSPACE", label: "Retour" }],
  message: "Interagir avec le véhicule",
};

const Help: FC<HelpProps> = ({ app_theme, editMode = false }) => {
  const [payload, setPayload] = useState<HelpPayloadProps>();
  const [visible, setVisible] = useState(false);
  const timeoutRef = useRef<number | undefined>(undefined);
  const theme = useMemo<HelpThemeProps>(() => ({
    ...DEFAULT_THEME.help,
    ...app_theme,
    ...(payload?.theme ?? {}),
    default_position: { ...DEFAULT_THEME.help.default_position, ...app_theme.default_position, ...payload?.theme?.default_position },
    animations: { ...DEFAULT_THEME.help.animations, ...app_theme.animations, ...payload?.theme?.animations },
    colors: { ...DEFAULT_THEME.help.colors, ...app_theme.colors, ...payload?.theme?.colors },
  }), [app_theme, payload?.theme]);

  useNuiEvent<HelpPayloadProps>("zUIv3:webapp:help:show", (data) => {
    setPayload(data);
    setVisible(true);
    if (timeoutRef.current !== undefined) window.clearTimeout(timeoutRef.current);
    if ((data.duration ?? 0) > 0) timeoutRef.current = window.setTimeout(() => setVisible(false), data.duration);
  });

  useNuiEvent<{ id?: string }>("zUIv3:webapp:help:hide", (data) => {
    if (data?.id && payload?.id && data.id !== payload.id) return;
    if (timeoutRef.current !== undefined) window.clearTimeout(timeoutRef.current);
    setVisible(false);
  });

  useEffect(() => () => {
    if (timeoutRef.current !== undefined) window.clearTimeout(timeoutRef.current);
  }, []);

  useEffect(() => {
    if (!theme.font) return;
    let link = document.querySelector<HTMLLinkElement>('link[data-font="custom_help_font"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "stylesheet";
      link.dataset.font = "custom_help_font";
      document.head.appendChild(link);
    }
    link.href = theme.font;
    try {
      const family = new URL(theme.font).searchParams.get("family")?.split(":")[0];
      document.documentElement.style.setProperty("--custom-help-font", family?.replace(/\+/g, " ") ?? "sans-serif");
    } catch {
      document.documentElement.style.setProperty("--custom-help-font", "sans-serif");
    }
  }, [theme.font]);

  const data = editMode ? PREVIEW_HELP : payload ?? PREVIEW_HELP;
  return (
    <AnimatePresence>
      {(visible || editMode) && (
        <motion.aside
          className="help_notification"
          initial={getMenuInAnimation(theme.animations.onOpen)}
          animate={menuAnimationTarget}
          exit={getMenuOutAnimation(theme.animations.onClose)}
          transition={menuTransition}
          style={
            {
              borderRadius: `${theme.corner_radius}rem`,
              backgroundColor: theme.colors.background,
              color: theme.colors.text,
              boxShadow: theme.shadow ? "0 8px 24px rgba(0, 0, 0, 0.24)" : "none",
              "--help-accent": theme.colors.primary,
            } as CSSProperties
          }
        >
          {data.message && <div className="help_message">{formatString(data.message)}</div>}
          {data.keys.length > 0 && (
            <div className="help_keys">
              {data.keys.map((entry, index) => {
                return (
                  <div className="help_key_group" key={`${entry.key}-${entry.label ?? ""}-${index}`}>
                    <Keycap value={entry.key} variant={theme.key_style}
                      style={{
                        borderRadius: `${theme.key_corner_radius}rem`,
                        backgroundColor: theme.key_style === "filled" ? theme.colors.key_background : "transparent",
                        color: theme.key_style === "outline" ? theme.colors.text : theme.colors.key_text,
                        borderColor: theme.key_style === "outline" ? theme.colors.primary : theme.colors.key_border,
                      }} />
                    {entry.label && <span className="help_key_label">{formatString(entry.label)}</span>}
                  </div>
                );
              })}
            </div>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
};

export default Help;
