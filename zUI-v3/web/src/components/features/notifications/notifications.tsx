import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FC,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useIsPresent } from "framer-motion";
import { DEFAULT_THEME, type NotificationThemeProps } from "@src/types/theme";
import type { NotificationKind, NotificationPayload } from "@src/types/notifications";
import { getMenuInAnimation, getMenuOutAnimation, menuAnimationTarget } from "@src/animations/menu";
import { useNuiEvent } from "@src/utils/useNuiEvent";
import applyFont from "@src/utils/applyFont";
import formatString from "@src/utils/formatString";
import previewBanner from "@src/assets/notification-banner.svg";
import "./notifications.scss";
import { t, useLocale } from "@src/utils/i18n";

interface NotificationEntry extends NotificationPayload {
  revision: number;
}
interface NotificationsProps {
  app_theme?: NotificationThemeProps;
  editMode?: boolean;
}

const NOTIFICATION_KINDS: NotificationKind[] = ["info", "success", "warning", "error"];
const getKindLabel = (kind: NotificationKind) => t(`notifications.${kind}`);
const MAX_NOTIFICATIONS = 50;
const PREVIEWS: NotificationEntry[] = [
  {
    id: "preview-announcement",
    revision: 0,
    title: "Bienvenue sur le serveur",
    description: "Les annonces importantes et les nouveautés vous attendent ici.",
    type: { content: "Annonce" },
    banner: previewBanner,
    duration: 5000,
  },
  {
    id: "preview-success",
    revision: 0,
    title: "Véhicule récupéré",
    description: "Votre véhicule est disponible à la sortie du garage.",
    type: "success",
    duration: 5000,
  },
];

const resolveTheme = (
  base?: Partial<NotificationThemeProps>,
  override?: Partial<NotificationThemeProps>
): NotificationThemeProps => ({
  ...DEFAULT_THEME.notifications,
  ...base,
  ...override,
  colors: { ...DEFAULT_THEME.notifications.colors, ...base?.colors, ...override?.colors },
  animations: {
    ...DEFAULT_THEME.notifications.animations,
    ...base?.animations,
    ...override?.animations,
  },
});

const text = (value: string) =>
  formatString(value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"));

const StatusIcon: FC<{ kind: NotificationKind }> = ({ kind }) => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    {kind === "success" ? (
      <path d="m5 12 4 4L19 6" />
    ) : kind === "error" ? (
      <>
        <circle cx="12" cy="12" r="8" />
        <path d="m9 9 6 6m0-6-6 6" />
      </>
    ) : kind === "warning" ? (
      <>
        <path d="m12 3 10 17H2L12 3Z" />
        <path d="M12 9v4m0 3v.1" />
      </>
    ) : (
      <>
        <circle cx="12" cy="12" r="8" />
        <path d="M12 11v6m0-10v.1" />
      </>
    )}
  </svg>
);

const Media: FC<{ src: string; className: string; fallback?: ReactNode }> = ({
  src,
  className,
  fallback = null,
}) => {
  const [failedSource, setFailedSource] = useState<string>();
  return failedSource === src ? (
    fallback
  ) : (
    <img
      className={className}
      src={src}
      alt=""
      draggable={false}
      onError={() => setFailedSource(src)}
    />
  );
};

const NotificationCard = forwardRef<
  HTMLElement,
  {
    entry: NotificationEntry;
    baseTheme: NotificationThemeProps;
    preview?: boolean;
    maxHeight?: number;
    onExpire: (id: string, revision: number) => void;
  }
