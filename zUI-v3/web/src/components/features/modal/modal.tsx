import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FC,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { AnimatePresence, motion } from "framer-motion";

import {
  getItemsInAnimation,
  getMenuInAnimation,
  getMenuOutAnimation,
  itemsStaggerDelay,
  itemsTransition,
  menuAnimationTarget,
  menuTransition,
} from "@src/animations/menu";
import applyFont from "@src/utils/applyFont";
import { fetchNui } from "@src/utils/fetchNui";
import { useNuiEvent } from "@src/utils/useNuiEvent";
import type {
  ModalInputProps,
  ModalPayload,
  ModalSelectOption,
  ModalThemeOverrides,
  ModalValues,
} from "@src/types/modal";
import { DEFAULT_THEME, type ModalThemeProps } from "@src/types/theme";

import "./modal.scss";
import { t, tList, useLocale } from "@src/utils/i18n";

interface ModalProps {
  app_theme: ModalThemeProps;
}

const toNumber = (value: unknown, fallback: number) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const sanitizeNumber = (rawValue: string, allowNegative: boolean) => {
  let value = rawValue.replace(",", ".").replace(/[^0-9.-]/g, "");
  const negative = allowNegative && value.startsWith("-");
  value = value.replace(/-/g, "");

  const [integer = "", ...decimals] = value.split(".");
  const normalized = decimals.length > 0 ? `${integer}.${decimals.join("")}` : integer;
  return `${negative ? "-" : ""}${normalized}`;
};

const isDateToken = (character: string) => /[djmay]/i.test(character);

const applyDateMask = (rawValue: string, format: string) => {
  const digits = rawValue.replace(/\D/g, "");
  let digitIndex = 0;
  let result = "";

  for (const character of format) {
    if (isDateToken(character)) {
      if (digitIndex >= digits.length) break;
      result += digits[digitIndex];
      digitIndex += 1;
    } else if (digitIndex > 0 && digitIndex < digits.length) {
      result += character;
    }
  }

  return result;
};

const extractDateParts = (value: string, format: string) => {
  if (value.length !== format.length) return undefined;

  for (let index = 0; index < format.length; index += 1) {
    if (isDateToken(format[index])) {
      if (!/\d/.test(value[index])) return undefined;
    } else if (value[index] !== format[index]) {
      return undefined;
    }
  }

  const tokenGroups = [...format.matchAll(/([dj]+|m+|[ay]+)/gi)];
  const valueGroups = value.match(/\d+/g) || [];
  let day = 1;
  let month = 1;
  let year = 2000;

  tokenGroups.forEach((match, index) => {
    const token = match[0].toLowerCase();
    const numericValue = Number(valueGroups[index]);
    if (token[0] === "d" || token[0] === "j") day = numericValue;
    if (token[0] === "m") month = numericValue;
    if (token[0] === "a" || token[0] === "y") year = numericValue;
  });

  return { day, month, year };
};

const isValidFormattedDate = (value: string, format: string) => {
  const parts = extractDateParts(value, format);
  if (!parts) return false;

  const date = new Date(parts.year, parts.month - 1, parts.day);
  return (
    date.getFullYear() === parts.year &&
    date.getMonth() === parts.month - 1 &&
    date.getDate() === parts.day
  );
};

const parseFormattedDate = (value: string, format: string): Date | undefined => {
  const parts = extractDateParts(value, format);
  if (!parts) return undefined;

  const date = new Date(parts.year, parts.month - 1, parts.day);
  if (
    date.getFullYear() !== parts.year ||
    date.getMonth() !== parts.month - 1 ||
    date.getDate() !== parts.day
  ) {
    return undefined;
  }

  return date;
};

const formatDateWithTokens = (date: Date, format: string): string => {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const fullYear = String(date.getFullYear()).padStart(4, "0");
  const yearTokenLength = (format.match(/[ay]/gi) || []).length;
  const yearDigits = yearTokenLength <= 2 ? fullYear.slice(-2) : fullYear;
  const digits = `${day}${month}${yearDigits}`;

  let digitIndex = 0;
  let result = "";

  for (const character of format) {
    if (isDateToken(character)) {
      result += digits[digitIndex] ?? "";
      digitIndex += 1;
    } else {
      result += character;
    }
  }

  return result;
};


interface CalendarDay {
  date: Date;
  inMonth: boolean;
}

const getCalendarDays = (viewYear: number, viewMonth: number): CalendarDay[] => {
  const firstOfMonth = new Date(viewYear, viewMonth, 1);
  const startWeekday = (firstOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const days: CalendarDay[] = [];

  for (let i = startWeekday; i > 0; i -= 1) {
    days.push({ date: new Date(viewYear, viewMonth, 1 - i), inMonth: false });
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    days.push({ date: new Date(viewYear, viewMonth, day), inMonth: true });
  }
  while (days.length < 42) {
    const last = days[days.length - 1].date;
    days.push({
      date: new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1),
      inMonth: false,
    });
  }

  return days;
};

