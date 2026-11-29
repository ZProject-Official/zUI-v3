import type { FC } from "react";
import Base, { type ComponentProps } from "../base/base";
import "./checkbox.scss";

const Checkbox: FC<ComponentProps> = (props) => {
  const { state = false, theme } = props;
  const properties = {
    IsDisabled: false,
    RightLabel: "",
    RightBadge: "",
    LeftBadge: "",
    ...props.properties,
  };
  const checkbox =
    theme.checkbox_style === "default" ? (
      <div
        className={`menu_checkbox_default${state ? " menu_checkbox_default_checked" : ""}`}
        style={{
          borderColor: theme.colors.primary,
          backgroundColor: state ? theme.colors.primary : "transparent",
        }}
        aria-hidden="true"
      >
        {state && <span>✓</span>}
      </div>
    ) : (
      <div
        className={`menu_checkbox${state ? " menu_checkbox_checked" : ""}`}
        style={{
          backgroundColor: state ? theme.colors.primary : "rgba(17, 17, 17, 0.5)",
        }}
        aria-hidden="true"
      >
        <div className="menu_checkbox_thumb" />
      </div>
    );

  return <Base {...props} properties={properties} rightComponent={checkbox} />;
};

export default Checkbox;
