import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FC,
  type ReactElement,
} from "react";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";

import type { ContextThemeProps } from "@src/types/theme";
import type { ItemProps } from "@src/types/menu/Item";
import { DEFAULT_THEME } from "@src/types/theme";
import { useNuiEvent } from "@src/utils/useNuiEvent";
import applyFont from "@src/utils/applyFont";
import { fetchNui } from "@src/utils/fetchNui";
import formatString from "@src/utils/formatString";
import ContextButton from "./items/button/button";
import ContextAccordion from "./items/accordion/accordion";
import ContextCheckbox from "./items/checkbox/checkbox";
import ContextLine from "./items/line/line";
import ContextKeybind from "./items/keybind/keybind";
import ContextSeparator from "./items/separator/separator";
import ContextSubmenu from "./items/submenu/submenu";
import {
  getItemsInAnimation,
  getMenuInAnimation,
  getMenuOutAnimation,
  itemsStaggerDelay,
  itemsTransition,
  menuAnimationTarget,
  menuTransition,
} from "@src/animations/menu";

import "./context.scss";

interface ContextPosition {
  x: number;
  y: number;
}

interface ContextData {
  uid: string;
  banner?: string;
  theme?: Partial<ContextThemeProps>;
  position: ContextPosition;
}

interface ContextMenuProps {
  app_theme: ContextThemeProps;
}

interface ContextItemsPayload {
  items: ItemProps[];
  context_uid?: string;
}

interface ContextSubmenuPayload extends ContextItemsPayload {
  panel_id: string;
  parent_uid: string;
  depth: number;
}

interface ContextSubmenuPanel extends ContextSubmenuPayload {
  position: {
    left: number;
    top: number;
  };
}

const contextLayoutTransition = { duration: 0.5, ease: "easeInOut" } as const;