const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

interface HsvColor {
  h: number;
  s: number;
  v: number;
}

const hexToHsv = (hex: string): HsvColor => {
  const normalized = /^#[0-9a-f]{6}$/i.test(hex) ? hex.slice(1) : "ff3837";
  const red = parseInt(normalized.slice(0, 2), 16) / 255;
  const green = parseInt(normalized.slice(2, 4), 16) / 255;
  const blue = parseInt(normalized.slice(4, 6), 16) / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;
  let hue = 0;

  if (delta !== 0) {
    if (max === red) hue = 60 * (((green - blue) / delta) % 6);
    if (max === green) hue = 60 * ((blue - red) / delta + 2);
    if (max === blue) hue = 60 * ((red - green) / delta + 4);
  }

  if (hue < 0) hue += 360;
  return { h: hue, s: max === 0 ? 0 : delta / max, v: max };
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
  else[red, blue] = [chroma, x];

  return `#${[red, green, blue]
    .map((channel) =>
      Math.round((channel + match) * 255)
        .toString(16)
        .padStart(2, "0")
    )
    .join("")}`.toUpperCase();
};

const DEFAULT_COLOR_PRESETS = [
  "#FF3837",
  "#FF8A3D",
  "#FFC531",
  "#8BD450",
  "#35D07F",
  "#2FD1C5",
  "#3DA9FC",
  "#7C6CF6",
  "#C860E0",
  "#FF6FA5",
  "#FFFFFF",
  "#8A8A93",
  "#101012",
];

interface ColorPickerControlProps {
  value: string;
  presets?: string[];
  onChange: (value: string) => void;
  onBlur: () => void;
}

