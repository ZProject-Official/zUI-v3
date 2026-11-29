const GAMEPAD_KEYS: Record<string, string> = {
  "b_0": "↑", "b_1": "↓", "b_2": "←", "b_3": "→",
  "b_4": "START", "b_5": "SELECT", "b_6": "L3", "b_7": "R3",
  "b_8": "LB", "b_9": "RB", "b_10": "LT", "b_11": "RT",
  "b_12": "A", "b_13": "B", "b_14": "X", "b_15": "Y",
};

const SPECIAL_KEYS: Record<string, string> = {
  b_100: "LMB", b_101: "RMB", b_102: "MMB",
  b_103: "M4", b_104: "M5", b_105: "M6", b_106: "M7", b_107: "M8",
  b_108: "M9", b_109: "M10", b_110: "M11", b_115: "WHEEL ↑", b_116: "WHEEL ↓",
  b_130: "NUM −", b_131: "NUM +", b_134: "NUM ×", b_135: "NUM ENTER",
  b_137: "NUM 1", b_138: "NUM 2", b_139: "NUM 3", b_140: "NUM 4", b_141: "NUM 5",
  b_142: "NUM 6", b_143: "NUM 7", b_144: "NUM 8", b_145: "NUM 9",
  b_194: "↑", b_195: "↓", b_196: "←", b_197: "→", b_198: "DELETE",
  b_199: "ESC", b_200: "INSERT", b_201: "END", b_210: "DELETE", b_211: "INSERT",
  b_212: "END", b_1000: "SHIFT", b_1002: "TAB", b_1003: "ENTER",
  b_1004: "BACKSPACE", b_1008: "HOME", b_1009: "PAGE UP", b_1010: "PAGE DOWN",
  b_1012: "CAPS", b_1013: "CTRL", b_1014: "RIGHT CTRL", b_1015: "ALT",
  b_1055: "HOME", b_1056: "PAGE UP", b_2000: "SPACE",
};

for (let index = 170; index <= 193; index += 1) SPECIAL_KEYS[`b_${index}`] = `F${index - 169}`;

const KEY_ALIASES: Record<string, string> = {
  UP: "?", DOWN: "?", LEFT: "?", RIGHT: "?",
  RETURN: "ENTER", ESCAPE: "ESC", BACK: "BACKSPACE", CAPITAL: "CAPS",
  LCONTROL: "CTRL", RCONTROL: "CTRL", LSHIFT: "SHIFT", RSHIFT: "SHIFT",
  LEFTCONTROL: "CTRL", RIGHTCONTROL: "CTRL", LEFTCTRL: "CTRL", RIGHTCTRL: "CTRL",
  LEFTSHIFT: "SHIFT", RIGHTSHIFT: "SHIFT", LEFTALT: "ALT", RIGHTALT: "ALT",
  LMENU: "ALT", RMENU: "ALT", SPACEBAR: "SPACE", SPACE: "SPACE", MWHEELUP: "WHEEL ↑",
  MWHEELDOWN: "WHEEL ↓", MOUSE_LEFT: "LMB", MOUSE_RIGHT: "RMB",
  MOUSE_MIDDLE: "MMB", MOUSE1: "LMB", MOUSE2: "RMB", MOUSE3: "MMB",
  LBUTTON: "LMB", RBUTTON: "RMB", MBUTTON: "MMB", WHEELUP: "WHEEL ↑",
  WHEELDOWN: "WHEEL ↓", SCROLLWHEEL_UP: "WHEEL ↑", SCROLLWHEEL_DOWN: "WHEEL ↓",
  PRIOR: "PAGE UP", NEXT: "PAGE DOWN", SNAPSHOT: "PRINT SCREEN",
};

export const resolveKey = (rawKey: string) => {
  const value = String(rawKey ?? "").trim();
  const lower = value.toLowerCase();
  if (SPECIAL_KEYS[lower]) {
    const mouse = /^b_10\d$|^b_11[056]$/.test(lower);
    return { text: SPECIAL_KEYS[lower], device: mouse ? "mouse" : "keyboard" };
  }
  if (GAMEPAD_KEYS[lower]) return { text: GAMEPAD_KEYS[lower], device: "gamepad" };
  if (/^b_\d+$/i.test(value)) return { text: `PAD ${value.slice(2)}`, device: "gamepad" };

  const withoutToken = value.replace(/^t_/i, "").replace(/^~/, "").replace(/~$/, "");
  const upper = withoutToken.toUpperCase().replace(/^INPUT_/, "").replace(/[ -]+/g, "_");
  const aliased = KEY_ALIASES[upper];
  const numpad = upper.match(/^(?:NUMPAD|NUM)(\d)$/);
  const text = aliased ?? (numpad ? `NUM ${numpad[1]}` : upper.replace(/_/g, " "));
  const mouse = /MOUSE|WHEEL|LMB|RMB|MMB/.test(text);
  return { text, device: mouse ? "mouse" : "keyboard" };
};

export const keyboardEventToKey = (event: KeyboardEvent): string | undefined => {
  if (event.isComposing || event.key === "Dead" || event.key === "Process") return;
  const modifiers: Record<string, string> = {
    ShiftLeft: "LSHIFT", ShiftRight: "RSHIFT", ControlLeft: "LCONTROL",
    ControlRight: "RCONTROL", AltLeft: "LMENU", AltRight: "RMENU",
  };
  if (modifiers[event.code]) return modifiers[event.code];
  const named: Record<string, string> = {
    Enter: "RETURN", Backspace: "BACK", Escape: "ESCAPE", Tab: "TAB", " ": "SPACE",
    Shift: "LSHIFT", Control: "LCONTROL", Alt: "LMENU",
    ArrowUp: "UP", ArrowDown: "DOWN", ArrowLeft: "LEFT", ArrowRight: "RIGHT",
    Insert: "INSERT", Delete: "DELETE", Home: "HOME", End: "END",
    PageUp: "PRIOR", PageDown: "NEXT", CapsLock: "CAPITAL",
  };
  if (named[event.key]) return named[event.key];
  if (/^[a-z0-9]$/i.test(event.key) || /^F([1-9]|1[0-2])$/.test(event.key)) return event.key.toUpperCase();
  if (/^Digit[0-9]$/.test(event.code)) return event.code.slice(-1);
};
