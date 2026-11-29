import { useEffect, useState, type FC } from "react";

import Keycap from "@src/components/shared/keycap/keycap";
import { fetchNui } from "@src/utils/fetchNui";
import { keyboardEventToKey } from "@src/utils/keyboard";
import ContextBase, { type ContextComponentProps } from "../base/base";

import "./keybind.scss";

interface NuiResult {
  ok?: boolean;
}

const ContextKeybind: FC<ContextComponentProps> = (props) => {
  const [capturing, setCapturing] = useState(false);
  const [displayValue, setDisplayValue] = useState(props.value ?? "");

  useEffect(() => {
    if (!capturing) {
      setDisplayValue(props.value ?? "");
    }
  }, [capturing, props.value]);

  useEffect(() => {
    if (!capturing) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;

      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      const value = keyboardEventToKey(event);
      if (!value) return;

      if (value === "BACK" || value === "ESCAPE") {
        setCapturing(false);
        return;
      }

      if (!props.uid) {
        setCapturing(false);
        return;
      }

      void (async () => {
        const response = await fetchNui<NuiResult>("zUIv3:webapp:context:keybind_change", {
          uid: props.uid,
          value,
        });

        if (!response?.ok) return;

        setDisplayValue(value);
        setCapturing(false);
      })();
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [capturing, props.uid]);

  useEffect(() => {
    if (props.properties?.Loading || props.properties?.IsDisabled) {
      setCapturing(false);
    }
  }, [props.properties?.IsDisabled, props.properties?.Loading]);

  const properties = {
    IsDisabled: false,
    RightLabel: "",
    RightBadge: "",
    LeftBadge: "",
    ...props.properties,
  };

  return (
    <ContextBase
      {...props}
      properties={properties}
      rightComponentWidth={capturing ? "55%" : "30%"}
      rightComponent={
        <div className="context_keybind" aria-live="polite">
          {capturing ? (
            <span className="context_keybind_prompt">Appuyez sur une touche...</span>
          ) : (
            <Keycap
              value={displayValue}
              variant="outline"
              style={{
                borderRadius: `${props.theme.corner_radius}em`,
                borderColor: props.theme.colors.primary,
              }}
            />
          )}
        </div>
      }
      onSelected={() => {
        if (!properties.IsDisabled && !properties.Loading) {
          setCapturing(true);
        }
      }}
    />
  );
};

export default ContextKeybind;