>(({ entry, baseTheme, preview = false, maxHeight, onExpire }, ref) => {
  const isPresent = useIsPresent();
  const theme = useMemo(() => resolveTheme(baseTheme, entry.theme), [baseTheme, entry.theme]);
  const kind = typeof entry.type === "string" && NOTIFICATION_KINDS.includes(entry.type as NotificationKind) ? (entry.type as NotificationKind) : "info";
  const customType = typeof entry.type === "object" ? entry.type : undefined;
  const accent = customType?.color || (kind === "info" ? theme.colors.primary : theme.colors[kind]);
  const label = customType?.content || (entry.type ? getKindLabel(kind) : undefined);
  const rawDuration = entry.duration ?? theme.duration;
  const duration = Number.isFinite(rawDuration)
    ? Math.max(0, Math.min(rawDuration, 2147483647))
    : 5000;

  useEffect(() => {
    if (preview || !isPresent || duration === 0) return;
    const timer = window.setTimeout(() => onExpire(entry.id, entry.revision), duration);
    return () => window.clearTimeout(timer);
  }, [entry.id, entry.revision, duration, preview, isPresent, onExpire]);

  useEffect(() => {
    if (!theme.font || theme.font === baseTheme.font) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = theme.font;
    document.head.appendChild(link);
    return () => link.remove();
  }, [theme.font, baseTheme.font]);

  let fontFamily = "var(--custom-notifications-font, sans-serif)";
  try {
    const family = new URL(theme.font).searchParams.get("family")?.split(":")[0];
    if (family) fontFamily = `"${family.replace(/\+/g, " ")}", sans-serif`;
  } catch {
  }

  const fallbackIcon = <StatusIcon kind={kind} />;
  return (
    <motion.article
      ref={ref}
      className="notification_card"
      data-notification-id={entry.id}
      layout="position"
      initial={
        preview || theme.animations.onOpen === "none"
          ? false
          : getMenuInAnimation(theme.animations.onOpen)
      }
      animate={menuAnimationTarget}
      exit={
        theme.animations.onClose === "none"
          ? { opacity: 0, transition: { duration: 0 } }
          : getMenuOutAnimation(theme.animations.onClose)
      }
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1], layout: { duration: 0.3 } }}
      style={
        {
          "--notification-accent": accent,
          "--notification-muted": theme.colors.muted,
          color: theme.colors.text,
          backgroundColor: theme.colors.background,
          borderRadius: `${theme.corner_radius}rem`,
          boxShadow: theme.shadow ? "0 8px 24px rgba(0, 0, 0, 0.24)" : "none",
          fontFamily,
          maxHeight,
          overflowY: maxHeight ? "auto" : undefined,
        } as CSSProperties
      }
    >
      {entry.banner && <Media src={entry.banner} className="notification_banner" />}
      <div className="notification_body">
        <div className="notification_heading">
          <div className={`notification_icon${entry.icon ? " notification_icon--image" : ""}`}>
            {entry.icon ? (
              <Media src={entry.icon} className="notification_icon_image" fallback={fallbackIcon} />
            ) : (
              fallbackIcon
            )}
          </div>
          <div className="notification_title_group">
            {label && <span className="notification_type">{label}</span>}
            <h2 className="notification_title">{text(entry.title)}</h2>
          </div>
        </div>
        {entry.description && (
          <div className="notification_description">{text(entry.description)}</div>
        )}
        {entry.image && <Media src={entry.image} className="notification_image" />}
      </div>
      {duration > 0 && (
        <div className="notification_timer" aria-hidden="true">
          <motion.div
            key={entry.revision}
            initial={{ scaleX: preview ? 0.65 : 1 }}
            animate={{ scaleX: preview ? 0.65 : 0 }}
            transition={{ duration: preview ? 0 : duration / 1000, ease: "linear" }}
          />
        </div>
      )}
    </motion.article>
  );
});
NotificationCard.displayName = "NotificationCard";