const ColorPickerControl: FC<ColorPickerControlProps> = ({ value, presets, onChange, onBlur }) => {
  const swatches = presets && presets.length > 0 ? presets : DEFAULT_COLOR_PRESETS;
  const hsv = useMemo(() => hexToHsv(value), [value]);
  const [hue, setHue] = useState(hsv.h);
  const [hexDraft, setHexDraft] = useState(value.toUpperCase());

  useEffect(() => setHexDraft(value.toUpperCase()), [value]);
  useEffect(() => {
    if (hsv.s > 0.001) setHue(hsv.h);
  }, [hsv.h, hsv.s]);

  const getPointerRatio = (event: ReactPointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)),
      y: Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height)),
    };
  };

  const updateSaturation = (event: ReactPointerEvent<HTMLDivElement>) => {
    const ratio = getPointerRatio(event);
    onChange(hsvToHex({ h: hue, s: ratio.x, v: 1 - ratio.y }));
  };

  const updateHue = (event: ReactPointerEvent<HTMLDivElement>) => {
    const ratio = getPointerRatio(event);
    const nextHue = ratio.x * 359.999;
    setHue(nextHue);
    onChange(hsvToHex({ ...hsv, h: nextHue }));
  };

  const captureAndUpdate = (
    event: ReactPointerEvent<HTMLDivElement>,
    update: (event: ReactPointerEvent<HTMLDivElement>) => void
  ) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    update(event);
  };

  return (
    <div className="modal_color_control">
      <div className="modal_color_presets" role="group" aria-label={t("modal.color_presets")}>
        {swatches.map((swatch) => (
          <button
            type="button"
            key={swatch}
            className={`modal_color_preset${swatch.toUpperCase() === value.toUpperCase() ? " active" : ""}`}
            style={{ backgroundColor: swatch }}
            aria-label={swatch}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              onChange(swatch.toUpperCase());
              onBlur();
            }}
          />
        ))}
      </div>
      <div
        className="modal_color_saturation"
        style={{ backgroundColor: `hsl(${hue}, 100%, 50%)` }}
        onPointerDown={(event) => captureAndUpdate(event, updateSaturation)}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) updateSaturation(event);
        }}
        onPointerUp={onBlur}
      >
        <span style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%` }} />
      </div>
      <div
        className="modal_color_hue"
        onPointerDown={(event) => captureAndUpdate(event, updateHue)}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) updateHue(event);
        }}
        onPointerUp={onBlur}
      >
        <span style={{ left: `${Math.min(98.5, Math.max(1.5, (hue / 360) * 100))}%` }} />
      </div>
      <div className="modal_color_value">
        <span style={{ backgroundColor: value }} />
        <input
          className="modal_control modal_text_control"
          type="text"
          value={hexDraft}
          maxLength={7}
          spellCheck={false}
          onChange={(event) => setHexDraft(event.target.value.toUpperCase())}
          onBlur={() => {
            if (/^#[0-9a-f]{6}$/i.test(hexDraft)) onChange(hexDraft.toUpperCase());
            else setHexDraft(value.toUpperCase());
            onBlur();
          }}
        />
      </div>
    </div>
  );
};

interface DateFieldControlProps {
  value: string;
  format: string;
  placeholder?: string;
  isOpen: boolean;
  inputRef?: (element: HTMLInputElement | null) => void;
  onChange: (value: string) => void;
  onBlur: () => void;
  onOpen: () => void;
  onClose: () => void;
}

const DateFieldControl: FC<DateFieldControlProps> = ({
  value,
  format,
  placeholder,
  isOpen,
  inputRef,
  onChange,
  onBlur,
  onOpen,
  onClose,
}) => {
  const today = useMemo(() => new Date(), []);
  const parsedValue = useMemo(() => parseFormattedDate(value, format), [value, format]);
  const [viewDate, setViewDate] = useState(() => parsedValue ?? today);

  useEffect(() => {
    if (isOpen) setViewDate(parsedValue ?? today);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const days = useMemo(
    () => getCalendarDays(viewDate.getFullYear(), viewDate.getMonth()),
    [viewDate]
  );

  const changeMonth = (delta: number) => {
    setViewDate((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1));
  };

  const pickDate = (date: Date) => {
    onChange(formatDateWithTokens(date, format));
    onClose();
  };

  return (
    <div className="modal_date_field">
      <div className="modal_control_group">
        <input
          ref={inputRef}
          className="modal_control modal_text_control modal_date_control"
          type="text"
          inputMode="numeric"
          value={value}
          placeholder={placeholder || format}
          maxLength={format.length}
          autoComplete="off"
          spellCheck={false}
          onFocus={onOpen}
          onClick={onOpen}
          onBlur={onBlur}
          onChange={(event) => onChange(applyDateMask(event.target.value, format))}
        />
        <button
          type="button"
          className="modal_inline_button"
          aria-label={isOpen ? t("modal.calendar_close") : t("modal.calendar_open")}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => (isOpen ? onClose() : onOpen())}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3.5" y="5" width="17" height="15" rx="2.2" />
            <path d="M3.5 9.5h17M8 3v4M16 3v4" />
          </svg>
        </button>
      </div>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="modal_date_popover modal_popover"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
          >
            <div className="modal_date_popover_header">
              <button
                type="button"
                tabIndex={-1}
                aria-label={t("modal.previous_month")}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => changeMonth(-1)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M15 6l-6 6 6 6" />
                </svg>
              </button>
              <span>
                {tList("modal.months")[viewDate.getMonth()]} {viewDate.getFullYear()}
              </span>
              <button
                type="button"
                tabIndex={-1}
                aria-label={t("modal.next_month")}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => changeMonth(1)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </button>
            </div>
            <div className="modal_date_weekdays" aria-hidden="true">
              {tList("modal.weekdays").map((label) => (
                <span key={label}>{label}</span>
              ))}
            </div>
            <div className="modal_date_grid">
              {days.map(({ date, inMonth }) => {
                const selected = parsedValue ? isSameDay(date, parsedValue) : false;
                const isToday = isSameDay(date, today);

                return (
                  <button
                    type="button"
                    tabIndex={-1}
                    key={date.toISOString()}
                    className={`${inMonth ? "" : "outside"}${selected ? " selected" : ""}${isToday ? " today" : ""}`}
                    disabled={!inMonth}
                    aria-current={isToday ? "date" : undefined}
                    aria-selected={selected}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => pickDate(date)}
                  >
                    {date.getDate()}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              tabIndex={-1}
              className="modal_date_today_button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => pickDate(today)}
            >
              Aujourd'hui
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const getInputKey = (input: ModalInputProps) => input.key || input.name;

const isFieldRequired = (input: ModalInputProps) =>
  input.required === true || input.isRequired === true;

const isFieldEmpty = (input: ModalInputProps, value: string | number | boolean) =>
  input.type === "checkbox" ? value !== true : String(value ?? "").trim() === "";

const getInitialValue = (input: ModalInputProps): string | number | boolean => {
  if (input.defaultValue !== undefined && input.defaultValue !== null) {
    if (input.type === "date") {
      return applyDateMask(String(input.defaultValue), input.format || "JJ/MM/AAAA");
    }
    return input.defaultValue;
  }

  if (input.type === "checkbox") return false;
  if (input.type === "range") return input.min ?? 0;
  if (input.type === "colorpicker") return "#FF3837";
  if (input.type === "select") {
    const firstOption = input.options?.[0];
    if (typeof firstOption === "object") return firstOption.value;
    return firstOption ?? "";
  }

  return "";
};

const normalizeOption = (option: ModalSelectOption | string | number): ModalSelectOption =>
  typeof option === "object"
    ? option
    : {
      label: String(option),
      value: option,
    };

const resolveTheme = (
  appTheme: ModalThemeProps,
  payloadTheme?: Partial<ModalThemeProps>,
  styles?: ModalThemeOverrides
): ModalThemeProps => {
  const legacyPrimary = styles?.PrincipalColor || styles?.color;

  return {
    ...DEFAULT_THEME.modal,
    ...appTheme,
    ...payloadTheme,
    ...styles,
    corner_radius:
      styles?.borderRadius ??
      styles?.corner_radius ??
      payloadTheme?.corner_radius ??
      appTheme.corner_radius,
    colors: {
      ...DEFAULT_THEME.modal.colors,
      ...appTheme.colors,
      ...payloadTheme?.colors,
      ...styles?.colors,
      background:
        styles?.backgroundColor ||
        styles?.colors?.background ||
        payloadTheme?.colors?.background ||
        appTheme.colors.background,
      input:
        styles?.inputColor ||
        styles?.colors?.input ||
        payloadTheme?.colors?.input ||
        appTheme.colors.input,
      text:
        styles?.inputTextColor ||
        styles?.colors?.text ||
        payloadTheme?.colors?.text ||
        appTheme.colors.text,
      primary:
        legacyPrimary ||
        styles?.colors?.primary ||
        payloadTheme?.colors?.primary ||
        appTheme.colors.primary,
    },
    typography: {
      ...DEFAULT_THEME.modal.typography,
      ...appTheme.typography,
      ...payloadTheme?.typography,
      ...styles?.typography,
    },
    animations: {
      ...DEFAULT_THEME.modal.animations,
      ...appTheme.animations,
      ...payloadTheme?.animations,
      ...styles?.animations,
    },
  };
};

const Modal: FC<ModalProps> = ({ app_theme }) => {
  useLocale();
  const [payload, setPayload] = useState<ModalPayload>();
  const [visible, setVisible] = useState(false);
  const [values, setValues] = useState<ModalValues>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});
  const [openedPopover, setOpenedPopover] = useState<string>();
  const [highlightedByField, setHighlightedByField] = useState<Record<string, number>>({});
  const [canScrollDown, setCanScrollDown] = useState(false);
  const firstInputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const fieldsRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLElement | null>(null);
  const captureFirstInput = (element: HTMLInputElement | HTMLTextAreaElement | null) => {
    firstInputRef.current = element;
  };

  const theme = useMemo(
    () => resolveTheme(app_theme, payload?.theme, payload?.styles),
    [app_theme, payload?.styles, payload?.theme]
  );

  useEffect(() => {
    if (theme.font) applyFont(theme, "modal");
  }, [theme.font]);

  useEffect(() => {
    if (!visible) return;

    const timeout = window.setTimeout(() => {
      fieldsRef.current
        ?.querySelector<HTMLElement>(
          ".modal_field .modal_control, .modal_field .modal_select_trigger, .modal_field .modal_checkbox_control, .modal_field input[type=range]"
        )
        ?.focus();
    }, 80);
    return () => window.clearTimeout(timeout);
  }, [visible, payload?.request_id]);

  const updateScrollIndicator = () => {
    const fields = fieldsRef.current;
    if (!fields) return setCanScrollDown(false);

    setCanScrollDown(fields.scrollTop + fields.clientHeight < fields.scrollHeight - 2);
  };

  useEffect(() => {
    if (!visible || !fieldsRef.current) return;

    const pendingFrame = window.requestAnimationFrame(updateScrollIndicator);
    window.addEventListener("resize", updateScrollIndicator);

    return () => {
      window.cancelAnimationFrame(pendingFrame);
      window.removeEventListener("resize", updateScrollIndicator);
    };
  }, [openedPopover, payload?.request_id, visible]);

  useEffect(() => {
    if (!openedPopover || !fieldsRef.current) return;

    const container = fieldsRef.current;
    const revealOpenedPopover = () => {
      const field = container.querySelector<HTMLElement>(
        `[data-field-key="${CSS.escape(openedPopover)}"]`
      );
      const popover = field?.querySelector<HTMLElement>(".modal_popover");
      (popover ?? field)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    };

    revealOpenedPopover();
    const timeout = window.setTimeout(revealOpenedPopover, 220);
    return () => window.clearTimeout(timeout);
  }, [openedPopover]);

  useEffect(() => {
    if (!openedPopover) return;

    const highlighted = highlightedByField[openedPopover];
    if (highlighted === undefined) return;

    document
      .getElementById(`${openedPopover}_listbox_option_${highlighted}`)
      ?.scrollIntoView({ block: "nearest" });
  }, [openedPopover, highlightedByField]);

  useNuiEvent<ModalPayload>("zUIv3:webapp:modal:open", (nextPayload) => {
    nextPayload = { ...nextPayload, inputs: Array.isArray(nextPayload.inputs) ? nextPayload.inputs : [] };
    const initialValues = nextPayload.inputs.reduce<ModalValues>((result, input) => {
      result[getInputKey(input)] = getInitialValue(input);
      return result;
    }, {});

    setPayload(nextPayload);
    setValues(initialValues);
    setErrors({});
    setTouched({});
    setVisiblePasswords({});
    setOpenedPopover(undefined);
    setHighlightedByField({});
    setVisible(true);
  });

  useNuiEvent<{ request_id?: string }>("zUIv3:webapp:modal:close", ({ request_id }) => {
    if (!request_id || request_id === payload?.request_id) {
      setVisible(false);
    }
  });

  const updateValue = (key: string, value: string | number | boolean) => {
    setValues((current) => ({ ...current, [key]: value }));

    if (touched[key]) {
      const input = payload?.inputs.find((candidate) => getInputKey(candidate) === key);
      if (input) {
        const nextError = validateInput(input, value);
        setErrors((current) => ({ ...current, [key]: nextError }));
      }
    }
  };

  const validateInput = (input: ModalInputProps, value: string | number | boolean) => {
    const required = isFieldRequired(input);
    const empty = isFieldEmpty(input, value);

    if (required && empty) return t("modal.field_required");
    if (empty) return "";

    const textValue = String(value);
    if (input.minLength && textValue.length < input.minLength) {
      return `${input.minLength} caractères minimum`;
    }
    if (input.maxLength && textValue.length > input.maxLength) {
      return `${input.maxLength} caractères maximum`;
    }

    if (input.type === "number" || input.type === "range") {
      const numericValue = Number(value);
      if (!Number.isFinite(numericValue)) return t("modal.invalid_number");
      if (input.min !== undefined && numericValue < input.min) return `Minimum : ${input.min}`;
      if (input.max !== undefined && numericValue > input.max) return `Maximum : ${input.max}`;
    }

    if (input.type === "date") {
      const format = input.format || "JJ/MM/AAAA";
      if (!isValidFormattedDate(textValue, format)) return `Format attendu : ${format}`;
    }

    if (input.type === "colorpicker" && !/^#[0-9a-f]{6}$/i.test(textValue)) {
      return t("modal.invalid_hex");
    }

    return "";
  };

  const touchInput = (input: ModalInputProps) => {
    const key = getInputKey(input);
    setTouched((current) => ({ ...current, [key]: true }));
    setErrors((current) => ({ ...current, [key]: validateInput(input, values[key]) }));
  };

  const cancel = () => {
    if (!payload || !payload.closable) return;
    setVisible(false);
    fetchNui("zUIv3:webapp:modal:cancel", { request_id: payload.request_id });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!payload) return;

    const nextErrors = payload.inputs.reduce<Record<string, string>>((result, input) => {
      const key = getInputKey(input);
      result[key] = validateInput(input, values[key]);
      return result;
    }, {});
    const hasError = Object.values(nextErrors).some(Boolean);

    setTouched(
      payload.inputs.reduce<Record<string, boolean>>((result, input) => {
        result[getInputKey(input)] = true;
        return result;
      }, {})
    );
    setErrors(nextErrors);

    if (hasError) {
      return;
    }

    setVisible(false);
    fetchNui("zUIv3:webapp:modal:submit", {
      request_id: payload.request_id,
      values,
    });
  };

  const trapFocus = (event: KeyboardEvent) => {
    const fields = fieldsRef.current;
    if (!fields) return;

    const focusable = Array.from(fields.querySelectorAll<HTMLElement>(".modal_field"))
      .map((field) =>
        field.querySelector<HTMLElement>(
          ".modal_control, .modal_select_trigger, .modal_checkbox_control, input[type=range]"
        )
      )
      .filter((element): element is HTMLElement => element !== null)
      .filter(
        (element) =>
          !element.hasAttribute("disabled") &&
          element.getAttribute("tabindex") !== "-1" &&
          element.offsetParent !== null
      );

    if (focusable.length === 0) return;

    const active = document.activeElement;
    const currentIndex = focusable.findIndex((element) => element === active);
    const direction = event.shiftKey ? -1 : 1;
    const nextIndex = currentIndex === -1
      ? 0
      : (currentIndex + direction + focusable.length) % focusable.length;

    event.preventDefault();
    focusable[nextIndex].focus();
  };

  useEffect(() => {
    if (!visible) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (openedPopover) {
          event.preventDefault();
          setOpenedPopover(undefined);
          return;
        }
        if (payload?.closable) {
          event.preventDefault();
          cancel();
        }
        return;
      }

      if (event.key === "Tab") {
        trapFocus(event);
        return;
      }

      const isTextareaNewline =
        event.shiftKey && event.target instanceof HTMLTextAreaElement;
      if (event.key === "Enter" && !openedPopover && !isTextareaNewline) {
        event.preventDefault();
        dialogRef.current?.querySelector<HTMLFormElement>("form")?.requestSubmit();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [openedPopover, payload, visible]);

  const renderInput = (input: ModalInputProps, index: number) => {
    const key = getInputKey(input);
    const value = values[key];
    const error = touched[key] ? errors[key] : "";
    const required = isFieldRequired(input);
    const hasSuccess = touched[key] && !error && required && !isFieldEmpty(input, value);
    const commonInputProps = {
      value: String(value ?? ""),
      placeholder: input.placeholder || (input.type === "date" ? input.format || "JJ/MM/AAAA" : ""),
      maxLength: input.maxLength,
      onBlur: () => touchInput(input),
      onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
        updateValue(key, event.target.value),
    };

    let control: React.ReactNode = null;

    if (input.type === "text") {
      control = (
        <input
          {...commonInputProps}
          ref={index === 0 ? captureFirstInput : undefined}
          className="modal_control modal_text_control"
          type="text"
          autoComplete="off"
          spellCheck={false}
        />
      );
    }

    if (input.type === "date") {
      const format = input.format || "JJ/MM/AAAA";
      const isOpen = openedPopover === key;

      control = (
        <DateFieldControl
          value={String(value ?? "")}
          format={format}
          placeholder={input.placeholder}
          isOpen={isOpen}
          inputRef={index === 0 ? captureFirstInput : undefined}
          onChange={(nextValue) => updateValue(key, nextValue)}
          onBlur={() => {
            touchInput(input);
            setOpenedPopover((current) => (current === key ? undefined : current));
          }}
          onOpen={() => setOpenedPopover(key)}
          onClose={() => setOpenedPopover((current) => (current === key ? undefined : current))}
        />
      );
    }

    if (input.type === "password") {
      control = (
        <div className="modal_control_group">
          <input
            {...commonInputProps}
            ref={index === 0 ? captureFirstInput : undefined}
            className="modal_control modal_text_control"
            type={visiblePasswords[key] ? "text" : "password"}
            autoComplete="off"
          />
          <button
            className="modal_inline_button"
            type="button"
            aria-label={visiblePasswords[key] ? "Masquer" : "Afficher"}
            onClick={() => setVisiblePasswords((current) => ({ ...current, [key]: !current[key] }))}
          >
            {visiblePasswords[key] ? (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 3l18 18M10.6 10.7a2 2 0 002.7 2.7M9.9 4.2A10.7 10.7 0 0112 4c5.4 0 9 5.5 9 5.5a15.4 15.4 0 01-2.3 2.8M6.2 6.2C4.1 7.7 3 9.5 3 9.5S6.6 15 12 15c1 0 2-.2 2.8-.5" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 12s3.6-5.5 9-5.5 9 5.5 9 5.5-3.6 5.5-9 5.5S3 12 3 12z" />
                <circle cx="12" cy="12" r="2.5" />
              </svg>
            )}
          </button>
        </div>
      );
    }

    if (input.type === "number") {
      const step = input.step ?? 1;
      const changeNumber = (direction: number) => {
        const next = toNumber(value, 0) + step * direction;
        updateValue(key, Math.min(input.max ?? next, Math.max(input.min ?? next, next)));
      };

      control = (
        <div className="modal_control_group modal_number_control">
          <button type="button" onClick={() => changeNumber(-1)} aria-label="Diminuer">
            −
          </button>
          <input
            {...commonInputProps}
            ref={index === 0 ? captureFirstInput : undefined}
            className="modal_control modal_text_control"
            type="text"
            inputMode="decimal"
            onChange={(event) =>
              updateValue(key, sanitizeNumber(event.target.value, (input.min ?? 0) < 0))
            }
          />
          <button type="button" onClick={() => changeNumber(1)} aria-label="Augmenter">
            +
          </button>
        </div>
      );
    }

    if (input.type === "textarea") {
      control = (
        <textarea
          ref={index === 0 ? captureFirstInput : undefined}
          className="modal_control modal_textarea_control"
          value={String(value ?? "")}
          placeholder={input.placeholder}
          maxLength={input.maxLength}
          onBlur={() => touchInput(input)}
          onChange={(event) => updateValue(key, event.target.value)}
        />
      );
    }

    if (input.type === "checkbox") {
      control = (
        <button
          className={`modal_checkbox_control${value === true ? " active" : ""}`}
          type="button"
          role="checkbox"
          aria-checked={value === true}
          onClick={() => updateValue(key, value !== true)}
          onBlur={() => touchInput(input)}
        >
          <span className="modal_checkbox_mark" aria-hidden="true">
            <svg viewBox="0 0 16 16">
              <path d="M3 8.2l3.1 3.1L13 4.7" />
            </svg>
          </span>
        </button>
      );
    }

    if (input.type === "colorpicker") {
      control = (
        <ColorPickerControl
          value={String(value)}
          presets={input.presets}
          onChange={(color) => updateValue(key, color)}
          onBlur={() => touchInput(input)}
        />
      );
    }

    if (input.type === "select") {
      const options = (input.options || []).map(normalizeOption);
      const selectedIndex = options.findIndex((option) => String(option.value) === String(value));
      const isOpen = openedPopover === key;
      const highlighted = highlightedByField[key] ?? Math.max(0, selectedIndex);
      const listboxId = `${key}_listbox`;

      const openSelect = (startIndex?: number) => {
        setOpenedPopover(key);
        setHighlightedByField((current) => ({
          ...current,
          [key]: startIndex ?? Math.max(0, selectedIndex),
        }));
      };

      const closeSelect = () => {
        setOpenedPopover((current) => (current === key ? undefined : current));
      };

      const pickOption = (index: number) => {
        const option = options[index];
        if (!option) return;
        updateValue(key, option.value);
        closeSelect();
      };

      const handleTriggerKeyDown = (event: React.KeyboardEvent) => {
        if (options.length === 0) return;

        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          if (!isOpen) {
            openSelect();
            return;
          }
          setHighlightedByField((current) => {
            const currentIndex = current[key] ?? 0;
            const nextIndex =
              event.key === "ArrowDown"
                ? Math.min(options.length - 1, currentIndex + 1)
                : Math.max(0, currentIndex - 1);
            return { ...current, [key]: nextIndex };
          });
          return;
        }

        if (event.key === "Home" && isOpen) {
          event.preventDefault();
          setHighlightedByField((current) => ({ ...current, [key]: 0 }));
          return;
        }

        if (event.key === "End" && isOpen) {
          event.preventDefault();
          setHighlightedByField((current) => ({ ...current, [key]: options.length - 1 }));
          return;
        }

        if ((event.key === "Enter" || event.key === " ") && isOpen) {
          event.preventDefault();
          pickOption(highlighted);
        }
      };

      control = (
        <div className={`modal_select_control${isOpen ? " open" : ""}`}>
          <button
            type="button"
            className="modal_select_trigger"
            role="combobox"
            aria-haspopup="listbox"
            aria-expanded={isOpen}
            aria-controls={listboxId}
            aria-activedescendant={isOpen ? `${listboxId}_option_${highlighted}` : undefined}
            onClick={() => (isOpen ? closeSelect() : openSelect())}
            onKeyDown={handleTriggerKeyDown}
            onBlur={() => {
              window.setTimeout(() => touchInput(input), 0);
              closeSelect();
            }}
          >
            <span>{options[selectedIndex]?.label || input.placeholder || t("modal.select")}</span>
            <svg className="modal_select_chevron" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
          <AnimatePresence>
            {isOpen && (
              <motion.div
                className="modal_select_options modal_popover"
                id={listboxId}
                role="listbox"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
              >
                {options.map((option, index) => (
                  <button
                    type="button"
                    tabIndex={-1}
                    id={`${listboxId}_option_${index}`}
                    key={String(option.value)}
                    role="option"
                    aria-selected={index === selectedIndex}
                    className={`${index === selectedIndex ? "active" : ""}${index === highlighted ? " highlighted" : ""
                      }`}
                    onMouseEnter={() =>
                      setHighlightedByField((current) => ({ ...current, [key]: index }))
                    }
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => pickOption(index)}
                  >
                    <span className="modal_select_option_text">
                      <span>{option.label}</span>
                      {option.description && <small>{option.description}</small>}
                    </span>
                    {index === selectedIndex && (
                      <svg className="modal_select_check" viewBox="0 0 16 16" aria-hidden="true">
                        <path d="M3 8.2l3.1 3.1L13 4.7" />
                      </svg>
                    )}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      );
    }

    if (input.type === "range") {
      const min = input.min ?? 0;
      const max = input.max ?? 100;
      const numericValue = toNumber(value, min);
      const percentage = ((numericValue - min) / Math.max(1, max - min)) * 100;

      control = (
        <div className="modal_range_control">
          <input
            type="range"
            min={min}
            max={max}
            step={input.step ?? 1}
            value={numericValue}
            style={{ "--modal-range-value": `${percentage}%` } as CSSProperties}
            onChange={(event) => updateValue(key, Number(event.target.value))}
            onBlur={() => touchInput(input)}
          />
          <span>{numericValue}</span>
        </div>
      );
    }

    return (
      <motion.div
        className={`modal_field${error ? " has_error" : ""}${hasSuccess ? " has_success" : ""}`}
        key={key}
        data-field-key={key}
        initial={getItemsInAnimation(theme.animations.onItems)}
        animate={menuAnimationTarget}
        transition={{
          ...itemsTransition,
          delay: Math.min(index, 10) * itemsStaggerDelay,
        }}
      >
        <div className="modal_field_heading">
          <div>
            <label>{input.label || input.name}</label>
            {required && <span>{t("modal.required")}</span>}
          </div>
          {input.description && <p>{input.description}</p>}
        </div>
        {control}
        <div className="modal_field_footer">
          <span>{error || " "}</span>
          {input.maxLength && (
            <small>
              {String(value ?? "").length}/{input.maxLength}
            </small>
          )}
        </div>
      </motion.div>
    );
  };

  const cssVariables = {
    "--modal-primary": theme.colors.primary,
    "--modal-submit": payload?.danger ? theme.colors.error : theme.colors.primary,
    "--modal-primary-text": theme.colors.primary_text,
    "--modal-background": theme.colors.background,
    "--modal-surface": theme.colors.surface,
    "--modal-surface-hover": theme.colors.surface_hover,
    "--modal-input": theme.colors.input,
    "--modal-input-hover": theme.colors.input_hover,
    "--modal-input-focus": theme.colors.input_focus,
    "--modal-text": theme.colors.text,
    "--modal-muted": theme.colors.muted,
    "--modal-placeholder": theme.colors.placeholder,
    "--modal-border": theme.colors.border,
    "--modal-error": theme.colors.error,
    "--modal-success": theme.colors.success,
    "--modal-cancel": theme.colors.cancel,
    "--modal-cancel-text": theme.colors.cancel_text,
    "--modal-field-radius": `${theme.field_corner_radius}em`,
    "--modal-button-radius": `${theme.button_corner_radius}em`,
    "--modal-input-height": `${theme.input_height}vh`,
    "--modal-button-height": `${theme.button_height}vh`,
    "--modal-gap": `${theme.gap}vh`,
    "--modal-title-size": `${theme.typography.title_size}rem`,
    "--modal-description-size": `${theme.typography.description_size}rem`,
    "--modal-label-size": `${theme.typography.label_size}rem`,
    "--modal-input-size": `${theme.typography.input_size}rem`,
    "--modal-hint-size": `${theme.typography.hint_size}rem`,
    "--modal-button-size": `${theme.typography.button_size}rem`,
  } as CSSProperties;

  return (
    <AnimatePresence>
      {visible && payload && (
        <motion.div
          id="modal_overlay"
          style={{
            ...cssVariables,
            backgroundColor: theme.colors.overlay,
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) cancel();
          }}
        >
          <motion.section
            id="modal"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal_title"
            initial={getMenuInAnimation(theme.animations.onOpen)}
            animate={menuAnimationTarget}
            exit={getMenuOutAnimation(theme.animations.onClose)}
            transition={menuTransition}
            style={{
              width: `${theme.width}vw`,
              maxHeight: `${theme.max_height}vh`,
              padding: `${theme.padding}vw`,
              borderRadius: `${theme.corner_radius}em`,
              borderWidth: theme.border_width,
              boxShadow: theme.shadow ? `0 26px 90px rgba(0, 0, 0, 0.58)` : "none",
            }}
          >
            <header className="modal_header">
              <div className="modal_header_icon" aria-hidden="true">
                <span />
              </div>
              <div>
                <h2 id="modal_title">{payload.title}</h2>
                {payload.description && <p>{payload.description}</p>}
              </div>
              {payload.closable && (
                <button type="button" className="modal_close" onClick={cancel} aria-label={t("common.close")}>
                  ×
                </button>
              )}
            </header>

            <form onSubmit={submit} noValidate>
              <div className="modal_fields_wrapper">
                <div className="modal_fields" ref={fieldsRef} onScroll={updateScrollIndicator}>
                  {payload.inputs.map(renderInput)}
                </div>
                <AnimatePresence>
                  {canScrollDown && (
                    <motion.div
                      className="modal_scroll_hint_row"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.18, ease: "easeInOut" }}
                    >
                      <button
                        type="button"
                        className="modal_scroll_hint"
                        aria-label={t("modal.show_more")}
                        onClick={() =>
                          fieldsRef.current?.scrollBy({
                            top: Math.max(80, fieldsRef.current.clientHeight * 0.55),
                            behavior: "smooth",
                          })
                        }
                      >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M6 9l6 6 6-6" />
                        </svg>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <footer className="modal_actions">
                {payload.closable && (
                  <button type="button" className="modal_cancel" onClick={cancel}>
                    {payload.cancel_label}
                  </button>
                )}
                <button type="submit" className="modal_submit">
                  {payload.submit_label}
                </button>
              </footer>
            </form>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default Modal;
