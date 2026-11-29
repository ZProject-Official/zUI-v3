import {
  useEffect,
  useRef,
  useState,
  type FC,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import Base, { type ComponentProps } from "../base/base";
import "./colorpicker.scss";
import { t } from "@src/utils/i18n";

interface HsvColor {
  h: number;
  s: number;
  v: number;
}

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

interface ColorPickerProps extends ComponentProps {
  isOpen: boolean;
  onCancel: () => void;
  onSubmit: (value: string) => void;
}

const clampNumber = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const normalizeHex = (value?: string, withOpacity = false) => {
  let hex = value?.trim().replace(/^#/, "") ?? "";
  if (/^(?:[0-9a-f]{3}|[0-9a-f]{4})$/i.test(hex)) {
    hex = hex
      .split("")
      .map((character) => character + character)
      .join("");
  }
  if (!/^(?:[0-9a-f]{6}|[0-9a-f]{8})$/i.test(hex)) hex = "808080";
  return `#${withOpacity ? hex.padEnd(8, "F") : hex.slice(0, 6)}`.toUpperCase();
};

const hexToRgb = (hex: string): RgbColor => {
  const value = normalizeHex(hex).slice(1);
  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16),
  };
};

const rgbToHex = ({ r, g, b }: RgbColor) =>
  `#${[r, g, b]
    .map((channel) => clampNumber(Math.round(channel), 0, 255).toString(16).padStart(2, "0"))
    .join("")}`.toUpperCase();

const hexToHsv = (hex: string): HsvColor => {
  const value = normalizeHex(hex).slice(1);
  const red = parseInt(value.slice(0, 2), 16) / 255;
  const green = parseInt(value.slice(2, 4), 16) / 255;
  const blue = parseInt(value.slice(4, 6), 16) / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;
  let hue = 0;

  if (delta) {
    if (max === red) hue = 60 * (((green - blue) / delta) % 6);
    else if (max === green) hue = 60 * ((blue - red) / delta + 2);
    else hue = 60 * ((red - green) / delta + 4);
  }

  return {
    h: hue < 0 ? hue + 360 : hue,
    s: max === 0 ? 0 : delta / max,
    v: max,
  };
};

const hsvToHex = ({ h, s, v }: HsvColor) => {
  const chroma = v * s;
  const section = h / 60;
  const x = chroma * (1 - Math.abs((section % 2) - 1));
  const match = v - chroma;
  let red = 0;
  let green = 0;
  let blue = 0;

  if (section < 1) [red, green] = [chroma, x];
  else if (section < 2) [red, green] = [x, chroma];
  else if (section < 3) [green, blue] = [chroma, x];
  else if (section < 4) [green, blue] = [x, chroma];
  else if (section < 5) [red, blue] = [x, chroma];
  else [red, blue] = [chroma, x];

  return `#${[red, green, blue]
    .map((channel) =>
      Math.round((channel + match) * 255)
        .toString(16)
        .padStart(2, "0")
    )
    .join("")}`.toUpperCase();
};

