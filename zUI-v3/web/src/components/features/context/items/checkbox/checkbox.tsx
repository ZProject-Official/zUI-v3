import { useEffect, useState, type FC } from "react";

import ContextBase, { type ContextComponentProps } from "../base/base";

import "./checkbox.scss";

const ContextCheckbox: FC<ContextComponentProps> = (props) => {
  const { state = false, theme } = props;
  const [displayedState, setDisplayedState] = useState(state);

  useEffect(() => {
    setDisplayedState(state);
  }, [state]);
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
        className={`context_checkbox_default${
          displayedState ? " context_checkbox_default_checked" : ""
        }`}
        style={{
          borderColor: theme.colors.primary,
          backgroundColor: displayedState ? theme.colors.primary : "transparent",
        }}
        aria-hidden="true"
      >
        {displayedState && <span>✓</span>}
      </div>
    ) : (
      <div
        className={`context_checkbox${displayedState ? " context_checkbox_checked" : ""}`}
        style={{
          backgroundColor: displayedState
            ? theme.colors.primary
            : "rgba(17, 17, 17, 0.5)",
        }}
        aria-hidden="true"
      >
        <div className="context_checkbox_thumb" />
      </div>
    );

  return (
    <ContextBase
      {...props}
      properties={properties}
      rightComponent={checkbox}
      onSelected={() => setDisplayedState((currentState) => !currentState)}
    />
  );
};

export default ContextCheckbox;
