import ItemLoading from "@src/components/shared/itemLoading/itemLoading";
import ItemBadge from "@src/components/shared/itemBadge/itemBadge";
import { useState, type CSSProperties, type FC, type MouseEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";

import type { ItemProps } from "@src/types/menu/Item";
import type { ItemPropertiesProps } from "@src/types/properties";
import type { ContextThemeProps } from "@src/types/theme";
import formatString from "@src/utils/formatString";
import { fetchNui } from "@src/utils/fetchNui";
import { sendMessage } from "@src/utils/sendMessage";
import getHoverStyle from "@src/utils/getHoverStyle";

import "./base.scss";

export type ContextBaseProps = ItemProps & {
  theme: ContextThemeProps;
  properties: ItemPropertiesProps;
  rightComponent?: ReactNode;
  rightComponentWidth?: string;
  onSelected?: () => void;
  onHovered?: (description?: string) => void;
};

export type ContextComponentProps = ItemProps & {
  theme: ContextThemeProps;
  onSelected?: () => void;
  onHovered?: (description?: string) => void;
};

const ContextBase: FC<ContextBaseProps> = ({
  title,
  description,
  uid,
  theme,
  properties,
  rightComponent,
  rightComponentWidth = "25%",
  onSelected,
  onHovered,
}) => {
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseEnter = () => {
    if (!uid || properties.Loading) return;

    setIsHovered(true);
    onHovered?.(description);

    if (theme.sound) {
      sendMessage("sounds:play", { sound: "switch" });
    }

    fetchNui("zUIv3:webapp:context:item_hovered", {
      uid,
      hovered: true,
    });
  };

  const handleMouseLeave = () => {
    if (!uid) return;

    setIsHovered(false);
    onHovered?.(undefined);

    fetchNui("zUIv3:webapp:context:item_hovered", {
      uid,
      hovered: false,
    });
  };

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    event.stopPropagation();

    if (!uid || properties.IsDisabled || properties.Loading) return;

    onSelected?.();

    if (theme.sound) {
      sendMessage("sounds:play", { sound: "enter" });
    }

    fetchNui("zUIv3:webapp:context:item_selected", { uid });
  };

  const blockLoadingInteraction = (event: React.SyntheticEvent) => {
    if (!properties.Loading) return;
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div
      aria-busy={properties.Loading || undefined}
      onClickCapture={blockLoadingInteraction}
      onPointerDownCapture={blockLoadingInteraction}
      onKeyDownCapture={blockLoadingInteraction}
      className={`context_base_item${properties.IsDisabled ? " context_base_item_disabled" : ""}`}
      role={uid ? "button" : undefined}
      data-context-item-uid={uid}
      aria-disabled={properties.IsDisabled || properties.Loading || undefined}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      style={
        {
          borderRadius: `${theme.gap ? theme.corner_radius : 0}em`,
          background: theme.gap ? theme.colors.secondary : "none",
          "--context-item-primary": theme.colors.primary,
        } as CSSProperties
      }
    >
      <AnimatePresence initial={false}>
        {isHovered && (
          <motion.span
            className="context_base_item_hover"
            initial={theme.animations.onSelect ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={
              theme.animations.onSelect ? { duration: 0.15, ease: "easeInOut" } : { duration: 0 }
            }
            style={{
              ...getHoverStyle(theme.hover_style, theme.colors.primary),
              borderRadius: `${theme.gap ? theme.corner_radius : 0}em`,
            }}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      <div className="context_base_item_left">
        <ItemBadge value={properties.LeftBadge} color={theme.colors.items.label} />
        <div className="context_base_item_informations">
        <div
          className="context_base_item_title"
          style={{
            color: theme.colors.items.label,
            fontFamily: "var(--custom-context-font, sans-serif)",
          }}
        >
          {formatString(title ?? "")}
        </div>

        {theme.description_position === "item" && description && (
          <div
            className="context_base_item_description"
            style={{
              color: theme.colors.items.description,
              fontFamily: "var(--custom-context-font, sans-serif)",
            }}
          >
            {formatString(description)}
          </div>
        )}
        </div>
      </div>

      <div
        className="context_base_item_right"
        style={{
          width: rightComponentWidth,
          display: "flex",
          justifyContent: "flex-end",
          flexDirection: "row",
          gap: "10%",
        }}
      >
        {rightComponent && (
          <div className="context_base_item_right_component">{rightComponent}</div>
        )}

        {properties.RightLabel && (
          <div
            className="context_base_item_right_label"
            style={{
              color: theme.colors.items.label,
              fontFamily: "var(--custom-context-font, sans-serif)",
            }}
          >
            {formatString(properties.RightLabel)}
          </div>
        )}

        <ItemBadge value={properties.RightBadge} color={theme.colors.items.label} />
        <ItemLoading loading={properties.Loading} color={theme.colors.primary} />
        {properties.IsDisabled && (
          <svg
            aria-hidden="true"
            width="11"
            height="15"
            viewBox="0 0 11 15"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M0.681818 15H9.77272C10.1493 15 10.4545 14.6947 10.4545 14.3182V6.59091C10.4545 6.21437 10.1493 5.9091 9.77272 5.9091H9.09092V3.86364C9.09092 1.73323 7.35769 0 5.22727 0C3.09686 0 1.36364 1.73323 1.36364 3.86364V5.9091H0.681818C0.305273 5.9091 0 6.21437 0 6.59091V14.3182C0 14.6947 0.305273 15 0.681818 15ZM5.9091 10.6812V11.5909C5.9091 11.9675 5.60381 12.2727 5.22727 12.2727C4.85073 12.2727 4.54545 11.9675 4.54545 11.5909V10.6812C4.26963 10.4737 4.09091 10.1437 4.09091 9.77273C4.09091 9.14614 4.60068 8.63636 5.22727 8.63636C5.85386 8.63636 6.36363 9.14614 6.36363 9.77273C6.36363 10.1437 6.18491 10.6812 5.9091 10.6812ZM2.72728 3.86364C2.72728 2.48514 3.84877 1.36364 5.22727 1.36364C6.60577 1.36364 7.72727 2.48514 7.72727 3.86364V5.9091H2.72728V3.86364Z"
              fill={theme.colors.items.label}
            />
          </svg>
        )}
      </div>
    </div>
  );
};

export default ContextBase;
