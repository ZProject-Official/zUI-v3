import type { FC } from "react";
import Base, { type ComponentProps } from "../base/base";
import Keycap from "@src/components/shared/keycap/keycap";
import "./keybind.scss";

const Keybind: FC<ComponentProps & { isCapturing: boolean }> = ({ isCapturing, ...props }) => (
  <Base {...props} properties={props.properties ?? {}} rightComponentWidth={isCapturing ? "55%" : "25%"}
    rightComponent={
      <div className="menu_keybind" style={{ color: props.theme.colors.items.label }} aria-live="polite">
        {isCapturing ? <span className="menu_keybind_prompt">Appuyez sur une touche...</span> : (
          <Keycap value={props.value ?? ""} variant="outline" style={{ borderRadius: `${props.theme.corner_radius}em`, borderColor: props.theme.colors.primary }} />
        )}
      </div>
    }
  />
);

export default Keybind;
