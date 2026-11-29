import ItemLoading from "@src/components/shared/itemLoading/itemLoading";
import ItemBadge from "@src/components/shared/itemBadge/itemBadge";
import { type FC } from "react";
import type { ItemProps } from "@src/types/menu/Item";
import type { MenuThemeProps } from "@src/types/theme";
import "./base.scss";
import { ItemPropertiesProps } from "@src/types/properties";
import formatString from "@src/utils/formatString";
import Keycap from "@src/components/shared/keycap/keycap";

export type BaseProps = ItemProps & {
  theme: MenuThemeProps;
  properties: ItemPropertiesProps;
  rightComponent?: React.ReactNode;
  rightComponentWidth?: string;
};

export type ComponentProps = ItemProps & {
  theme: MenuThemeProps;
};

const Base: FC<BaseProps> = ({
  title,
  description,
  theme,
  properties,
  rightComponent,
  rightComponentWidth = "25%",
}) => {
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
      aria-disabled={properties.IsDisabled || properties.Loading || undefined}
      className="menu_base_item"
      style={{
        borderRadius: `${theme.gap ? theme.corner_radius : 0}em`,
        background: theme.gap ? theme.colors.secondary : "none",
      }}
    >
      <div className="menu_base_item_left">
        <ItemBadge value={properties.LeftBadge} color={theme.colors.items.label} />
        <div className="menu_base_item_informations">
        <div
          className="menu_base_item_title"
          style={{
            color: theme.colors.items.label,
            fontFamily: "var(--custom-menu-font, sans-serif)",
          }}
        >
          {formatString(title ?? "")}
        </div>
        {theme.description_position === "item" && description && (
          <div
            className="menu_base_item_description"
            style={{
              color: theme.colors.items.description,
              fontFamily: "var(--custom-menu-font, sans-serif)",
            }}
          >
            {formatString(description)}
          </div>
        )}
        </div>
      </div>
      <div
        className="menu_base_item_right"
        style={{
          width: rightComponentWidth,
          display: "flex",
          justifyContent: "flex-end",
          flexDirection: "row",
          gap: "10%",
        }}
      >
        {properties.Shortcut && (
          <Keycap
            value={properties.ShortcutLabel ?? properties.Shortcut}
            variant="outline"
            style={{
              color: theme.colors.items.label,
              borderColor: "currentColor",
              borderRadius: `${Math.min(theme.corner_radius, 0.4)}em`,
            }}
          />
        )}
        {rightComponent && <div className="menu_base_item_right_component">{rightComponent}</div>}
        {properties.RightLabel && (
          <div
            className="menu_base_item_right_label"
            style={{
              color: theme.colors.items.label,
              fontFamily: "var(--custom-menu-font, sans-serif)",
            }}
          >
            {formatString(properties.RightLabel)}
          </div>
        )}
        <ItemBadge value={properties.RightBadge} color={theme.colors.items.label} />
        <ItemLoading loading={properties.Loading} color={theme.colors.primary} />
        {properties.IsDisabled && (
          <svg
            width="11"
            height="15"
            viewBox="0 0 11 15"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M0.681818 15H9.77272C10.1493 15 10.4545 14.6947 10.4545 14.3182V6.59091C10.4545 6.21437 10.1493 5.9091 9.77272 5.9091H9.09092V3.86364C9.09092 1.73323 7.35769 0 5.22727 0C3.09686 0 1.36364 1.73323 1.36364 3.86364V5.9091H0.681818C0.305273 5.9091 0 6.21437 0 6.59091V14.3182C0 14.6947 0.305273 15 0.681818 15ZM5.9091 10.6812V11.5909C5.9091 11.9675 5.60381 12.2727 5.22727 12.2727C4.85073 12.2727 4.54545 11.9675 4.54545 11.5909V10.6812C4.26963 10.4737 4.09091 10.1437 4.09091 9.77273C4.09091 9.14614 4.60068 8.63636 5.22727 8.63636C5.85386 8.63636 6.36363 9.14614 6.36363 9.77273C6.36363 10.1437 6.18491 10.4737 5.9091 10.6812ZM2.72728 3.86364C2.72728 2.48514 3.84877 1.36364 5.22727 1.36364C6.60577 1.36364 7.72727 2.48514 7.72727 3.86364V5.9091H2.72728V3.86364Z"
              fill="white"
            />
          </svg>
        )}
      </div>
    </div>
  );
};

export default Base;