const ColorPicker: FC<ColorPickerProps> = ({
  value = "#808080",
  theme,
  isOpen,
  onCancel,
  onSubmit,
  ...props
}) => {
  const opacityEnabled = props.properties?.opacity === true;
  const initialColor = normalizeHex(value, opacityEnabled);
  const [hsv, setHsv] = useState<HsvColor>(() => hexToHsv(initialColor));
  const [alpha, setAlpha] = useState(() => parseInt(normalizeHex(value, true).slice(7, 9), 16));
  const [hexInput, setHexInput] = useState(initialColor);
  const hexInputFocusedRef = useRef(false);
  const [mode, setMode] = useState<"hex" | "rgb">("hex");
  const [position, setPosition] = useState({ left: 0, top: 0 });
  const panelRef = useRef<HTMLDivElement | null>(null);
  const swatchRef = useRef<HTMLDivElement | null>(null);
  const opaqueColor = hsvToHex(hsv);
  const currentColor = opacityEnabled
    ? `${opaqueColor}${alpha.toString(16).padStart(2, "0").toUpperCase()}`
    : opaqueColor;
  const currentRgb = hexToRgb(currentColor);
  const swatchColor = isOpen ? currentColor : normalizeHex(value, opacityEnabled);
  const properties = {
    IsDisabled: false,
    RightLabel: "",
    RightBadge: "",
    LeftBadge: "",
    ...props.properties,
  };

  useEffect(() => {
    hexInputFocusedRef.current = false;
    if (!isOpen) return;
    const color = normalizeHex(value, opacityEnabled);
    setHsv(hexToHsv(color));
    setAlpha(parseInt(normalizeHex(value, true).slice(7, 9), 16));
    setHexInput(color);

    const updatePosition = () => {
      const swatch = swatchRef.current;
      if (!swatch) return;

      const bounds = swatch.getBoundingClientRect();
      const menuBounds = (swatch.closest<HTMLElement>(".layout") ?? swatch).getBoundingClientRect();
      const gap = 32;
      const panelWidth = panelRef.current?.offsetWidth ?? 208;
      const panelHeight = panelRef.current?.offsetHeight ?? (opacityEnabled ? 290 : 250);
      const left =
        bounds.right + gap + panelWidth <= window.innerWidth
          ? bounds.right + gap
          : Math.max(8, menuBounds.left - panelWidth - gap);
      const top = Math.max(8, Math.min(bounds.top, window.innerHeight - panelHeight - 8));
      setPosition({ left, top });
    };

    updatePosition();
    const observer = new ResizeObserver(updatePosition);
    if (panelRef.current) observer.observe(panelRef.current);
    window.addEventListener("resize", updatePosition);
    const animationFrame = window.requestAnimationFrame(() => panelRef.current?.focus());

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updatePosition);
      window.cancelAnimationFrame(animationFrame);
    };
  }, [isOpen, value, opacityEnabled]);

  const updateSaturation = (event: ReactPointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    setHsv((color) => ({
      ...color,
      s: Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)),
      v: 1 - Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height)),
    }));
  };

  const updateHue = (event: ReactPointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    setHsv((color) => ({
      ...color,
      h: Math.max(0, Math.min(359.999, ((event.clientX - bounds.left) / bounds.width) * 360)),
    }));
  };

  const updateRgbChannel = (channel: keyof RgbColor, raw: string) => {
    const numeric = raw === "" ? 0 : clampNumber(parseInt(raw, 10) || 0, 0, 255);
    setHsv(hexToHsv(rgbToHex({ ...currentRgb, [channel]: numeric })));
  };

  useEffect(() => {
    if (!hexInputFocusedRef.current) setHexInput(currentColor);
  }, [currentColor]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panelRef.current?.contains(target) && !swatchRef.current?.contains(target)) {
        onSubmit(currentColor);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [currentColor, isOpen, onSubmit]);

  return (
    <>
      <Base
        {...props}
        value={value}
        theme={theme}
        properties={properties}
        rightComponent={
          <div
            ref={swatchRef}
            className="menu_colorpicker_swatch"
            style={{
              backgroundImage: `linear-gradient(${swatchColor}, ${swatchColor}), repeating-conic-gradient(#777 0% 25%, #bbb 0% 50%)`,
            }}
            aria-hidden="true"
          />
        }
      />
      {createPortal(
        <AnimatePresence>
          {isOpen && (
            <motion.div
              ref={panelRef}
              className="menu_colorpicker_panel"
              initial={{ opacity: 0, scale: 0.94, x: -10 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.94, x: -10 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              style={{
                left: position.left,
                top: position.top,
                backgroundColor: theme.colors.secondary,
                fontFamily: "var(--custom-menu-font, sans-serif)",
                transformOrigin: "left top",
              }}
              tabIndex={-1}
              onKeyDown={(event) => {
                if (event.key === "Escape") onCancel();
                else if (event.key === "Enter") onSubmit(currentColor);
              }}
            >
              <div
                className="menu_colorpicker_saturation"
                style={{ backgroundColor: `hsl(${hsv.h}, 100%, 50%)` }}
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  updateSaturation(event);
                }}
                onPointerMove={(event) => {
                  if (event.currentTarget.hasPointerCapture(event.pointerId))
                    updateSaturation(event);
                }}
              >
                <span style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%` }} />
              </div>

              <div
                className="menu_colorpicker_hue"
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  updateHue(event);
                }}
                onPointerMove={(event) => {
                  if (event.currentTarget.hasPointerCapture(event.pointerId)) updateHue(event);
                }}
              >
                <span
                  style={{
                    left: `${(hsv.h / 360) * 100}%`,
                    backgroundColor: `hsl(${hsv.h}, 100%, 50%)`,
                  }}
                />
              </div>

              {opacityEnabled && (
                <label className="menu_colorpicker_opacity_field">
                  <span className="menu_colorpicker_opacity_label">
                    <span>{t("colorpicker.opacity")}</span>
                    <span>{Math.round((alpha / 255) * 100)}%</span>
                  </span>
                  <input
                    className="menu_colorpicker_opacity"
                    type="range"
                    min={0}
                    max={255}
                    step={1}
                    value={alpha}
                    aria-label={t("colorpicker.opacity")}
                    aria-valuetext={`${Math.round((alpha / 255) * 100)} %`}
                    style={{
                      backgroundImage: `linear-gradient(to right, ${opaqueColor}00, ${opaqueColor}), repeating-conic-gradient(#777 0% 25%, #bbb 0% 50%)`,
                    }}
                    onChange={(event) => setAlpha(Number(event.target.value))}
                  />
                </label>
              )}

              <div className="menu_colorpicker_field">
                <div className="menu_colorpicker_modes">
                  <button
                    type="button"
                    className={mode === "hex" ? "menu_colorpicker_mode_active" : ""}
                    onClick={() => setMode("hex")}
                  >
                    Hex
                  </button>
                  <button
                    type="button"
                    className={mode === "rgb" ? "menu_colorpicker_mode_active" : ""}
                    onClick={() => setMode("rgb")}
                  >
                    RVB
                  </button>
                </div>

                {mode === "hex" ? (
                  <div className="menu_colorpicker_hexfield">
                    <span className="menu_colorpicker_hexfield_prefix">#</span>
                    <input
                      value={hexInput.replace(/^#/, "")}
                      maxLength={opacityEnabled ? 8 : 6}
                      aria-label={
                        opacityEnabled
                          ? t("colorpicker.hex_alpha")
                          : t("colorpicker.hex")
                      }
                      spellCheck={false}
                      onFocus={() => {
                        hexInputFocusedRef.current = true;
                      }}
                      onBlur={() => {
                        hexInputFocusedRef.current = false;
                        setHexInput(currentColor);
                      }}
                      onChange={(event) => {
                        const raw = event.target.value
                          .toUpperCase()
                          .replace(/[^0-9A-F]/g, "")
                          .slice(0, opacityEnabled ? 8 : 6);
                        const nextValue = `#${raw}`;
                        setHexInput(nextValue);
                        if (/^#[0-9A-F]{6}$/.test(nextValue)) setHsv(hexToHsv(nextValue));
                        if (opacityEnabled && /^#[0-9A-F]{8}$/.test(nextValue)) {
                          setHsv(hexToHsv(nextValue));
                          setAlpha(parseInt(raw.slice(6, 8), 16));
                        }
                      }}
                    />
                  </div>
                ) : (
                  <div className="menu_colorpicker_rgb">
                    {(["r", "g", "b"] as const).map((channel) => (
                      <label key={channel} className="menu_colorpicker_rgb_field">
                        <span>{channel.toUpperCase()}</span>
                        <input
                          type="number"
                          min={0}
                          max={255}
                          value={currentRgb[channel]}
                          onChange={(event) => updateRgbChannel(channel, event.target.value)}
                        />
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="menu_colorpicker_actions">
                <button type="button" onClick={onCancel}>
                  {t("common.cancel")}
                </button>
                <button
                  type="button"
                  className="menu_colorpicker_actions_submit"
                  style={{ backgroundColor: theme.colors.primary }}
                  onClick={() => onSubmit(currentColor)}
                >
                  {t("common.submit")}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
};

export default ColorPicker;