const ContextMenu: FC<ContextMenuProps> = ({ app_theme }) => {
  const [data, setData] = useState<ContextData>();
  const [items, setItems] = useState<ItemProps[]>([]);
  const [visible, setVisible] = useState(false);
  const [submenuPanels, setSubmenuPanels] = useState<ContextSubmenuPanel[]>([]);
  const [panelDescriptions, setPanelDescriptions] = useState<Record<string, string | undefined>>({});
  const [screenPosition, setScreenPosition] = useState({
    left: 0,
    top: 0,
  });

  const contextRef = useRef<HTMLElement>(null);
  const currentContextUidRef = useRef<string | undefined>(undefined);
  const submenuPanelRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const theme = useMemo<ContextThemeProps>(
    () => ({
      ...DEFAULT_THEME.context,
      ...app_theme,
      ...data?.theme,
      colors: {
        ...DEFAULT_THEME.context.colors,
        ...app_theme.colors,
        ...data?.theme?.colors,
        items: {
          ...DEFAULT_THEME.context.colors.items,
          ...app_theme.colors.items,
          ...data?.theme?.colors?.items,
        },
      },
      animations: {
        ...DEFAULT_THEME.context.animations,
        ...app_theme.animations,
        ...data?.theme?.animations,
      },
    }),
    [app_theme, data?.theme]
  );

  useEffect(() => {
    if (theme.font) applyFont(theme, "context");
  }, [theme.font]);

  useNuiEvent<ContextData>("zUIv3:webapp:context:open", (payload) => {
    currentContextUidRef.current = payload.uid;

    setData(payload);
    setItems([]);
    setPanelDescriptions({});
    setSubmenuPanels([]);
    setVisible(true);
  });

  useNuiEvent<{ position: ContextPosition }>("zUIv3:webapp:context:move", ({ position }) => {
    setData((previousData) =>
      previousData
        ? {
          ...previousData,
          position,
        }
        : previousData
    );
  });

  useNuiEvent<ContextItemsPayload>(
    "zUIv3:webapp:context:update_items",
    ({ items, context_uid }) => {
      if (
        context_uid &&
        currentContextUidRef.current &&
        context_uid !== currentContextUidRef.current
      ) {
        return;
      }

      setItems(items);
      setPanelDescriptions((current) => ({ ...current, root: undefined }));
    }
  );

  useNuiEvent<ContextSubmenuPayload>("zUIv3:webapp:context:submenu:open", (payload) => {
    if (
      payload.context_uid &&
      currentContextUidRef.current &&
      payload.context_uid !== currentContextUidRef.current
    ) {
      return;
    }

    setSubmenuPanels((currentPanels) => [
      ...currentPanels.filter((panel) => panel.depth < payload.depth),
      { ...payload, position: { left: 0, top: 0 } },
    ]);
    setPanelDescriptions((current) => ({ ...current, [payload.panel_id]: undefined }));
  });

  useNuiEvent<ContextSubmenuPayload>("zUIv3:webapp:context:submenu:update", (payload) => {
    if (
      payload.context_uid &&
      currentContextUidRef.current &&
      payload.context_uid !== currentContextUidRef.current
    ) {
      return;
    }

    setSubmenuPanels((currentPanels) =>
      currentPanels.map((panel) =>
        panel.panel_id === payload.panel_id ? { ...panel, ...payload } : panel
      )
    );
  });

  useNuiEvent<{ depth: number }>("zUIv3:webapp:context:submenu:close_after", ({ depth }) => {
    setSubmenuPanels((currentPanels) => {
      const keptPanels = currentPanels.filter((panel) => panel.depth <= depth);
      const keptIds = new Set(keptPanels.map((panel) => panel.panel_id));
      setPanelDescriptions((current) =>
        Object.fromEntries(
          Object.entries(current).filter(([panelId]) => panelId === "root" || keptIds.has(panelId))
        )
      );
      return keptPanels;
    });
  });

  useNuiEvent("zUIv3:webapp:context:submenu:reset", () => {
    setSubmenuPanels([]);
    setPanelDescriptions((current) => ({ root: current.root }));
  });

  useNuiEvent("zUIv3:webapp:context:hide", () => {
    setVisible(false);
    setSubmenuPanels([]);
    setPanelDescriptions({});
    currentContextUidRef.current = undefined;
  });

  useLayoutEffect(() => {
    if (!visible || !data?.position || !contextRef.current) return;

    const bounds = contextRef.current.getBoundingClientRect();
    const requestedLeft = data.position.x * window.innerWidth;
    const requestedTop = data.position.y * window.innerHeight;

    setScreenPosition({
      left: Math.max(0, Math.min(requestedLeft, window.innerWidth - bounds.width)),
      top: Math.max(0, Math.min(requestedTop, window.innerHeight - bounds.height)),
    });
  }, [visible, data?.position, items.length, theme.description_position]);

  useLayoutEffect(() => {
    if (!visible || submenuPanels.length === 0 || !contextRef.current) return;

    const contextBounds = contextRef.current.getBoundingClientRect();
    setSubmenuPanels((currentPanels) =>
      currentPanels.map((panel) => {
        const parent = itemRefs.current[panel.parent_uid];
        const panelElement = submenuPanelRefs.current[panel.depth];

        if (!parent) return panel;

        const parentBounds = parent.getBoundingClientRect();
        const panelWidth = panelElement?.offsetWidth || contextBounds.width;
        const panelHeight = panelElement?.offsetHeight || 0;
        const gap = 4;
        const opensToRight = parentBounds.right + gap + panelWidth <= window.innerWidth;
        const left = opensToRight
          ? parentBounds.right + gap
          : Math.max(0, parentBounds.left - panelWidth - gap);
        const top = Math.max(0, Math.min(parentBounds.top, window.innerHeight - panelHeight));

        if (panel.position.left === left && panel.position.top === top) {
          return panel;
        }

        return { ...panel, position: { left, top } };
      })
    );
  }, [visible, submenuPanels.length, items.length, theme.description_position]);

  const renderItem = (item: ItemProps, index: number, panelId: string) => {
    const key = item.uid ?? `${item.type}-${index}`;
    const setDescription = (description?: string) =>
      setPanelDescriptions((current) => ({ ...current, [panelId]: description }));
    let content: ReactElement | null = null;

    if (item.type === "accordion") {
      content = (
        <ContextAccordion {...item} theme={theme} onHovered={setDescription} />
      );
    }

    if (item.type === "button") {
      content = (
        <ContextButton {...item} theme={theme} onHovered={setDescription} />
      );
    }

    if (item.type === "checkbox") {
      content = (
        <ContextCheckbox {...item} theme={theme} onHovered={setDescription} />
      );
    }

    if (item.type === "separator") {
      content = <ContextSeparator {...item} theme={theme} />;
    }

    if (item.type === "line") {
      content = <ContextLine {...item} theme={theme} onHovered={setDescription} />;
    }

    if (item.type === "keybind") {
      content = <ContextKeybind {...item} theme={theme} onHovered={setDescription} />;
    }

    if (item.type === "submenu") {
      content = (
        <ContextSubmenu {...item} theme={theme} onHovered={setDescription} />
      );
    }

    if (!content) return null;

    const itemAnimation =
      theme.animations.onItems === "none" ? false : getItemsInAnimation(theme.animations.onItems);
    const accordionIndent = (item.accordionDepth ?? 0) * 0.55;

    return (
      <motion.div
        className="context_item_row"
        key={key}
        ref={(element) => {
          if (item.uid) itemRefs.current[item.uid] = element;
        }}
        layout="position"
        initial={item.accordionDepth ? { opacity: 0, x: -10, scale: 0.98 } : itemAnimation}
        animate={menuAnimationTarget}
        exit={item.accordionDepth ? { opacity: 0, x: -10, scale: 0.98 } : undefined}
        transition={{
          ...(itemAnimation
            ? {
              ...itemsTransition,
              delay: Math.min(index, 12) * itemsStaggerDelay,
            }
            : { duration: 0 }),
          layout: contextLayoutTransition,
        }}
        style={{
          marginLeft: `${accordionIndent}vw`,
          width: `calc(100% - ${accordionIndent}vw)`,
        }}
      >
        {content}
      </motion.div>
    );
  };

  const style: CSSProperties = {
    left: screenPosition.left,
    top: screenPosition.top,
    width: `${theme.width}vw`,
    backgroundColor: theme.colors.background,
    borderRadius: `${theme.corner_radius}em`,
    padding: theme.padding ? "0.35vw" : 0,
    boxShadow: theme.shadow ? "0 8px 28px rgba(0, 0, 0, 0.38)" : "none",
    perspective: theme.perspective ? 900 : undefined,
  };

  const content = (
    <AnimatePresence>
      {visible && data && items.length > 0 && (
        <motion.section
          ref={contextRef}
          id="context"
          layout="position"
          initial={
            theme.animations.onOpen === "none" ? false : getMenuInAnimation(theme.animations.onOpen)
          }
          animate={menuAnimationTarget}
          exit={
            theme.animations.onClose === "none"
              ? undefined
              : getMenuOutAnimation(theme.animations.onClose)
          }
          transition={{
            ...(theme.animations.onOpen === "none" && theme.animations.onClose === "none"
              ? { duration: 0 }
              : menuTransition),
            layout: contextLayoutTransition,
          }}
          style={style}
          onMouseEnter={() => {
            fetchNui("zUIv3:webapp:context:set_cursor_inside", {
              state: true,
            });
          }}
          onMouseLeave={() => {
            fetchNui("zUIv3:webapp:context:set_cursor_inside", {
              state: false,
            });
          }}
        >
          {theme.display_banner && data.banner && (
            <header id="context_banner">
              <img src={data.banner} alt="" draggable={false} />
            </header>
          )}

          <div
            id="context_items"
            style={{
              gap: theme.gap ? "0.15vw" : 0,
              maxHeight: `calc(${theme.max_visible_items} * clamp(30px, 3.6vh, 44px) + ${Math.max(0, theme.max_visible_items - 1)} * ${theme.gap ? "0.15vw" : "0px"})`,
              overflowY: "auto",
            }}
          >
            <AnimatePresence initial={false}>
              {items.map((item, index) => renderItem(item, index, "root"))}
            </AnimatePresence>
          </div>

          {theme.description_position === "menu" && panelDescriptions.root && (
            <div
              id="context_selected_item_description"
              style={{
                color: theme.colors.items.description,
                backgroundColor: theme.colors.description_background,
                borderRadius: `${theme.gap ? theme.corner_radius : 0}em`,
                fontFamily: "var(--custom-context-font, sans-serif)",
              }}
            >
              {formatString(panelDescriptions.root)}
            </div>
          )}

          <AnimatePresence>
            {submenuPanels.map((panel) => (
              <motion.div
                ref={(element) => {
                  submenuPanelRefs.current[panel.depth] = element;
                }}
                className="context_submenu_panel"
                key={panel.panel_id}
                layout="position"
                initial={
                  theme.animations.onOpen === "none"
                    ? false
                    : getMenuInAnimation(theme.animations.onOpen)
                }
                animate={menuAnimationTarget}
                exit={
                  theme.animations.onClose === "none"
                    ? undefined
                    : getMenuOutAnimation(theme.animations.onClose)
                }
                transition={{
                  ...(theme.animations.onOpen === "none" && theme.animations.onClose === "none"
                    ? { duration: 0 }
                    : menuTransition),
                  layout: contextLayoutTransition,
                }}
                style={{
                  left: panel.position.left,
                  top: panel.position.top,
                  width: `${theme.width}vw`,
                  padding: theme.padding ? "0.35vw" : 0,
                  gap: theme.gap ? "0.15vw" : 0,
                  backgroundColor: theme.colors.background,
                  borderRadius: `${theme.corner_radius}em`,
                  boxShadow: theme.shadow ? "0 8px 28px rgba(0, 0, 0, 0.38)" : "none",
                  overflow: "visible",
                }}
              >
                <div
                  className="context_submenu_items"
                  style={{
                    gap: theme.gap ? "0.15vw" : 0,
                    maxHeight: `calc(${theme.max_visible_items} * clamp(30px, 3.6vh, 44px) + ${Math.max(0, theme.max_visible_items - 1)} * ${theme.gap ? "0.15vw" : "0px"})`,
                  }}
                >
                  <AnimatePresence initial={false}>
                    {panel.items.map((item, index) => renderItem(item, index, panel.panel_id))}
                  </AnimatePresence>
                </div>
                {theme.description_position === "menu" && panelDescriptions[panel.panel_id] && (
                  <div
                    className="context_selected_item_description"
                    style={{
                      color: theme.colors.items.description,
                      backgroundColor: theme.colors.description_background,
                      borderRadius: `${theme.gap ? theme.corner_radius : 0}em`,
                      fontFamily: "var(--custom-context-font, sans-serif)",
                    }}
                  >
                    {formatString(panelDescriptions[panel.panel_id] ?? "")}
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.section>
      )}
    </AnimatePresence>
  );

  return <LayoutGroup>{content}</LayoutGroup>;
};

export default ContextMenu;
