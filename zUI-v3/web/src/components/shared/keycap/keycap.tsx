import type { CSSProperties, FC } from "react";
import { resolveKey } from "@src/utils/keyboard";
import "./keycap.scss";

const Keycap: FC<{ value: string; variant?: "filled" | "outline"; style?: CSSProperties }> = ({ value, variant = "filled", style }) => {
  const key = resolveKey(value);
  return (
    <kbd className={`zui_keycap zui_keycap--${key.device} zui_keycap--${variant}`} style={style} aria-label={key.text} title={key.text}>
      {key.text === "BACKSPACE" ? (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M9 5h11v14H9l-7-7 7-7Z" /><path d="m11 9 6 6m0-6-6 6" />
        </svg>
      ) : key.text}
    </kbd>
  );
};

export default Keycap;