const Notifications: FC<NotificationsProps> = ({ app_theme, editMode = false }) => {
  useLocale();
  const theme = useMemo(() => resolveTheme(app_theme), [app_theme]);
  const [entries, setEntries] = useState<NotificationEntry[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const liveStackRef = useRef<HTMLDivElement>(null);
  const [availableHeight, setAvailableHeight] = useState(window.innerHeight);
  const [cardHeights, setCardHeights] = useState<Record<string, number>>({});
  const revisionRef = useRef(0);
  const maxVisible = Math.max(1, Math.min(6, Math.floor(theme.max_visible) || 3));

  useLayoutEffect(() => {
    const layout = containerRef.current?.closest<HTMLElement>(".layout");
    if (!layout) return;
    const measureSpace = () => {
      const bounds = layout.getBoundingClientRect();
      const scale = bounds.width / (layout.offsetWidth || 1);
      setAvailableHeight(Math.max(80, (window.innerHeight - bounds.top - 12) / (scale || 1)));
    };
    measureSpace();
    const resizeObserver = new ResizeObserver(measureSpace);
    resizeObserver.observe(layout);
    const mutationObserver = new MutationObserver(measureSpace);
    mutationObserver.observe(layout, { attributes: true, attributeFilter: ["style"] });
    window.addEventListener("resize", measureSpace);
    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      window.removeEventListener("resize", measureSpace);
    };
  }, []);

  const displayedEntries: NotificationEntry[] = [];
  let usedHeight = 0;
  for (const entry of entries.slice(0, maxVisible)) {
    const height = cardHeights[entry.id] ?? 150;
    const gap = displayedEntries.length ? 10 : 0;
    if (displayedEntries.length && usedHeight + gap + height > availableHeight) break;
    displayedEntries.push(entry);
    usedHeight += gap + height;
  }

  const displayedKey = displayedEntries.map((entry) => `${entry.id}:${entry.revision}`).join("|");

  useLayoutEffect(() => {
    const cards = Array.from(
      liveStackRef.current?.querySelectorAll<HTMLElement>(".notification_card") ?? []
    );
    const measureCards = () => {
      if (editMode) return;
      setCardHeights((current) => {
        const next = Object.fromEntries(
          entries
            .filter((entry) => current[entry.id] !== undefined)
            .map((entry) => [entry.id, current[entry.id]])
        );
        for (const card of cards) {
          const id = card.dataset.notificationId;
          if (id && card.offsetHeight > 0 && entries.some((entry) => entry.id === id)) {
            next[id] = Math.max(card.offsetHeight, card.scrollHeight + 2);
          }
        }
        return Object.keys(next).length === Object.keys(current).length &&
          Object.keys(next).every((id) => next[id] === current[id])
          ? current
          : next;
      });
    };
    measureCards();
    const observer = new ResizeObserver(measureCards);
    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [entries, editMode, displayedKey]);

  useEffect(() => {
    if (theme.font) applyFont(theme, "notifications");
  }, [theme]);

  const expire = useCallback((id: string, revision: number) => {
    setEntries((current) =>
      current.filter((entry) => entry.id !== id || entry.revision !== revision)
    );
  }, []);

  useNuiEvent<NotificationPayload>("zUIv3:webapp:notifications:show", (payload) => {
    if (!payload || typeof payload.title !== "string" || typeof payload.description !== "string")
      return;
    const revision = ++revisionRef.current;
    const entry = { ...payload, id: String(payload.id || `notification-${revision}`), revision };
    setEntries((current) => {
      if (current.some((item) => item.id === entry.id)) {
        return current.map((item) => (item.id === entry.id ? entry : item));
      }
      const next =
        current.length >= MAX_NOTIFICATIONS
          ? [...current.slice(0, maxVisible), ...current.slice(maxVisible + 1)]
          : current;
      return [...next, entry];
    });
  });

  useNuiEvent<{ id: string }>("zUIv3:webapp:notifications:hide", (payload) => {
    if (payload?.id)
      setEntries((current) => current.filter((entry) => entry.id !== String(payload.id)));
  });
  useNuiEvent("zUIv3:webapp:notifications:clear", () => setEntries([]));

  return (
    <div id="notifications" ref={containerRef}>
      <div
        className="notifications_stack"
        ref={liveStackRef}
        style={{ display: editMode ? "none" : undefined }}
        aria-live="polite"
        aria-relevant="additions text"
      >
        <AnimatePresence mode="popLayout">
          {displayedEntries.map((entry) => (
            <NotificationCard
              key={entry.id}
              entry={entry}
              baseTheme={theme}
              maxHeight={availableHeight}
              onExpire={expire}
            />
          ))}
        </AnimatePresence>
      </div>
      {editMode && (
        <div className="notifications_stack">
          {PREVIEWS.map((entry) => (
            <NotificationCard
              key={entry.id}
              entry={entry}
              baseTheme={theme}
              preview
              onExpire={expire}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default Notifications;
