import { ReactNode, useCallback, useEffect, useRef, useState, type FC } from "react";

import "./app.scss";
import { app_mode } from "@src/environment";
import clamp from "@src/utils/clamp";
import { fetchNui } from "@src/utils/fetchNui";
import { DEFAULT_THEME, ThemeProps } from "@src/types/theme";

import Menu from "../features/menu/menu";
import Info from "../features/info/info";
import ContextMenu from "../features/context/context";
import Modal from "../features/modal/modal";
import Help from "../features/help/help";
import Notifications from "../features/notifications/notifications";
import SkillCheck from "../features/skillcheck/skillcheck";
import Interaction from "../features/interaction/interaction";
import Debug from "../features/debug/debug";
import Radial from "../features/radial/radial";
import { useNuiEvent } from "@src/utils/useNuiEvent";
import ErrorBoundary from "../shared/errorBoundary/errorBoundary";
import { t, useLocale } from "@src/utils/i18n";

const features = {
  menu: (theme, editMode) => <Menu app_theme={theme.menu} editMode={editMode} />,
  info: (theme, editMode) => <Info app_theme={theme.info} editMode={editMode} />,
  help: (theme, editMode) => <Help app_theme={theme.help} editMode={editMode} />,
  notifications: (theme, editMode) => (
    <Notifications app_theme={theme.notifications} editMode={editMode} />
  ),
} satisfies Record<
  "menu" | "info" | "help" | "notifications",
  (theme: ThemeProps, editMode: boolean) => ReactNode
>;

const featureEntries = Object.entries(features) as Array<
  [keyof typeof features, (theme: ThemeProps, editMode: boolean) => ReactNode]
>;
type FeatureKey = keyof typeof features;
const featureKeys = Object.keys(features) as FeatureKey[];

const getFeatureLabel = (key: FeatureKey) => t(`edit.feature.${key}`);

type LayoutPosition = { x: number; y: number };

type LayoutSnapshot = {
  positions: Record<FeatureKey, LayoutPosition>;
  scales: Record<FeatureKey, number>;
};

type FeatureSnapshot = {
  position: LayoutPosition;
  scale: number;
};

type FeatureHistory = {
  past: FeatureSnapshot[];
  future: FeatureSnapshot[];
};

type DragState = {
  key: FeatureKey;
  startX: number;
  startY: number;
  pointerStartX: number;
  pointerStartY: number;
  maxX: number;
  maxY: number;
  startSnapshot: FeatureSnapshot;
};

type ResizeState = {
  key: FeatureKey;
  directionX: -1 | 1;
  directionY: -1 | 1;
  anchorX: number;
  anchorY: number;
  startScale: number;
  minScale: number;
  maxScale: number;
  pointerStartX: number;
  pointerStartY: number;
  baseWidthInPx: number;
  baseHeightInPx: number;
  startSnapshot: FeatureSnapshot;
};

const DEFAULT_SCALE = 2;
const MIN_SCALE = 0.2;
const MAX_SCALE = 8;
const MIN_LAYOUT_WIDTH_IN_PX = 260;
const FALLBACK_LAYOUT_HEIGHT_IN_PX = 260;
const HISTORY_LIMIT = 100;
const STORAGE_PREFIX = "zUIv3:";
const SNAP_THRESHOLD_PX = 8;
const STICK_THRESHOLD_PX = 16;
const GRID_SIZE_PX = 20;

type SnapGuide = { type: "vertical" | "horizontal"; position: number };

const getBoxEdges = (x: number, y: number, width: number, height: number) => ({
  left: x,
  centerX: x + width / 2,
  right: x + width,
  top: y,
  centerY: y + height / 2,
  bottom: y + height,
});

const parseStoredNumber = (value: string | null, fallback: number) => {
  if (value === null || value.trim() === "") return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const clampScale = (value: number) => {
  if (!Number.isFinite(value)) return DEFAULT_SCALE;
  return clamp(value, MIN_SCALE, MAX_SCALE);
};

const getMinScaleForWidth = (baseWidthInPx: number) => {
  if (baseWidthInPx <= 0) return MIN_SCALE;

  const minScale = Math.max(MIN_SCALE, MIN_LAYOUT_WIDTH_IN_PX / baseWidthInPx);

  return Number.isFinite(minScale) ? clampScale(minScale) : MIN_SCALE;
};

const parseDefaultPosition = (value: string | number | undefined, viewportSize: number) => {
  if (typeof value === "number") return value;
  if (!value) return 0;

  const trimmedValue = value.trim();
  if (trimmedValue.endsWith("%")) {
    const percent = Number(trimmedValue.slice(0, -1));
    return Number.isFinite(percent) ? (viewportSize * percent) / 100 : 0;
  }

  const parsed = Number(trimmedValue);
  return Number.isFinite(parsed) ? parsed : 0;
};

const isEditableTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;

  const tagName = target.tagName;
  return tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT";
};

const clonePositions = (positions: Record<FeatureKey, LayoutPosition>) =>
  featureKeys.reduce(
    (acc, key) => {
      acc[key] = { ...positions[key] };
      return acc;
    },
    {} as Record<FeatureKey, LayoutPosition>
  );

export const ResizeHandles = [
  {
    id: "nw",
    cursor: "nwse-resize",
    position: { top: -5, left: -5 },
    directionX: -1,
    directionY: -1,
  },
  {
    id: "ne",
    cursor: "nesw-resize",
    position: { top: -5, right: -5 },
    directionX: 1,
    directionY: -1,
  },
  {
    id: "sw",
    cursor: "nesw-resize",
    position: { bottom: -5, left: -5 },
    directionX: -1,
    directionY: 1,
  },
  {
    id: "se",
    cursor: "nwse-resize",
    position: { bottom: -5, right: -5 },
    directionX: 1,
    directionY: 1,
  },
] as const;

const UndoIcon: FC = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <polyline
      points="1 4 1 10 7 10"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const RedoIcon: FC = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <polyline
      points="23 4 23 10 17 10"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const ResetIcon: FC = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
    <line
      x1="15"
      y1="9"
      x2="9"
      y2="15"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <line
      x1="9"
      y1="9"
      x2="15"
      y2="15"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

const App: FC = () => {
  useLocale();
  const [theme, setTheme] = useState<ThemeProps>();
  const [editMode, setEditMode] = useState<boolean>(app_mode == "dev");
  const [selectedLayout, setSelectedLayout] = useState<FeatureKey | "">("");
  const [snapGuides, setSnapGuides] = useState<SnapGuide[]>([]);
  const [gridActive, setGridActive] = useState(false);
  const gridActiveRef = useRef(false);

  const initPositions = featureKeys.reduce(
    (acc, key) => {
      acc[key] = {
        x: parseStoredNumber(localStorage.getItem(`zUIv3:${key}:x_position`), 0),
        y: parseStoredNumber(localStorage.getItem(`zUIv3:${key}:y_position`), 0),
      };
      return acc;
    },
    {} as Record<FeatureKey, { x: number; y: number }>
  );

  const initScales = featureKeys.reduce(
    (acc, key) => {
      acc[key] = clampScale(
        parseStoredNumber(localStorage.getItem(`zUIv3:${key}:scale`), DEFAULT_SCALE)
      );
      return acc;
    },
    {} as Record<FeatureKey, number>
  );

  const [positions, setPositions] =
    useState<Record<FeatureKey, { x: number; y: number }>>(initPositions);
  const [scales, setScales] = useState<Record<FeatureKey, number>>(initScales);
  const positionsRef = useRef<Record<FeatureKey, { x: number; y: number }>>(initPositions);
  const scalesRef = useRef<Record<FeatureKey, number>>(initScales);
  const defaultLayoutsRef = useRef(new Set(featureKeys.filter((key) =>
    localStorage.getItem(`${STORAGE_PREFIX}${key}:default_layout`) === "true" ||
    localStorage.getItem(`${STORAGE_PREFIX}${key}:x_position`) === null ||
    localStorage.getItem(`${STORAGE_PREFIX}${key}:y_position`) === null
  )));
  const dragStateRef = useRef<DragState | null>(null);
  const resizeStateRef = useRef<ResizeState | null>(null);
  const layoutRefs = useRef<Partial<Record<FeatureKey, HTMLDivElement | null>>>({});
  const featureHistoryRef = useRef<Record<FeatureKey, FeatureHistory>>(
    featureKeys.reduce(
      (acc, key) => {
        acc[key] = { past: [], future: [] };
        return acc;
      },
      {} as Record<FeatureKey, FeatureHistory>
    )
  );
  const ignoreNextAppClickRef = useRef(false);

  const getLayoutSnapshot = useCallback(
    (): LayoutSnapshot => ({
      positions: clonePositions(positionsRef.current),
      scales: { ...scalesRef.current },
    }),
    []
  );

  const getFeatureSnapshot = useCallback(
    (key: FeatureKey): FeatureSnapshot => ({
      position: { ...positionsRef.current[key] },
      scale: scalesRef.current[key],
    }),
    []
  );

  const persistLayoutSnapshot = useCallback(
    (snapshot = getLayoutSnapshot()) => {
      featureKeys.forEach((key) => {
        const position = snapshot.positions[key];
        const scale = snapshot.scales[key];

        localStorage.setItem(`zUIv3:${key}:x_position`, String(position.x));
        localStorage.setItem(`zUIv3:${key}:y_position`, String(position.y));
        localStorage.setItem(`zUIv3:${key}:scale`, String(scale));
        localStorage.setItem(`${STORAGE_PREFIX}${key}:default_layout`, String(defaultLayoutsRef.current.has(key)));
      });
    },
    [getLayoutSnapshot]
  );

  const applyLayoutSnapshot = useCallback(
    (snapshot: LayoutSnapshot, shouldPersist = true) => {
      const nextPositions = clonePositions(snapshot.positions);
      const nextScales = { ...snapshot.scales };

      positionsRef.current = nextPositions;
      scalesRef.current = nextScales;
      setPositions(nextPositions);
      setScales(nextScales);

      if (shouldPersist) {
        persistLayoutSnapshot({ positions: nextPositions, scales: nextScales });
      }
    },
    [persistLayoutSnapshot]
  );

  const suppressNextAppClick = useCallback(() => {
    ignoreNextAppClickRef.current = true;
    window.setTimeout(() => {
      ignoreNextAppClickRef.current = false;
    }, 0);
  }, []);

  const getLayoutWidth = useCallback(
    (key: FeatureKey) => {
      const fallbackWidth = DEFAULT_THEME[key]?.width ?? 10;
      const width = Number(theme?.[key]?.width ?? fallbackWidth);

      return Number.isFinite(width) && width > 0 ? width : fallbackWidth;
    },
    [theme]
  );

  const getDefaultLayoutSnapshot = useCallback(
    (): LayoutSnapshot => ({
      positions: featureKeys.reduce(
        (acc, key) => {
          const defaultPosition =
            theme?.[key]?.default_position ?? DEFAULT_THEME[key]?.default_position;

          const element = layoutRefs.current[key];
          const scale = Math.max(DEFAULT_SCALE, key === "help" ? MIN_SCALE :
            getMinScaleForWidth(getLayoutWidth(key) * window.innerWidth / 100));
          const visualScale = scale / DEFAULT_SCALE;
          const width = key === "help" && element?.offsetWidth
            ? element.offsetWidth * visualScale
            : getLayoutWidth(key) * window.innerWidth / 100 * scale;
          const height = (element?.offsetHeight ?? 0) * visualScale;
          let x = parseDefaultPosition(defaultPosition?.x, window.innerWidth);
          let y = parseDefaultPosition(defaultPosition?.y, window.innerHeight);
          if (defaultPosition?.anchor === "top-right" || defaultPosition?.anchor === "bottom-right") {
            x -= width;
          }
          if (defaultPosition?.anchor === "bottom-center") x -= width / 2;
          if (defaultPosition?.anchor === "bottom-center" || defaultPosition?.anchor === "bottom-right") {
            y -= height;
          }
          acc[key] = {
            x: clamp(x, 16, Math.max(16, window.innerWidth - width - 16)),
            y: clamp(y, 16, Math.max(16, window.innerHeight - height - 16)),
          };
          return acc;
        },
        {} as Record<FeatureKey, LayoutPosition>
      ),
      scales: featureKeys.reduce(
        (acc, key) => {
          const layoutWidth = getLayoutWidth(key);
          const vwInPx = window.innerWidth / 100;
          const minScale = key === "help" ? MIN_SCALE : getMinScaleForWidth(layoutWidth * vwInPx);

          acc[key] = Math.max(DEFAULT_SCALE, minScale);
          return acc;
        },
        {} as Record<FeatureKey, number>
      ),
    }),
    [getLayoutWidth, theme]
  );

  const getLayoutSize = useCallback(
    (key: FeatureKey, scaleOverride?: number) => {
      const layoutWidth = getLayoutWidth(key);
      const rawScale = clampScale(scaleOverride ?? scalesRef.current[key]);
      const vwInPx = window.innerWidth / 100;
      const minScale = key === "help" ? MIN_SCALE : getMinScaleForWidth(layoutWidth * vwInPx);
      const scale = clamp(rawScale, minScale, MAX_SCALE);
      const widthInVw = scale * layoutWidth;

      return {
        widthInVw,
        widthInPx: widthInVw * vwInPx,
        baseWidthInVw: DEFAULT_SCALE * layoutWidth,
        visualScale: scale / DEFAULT_SCALE,
      };
    },
    [getLayoutWidth]
  );

  const getRenderedLayoutSize = useCallback(
    (key: FeatureKey, scaleOverride?: number) => {
      if (scaleOverride === undefined) {
        const layoutElement = layoutRefs.current[key];
        const layoutRect = layoutElement?.getBoundingClientRect();

        if (layoutRect && layoutRect.width > 0 && layoutRect.height > 0) {
          return {
            widthInPx: layoutRect.width,
            heightInPx: layoutRect.height,
          };
        }
      }

      const layoutSize = getLayoutSize(key, scaleOverride);
      return {
        widthInPx: layoutSize.widthInPx,
        heightInPx: FALLBACK_LAYOUT_HEIGHT_IN_PX,
      };
    },
    [getLayoutSize]
  );

  const setLayoutScale = useCallback((key: FeatureKey, nextScale: number) => {
    const safeScale = Math.round(clampScale(nextScale) * 10000) / 10000;
    const currentScales = scalesRef.current;

    if (currentScales[key] === safeScale) return;

    defaultLayoutsRef.current.delete(key);
    const updated = { ...currentScales, [key]: safeScale };
    scalesRef.current = updated;
    setScales(updated);
  }, []);

  const setLayoutPosition = useCallback(
    (key: FeatureKey, nextPosition: { x: number; y: number }) => {
      const currentPositions = positionsRef.current;
      const currentPosition = currentPositions[key];
      if (currentPosition.x === nextPosition.x && currentPosition.y === nextPosition.y) return;

      defaultLayoutsRef.current.delete(key);
      const updated = { ...currentPositions, [key]: nextPosition };
      positionsRef.current = updated;
      setPositions(updated);
    },
    []
  );

  const applyFeatureSnapshot = useCallback(
    (key: FeatureKey, snapshot: FeatureSnapshot) => {
      setLayoutPosition(key, snapshot.position);
      setLayoutScale(key, snapshot.scale);
      persistLayoutSnapshot();
    },
    [persistLayoutSnapshot, setLayoutPosition, setLayoutScale]
  );

  const pushFeatureHistory = useCallback(
    (key: FeatureKey, before: FeatureSnapshot) => {
      const after = getFeatureSnapshot(key);
      if (
        before.position.x === after.position.x &&
        before.position.y === after.position.y &&
        before.scale === after.scale
      ) {
        return;
      }

      const history = featureHistoryRef.current[key];
      history.past.push(before);
      if (history.past.length > HISTORY_LIMIT) {
        history.past.shift();
      }
      history.future = [];
    },
    [getFeatureSnapshot]
  );

  const undoFeature = useCallback(
    (key: FeatureKey) => {
      const history = featureHistoryRef.current[key];
      const previous = history.past.pop();
      if (!previous) return;

      history.future.push(getFeatureSnapshot(key));
      if (history.future.length > HISTORY_LIMIT) {
        history.future.shift();
      }
      applyFeatureSnapshot(key, previous);
    },
    [applyFeatureSnapshot, getFeatureSnapshot]
  );

  const redoFeature = useCallback(
    (key: FeatureKey) => {
      const history = featureHistoryRef.current[key];
      const nextSnapshot = history.future.pop();
      if (!nextSnapshot) return;

      history.past.push(getFeatureSnapshot(key));
      if (history.past.length > HISTORY_LIMIT) {
        history.past.shift();
      }
      applyFeatureSnapshot(key, nextSnapshot);
    },
    [applyFeatureSnapshot, getFeatureSnapshot]
  );

  const resetFeature = useCallback(
    (key: FeatureKey) => {
      const before = getFeatureSnapshot(key);
      const defaultSnapshot = getDefaultLayoutSnapshot();
      applyFeatureSnapshot(key, {
        position: defaultSnapshot.positions[key],
        scale: defaultSnapshot.scales[key],
      });
      defaultLayoutsRef.current.add(key);
      localStorage.setItem(`${STORAGE_PREFIX}${key}:default_layout`, "true");
      pushFeatureHistory(key, before);
    },
    [applyFeatureSnapshot, getDefaultLayoutSnapshot, getFeatureSnapshot, pushFeatureHistory]
  );

  const startDrag = useCallback(
    (key: FeatureKey, clientX: number, clientY: number) => {
      const layoutSize = getRenderedLayoutSize(key);
      const maxX = Math.max(0, window.innerWidth - layoutSize.widthInPx);
      const maxY = Math.max(0, window.innerHeight - layoutSize.heightInPx);
      const currentPosition = positionsRef.current[key];

      dragStateRef.current = {
        key,
        startX: currentPosition.x,
        startY: currentPosition.y,
        pointerStartX: clientX,
        pointerStartY: clientY,
        maxX,
        maxY,
        startSnapshot: getFeatureSnapshot(key),
      };
      resizeStateRef.current = null;
    },
    [getFeatureSnapshot, getRenderedLayoutSize]
  );

  const startResize = useCallback(
    (key: FeatureKey, directionX: -1 | 1, directionY: -1 | 1, clientX: number, clientY: number) => {
      const currentPosition = positionsRef.current[key];
      const layoutWidth = getLayoutWidth(key);
      const vwInPx = window.innerWidth / 100;
      const layoutRect = layoutRefs.current[key]?.getBoundingClientRect();
      const uniformScale = true;
      const baseWidthInPx =
        key === "help" && layoutRect?.width
          ? layoutRect.width / clampScale(scalesRef.current[key])
          : layoutWidth * vwInPx;

      if (baseWidthInPx <= 0) return;

      const currentScale = Math.max(
        clampScale(scalesRef.current[key]),
        key === "help" ? MIN_SCALE : getMinScaleForWidth(baseWidthInPx)
      );
      const startWidthInPx =
        layoutRect?.width && layoutRect.width > 0 ? layoutRect.width : baseWidthInPx * currentScale;
      const startHeightInPx = layoutRect?.height || FALLBACK_LAYOUT_HEIGHT_IN_PX;
      const baseHeightInPx = uniformScale ? startHeightInPx / currentScale : 0;

      const anchorX = directionX === -1 ? currentPosition.x + startWidthInPx : currentPosition.x;
      const anchorY =
        uniformScale && directionY === -1 ? currentPosition.y + startHeightInPx : currentPosition.y;
      const widthLimit = directionX === -1 ? anchorX : window.innerWidth - anchorX;
      const heightLimit = directionY === -1 ? anchorY : window.innerHeight - anchorY;

      const maxScaleFromBounds = Math.min(
        widthLimit / baseWidthInPx,
        baseHeightInPx > 0 ? heightLimit / baseHeightInPx : Infinity
      );
      if (!Number.isFinite(maxScaleFromBounds) || maxScaleFromBounds <= 0) return;

      const minScale = key === "help" ? MIN_SCALE : getMinScaleForWidth(baseWidthInPx);
      const maxScale = Math.max(minScale, Math.min(MAX_SCALE, maxScaleFromBounds));

      dragStateRef.current = null;
      resizeStateRef.current = {
        key,
        directionX,
        directionY,
        anchorX,
        anchorY,
        startScale: currentScale,
        minScale,
        maxScale,
        pointerStartX: clientX,
        pointerStartY: clientY,
        baseWidthInPx,
        baseHeightInPx,
        startSnapshot: getFeatureSnapshot(key),
      };
    },
    [getFeatureSnapshot, getLayoutWidth]
  );

  const computeSnap = useCallback(
    (key: FeatureKey, x: number, y: number, width: number, height: number) => {
      const edges = getBoxEdges(x, y, width, height);
      const guides: SnapGuide[] = [];

      const others = featureKeys
        .filter((otherKey) => otherKey !== key)
        .map((otherKey) => {
          const otherPosition = positionsRef.current[otherKey];
          const otherSize = getRenderedLayoutSize(otherKey);
          return getBoxEdges(
            otherPosition.x,
            otherPosition.y,
            otherSize.widthInPx,
            otherSize.heightInPx
          );
        });

      let snappedX = x;
      let bestXDelta = STICK_THRESHOLD_PX;
      let bestXGuide: number | null = null;
      let stuckX = false;

      others.forEach((other) => {
        const overlapsVertically = edges.top < other.bottom && edges.bottom > other.top;
        if (!overlapsVertically) return;

        const rightToLeft = Math.abs(edges.right - other.left);
        if (rightToLeft < bestXDelta) {
          bestXDelta = rightToLeft;
          bestXGuide = other.left;
          snappedX = other.left - width;
          stuckX = true;
        }

        const leftToRight = Math.abs(edges.left - other.right);
        if (leftToRight < bestXDelta) {
          bestXDelta = leftToRight;
          bestXGuide = other.right;
          snappedX = other.right;
          stuckX = true;
        }
      });

      let snappedY = y;
      let bestYDelta = STICK_THRESHOLD_PX;
      let bestYGuide: number | null = null;
      let stuckY = false;

      others.forEach((other) => {
        const overlapsHorizontally = edges.left < other.right && edges.right > other.left;
        if (!overlapsHorizontally) return;

        const bottomToTop = Math.abs(edges.bottom - other.top);
        if (bottomToTop < bestYDelta) {
          bestYDelta = bottomToTop;
          bestYGuide = other.top;
          snappedY = other.top - height;
          stuckY = true;
        }

        const topToBottom = Math.abs(edges.top - other.bottom);
        if (topToBottom < bestYDelta) {
          bestYDelta = topToBottom;
          bestYGuide = other.bottom;
          snappedY = other.bottom;
          stuckY = true;
        }
      });

      if (!stuckX) {
        const xTargets: number[] = [window.innerWidth / 2];
        others.forEach((other) => xTargets.push(other.left, other.centerX, other.right));

        bestXDelta = SNAP_THRESHOLD_PX;

        (
          [
            { edge: edges.left, toX: (target: number) => target },
            { edge: edges.centerX, toX: (target: number) => target - width / 2 },
            { edge: edges.right, toX: (target: number) => target - width },
          ] as const
        ).forEach(({ edge, toX }) => {
          xTargets.forEach((target) => {
            const delta = Math.abs(edge - target);
            if (delta < bestXDelta) {
              bestXDelta = delta;
              bestXGuide = target;
              snappedX = toX(target);
            }
          });
        });
      }

      if (!stuckY) {
        const yTargets: number[] = [window.innerHeight / 2];
        others.forEach((other) => yTargets.push(other.top, other.centerY, other.bottom));

        bestYDelta = SNAP_THRESHOLD_PX;

        (
          [
            { edge: edges.top, toY: (target: number) => target },
            { edge: edges.centerY, toY: (target: number) => target - height / 2 },
            { edge: edges.bottom, toY: (target: number) => target - height },
          ] as const
        ).forEach(({ edge, toY }) => {
          yTargets.forEach((target) => {
            const delta = Math.abs(edge - target);
            if (delta < bestYDelta) {
              bestYDelta = delta;
              bestYGuide = target;
              snappedY = toY(target);
            }
          });
        });
      }

      if (bestXGuide !== null) guides.push({ type: "vertical", position: bestXGuide });
      if (bestYGuide !== null) guides.push({ type: "horizontal", position: bestYGuide });

      return { x: snappedX, y: snappedY, guides };
    },
    [getRenderedLayoutSize]
  );

  const moveDrag = useCallback(
    (clientX: number, clientY: number) => {
      const dragState = dragStateRef.current;
      if (!dragState) return;

      const rawX = clamp(dragState.startX + (clientX - dragState.pointerStartX), 0, dragState.maxX);
      const rawY = clamp(dragState.startY + (clientY - dragState.pointerStartY), 0, dragState.maxY);

      if (gridActiveRef.current) {
        const nextX = clamp(Math.round(rawX / GRID_SIZE_PX) * GRID_SIZE_PX, 0, dragState.maxX);
        const nextY = clamp(Math.round(rawY / GRID_SIZE_PX) * GRID_SIZE_PX, 0, dragState.maxY);
        setSnapGuides([]);
        setLayoutPosition(dragState.key, { x: nextX, y: nextY });
        return;
      }

      const layoutSize = getRenderedLayoutSize(dragState.key);
      const snapped = computeSnap(
        dragState.key,
        rawX,
        rawY,
        layoutSize.widthInPx,
        layoutSize.heightInPx
      );

      const nextX = clamp(snapped.x, 0, dragState.maxX);
      const nextY = clamp(snapped.y, 0, dragState.maxY);

      setSnapGuides(snapped.guides);
      setLayoutPosition(dragState.key, { x: nextX, y: nextY });
    },
    [computeSnap, getRenderedLayoutSize, setLayoutPosition]
  );

  const moveResize = useCallback(
    (clientX: number, clientY: number) => {
      const resizeState = resizeStateRef.current;
      if (!resizeState) return;

      const deltaX = clientX - resizeState.pointerStartX;
      const deltaY = clientY - resizeState.pointerStartY;
      const deltaScale =
        (resizeState.directionX * deltaX * resizeState.baseWidthInPx +
          resizeState.directionY * deltaY * resizeState.baseHeightInPx) /
        (resizeState.baseWidthInPx ** 2 + resizeState.baseHeightInPx ** 2);
      const minScale = resizeState.minScale;
      const maxScale = Math.max(resizeState.maxScale, minScale);
      const nextScale =
        Math.round(clamp(resizeState.startScale + deltaScale, minScale, maxScale) * 10000) / 10000;
      const nextWidthInPx = resizeState.baseWidthInPx * nextScale;
      const nextHeightInPx = resizeState.baseHeightInPx * nextScale;

      const nextX =
        resizeState.directionX === -1 ? resizeState.anchorX - nextWidthInPx : resizeState.anchorX;
      const maxX = Math.max(0, window.innerWidth - nextWidthInPx);
      const clampedX = clamp(nextX, 0, maxX);
      const nextY =
        resizeState.directionY === -1 ? resizeState.anchorY - nextHeightInPx : resizeState.anchorY;
      const maxY = Math.max(0, window.innerHeight - nextHeightInPx);

      setLayoutScale(resizeState.key, nextScale);
      setLayoutPosition(resizeState.key, {
        x: clampedX,
        y: resizeState.baseHeightInPx > 0 ? clamp(nextY, 0, maxY) : resizeState.anchorY,
      });
    },
    [setLayoutPosition, setLayoutScale]
  );

  const endDrag = useCallback(() => {
    const dragState = dragStateRef.current;
    if (!dragState) return;

    pushFeatureHistory(dragState.key, dragState.startSnapshot);
    persistLayoutSnapshot();
    suppressNextAppClick();
    dragStateRef.current = null;
    setSnapGuides([]);
  }, [persistLayoutSnapshot, pushFeatureHistory, suppressNextAppClick]);

  const endResize = useCallback(() => {
    const resizeState = resizeStateRef.current;
    if (!resizeState) return;

    pushFeatureHistory(resizeState.key, resizeState.startSnapshot);
    persistLayoutSnapshot();
    suppressNextAppClick();
    resizeStateRef.current = null;
  }, [persistLayoutSnapshot, pushFeatureHistory, suppressNextAppClick]);

  const endInteractions = useCallback(() => {
    endDrag();
    endResize();
  }, [endDrag, endResize]);

  useEffect(() => {
    fetchNui<ThemeProps>("zUIv3:webapp:ready", {}).then((theme: ThemeProps) => {
      setTheme(theme ?? DEFAULT_THEME);
    });
  }, []);

  useEffect(() => {
    if (!theme) return;

    const defaultSnapshot = getDefaultLayoutSnapshot();
    const nextPositions = clonePositions(positionsRef.current);
    const nextScales = { ...scalesRef.current };
    let shouldApplyDefaults = false;

    featureKeys.forEach((key) => {
      const hasStoredX = localStorage.getItem(`${STORAGE_PREFIX}${key}:x_position`) !== null;
      const hasStoredY = localStorage.getItem(`${STORAGE_PREFIX}${key}:y_position`) !== null;
      const hasStoredScale = localStorage.getItem(`${STORAGE_PREFIX}${key}:scale`) !== null;

      if (!hasStoredX || !hasStoredY || defaultLayoutsRef.current.has(key)) {
        nextPositions[key] = defaultSnapshot.positions[key];
        shouldApplyDefaults = true;
      }

      if (!hasStoredScale || defaultLayoutsRef.current.has(key)) {
        nextScales[key] = defaultSnapshot.scales[key];
        shouldApplyDefaults = true;
      }
    });

    if (shouldApplyDefaults) {
      applyLayoutSnapshot({ positions: nextPositions, scales: nextScales }, false);
    }
  }, [applyLayoutSnapshot, getDefaultLayoutSnapshot, theme]);

  useEffect(() => {
    if (!editMode) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return;

      if (e.key == "Escape") {
        endInteractions();
        setEditMode(false);
        fetchNui("zUIv3:webapp:set_focus", { state: false });
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        if (!selectedLayout) return;

        e.preventDefault();
        endInteractions();

        if (e.shiftKey) {
          redoFeature(selectedLayout);
        } else {
          undoFeature(selectedLayout);
        }
        return;
      }

      if (!editMode || !selectedLayout) return;

      const nudgePercent = e.shiftKey ? 5 : 0.25;
      const stepX = (window.innerWidth * nudgePercent) / 100;
      const stepY = (window.innerHeight * nudgePercent) / 100;
      let deltaX = 0;
      let deltaY = 0;

      switch (e.key) {
        case "ArrowLeft":
          deltaX = -stepX;
          break;
        case "ArrowRight":
          deltaX = stepX;
          break;
        case "ArrowUp":
          deltaY = -stepY;
          break;
        case "ArrowDown":
          deltaY = stepY;
          break;
        default:
          return;
      }

      e.preventDefault();

      const key = selectedLayout;
      const startSnapshot = getFeatureSnapshot(key);
      const currentPosition = positionsRef.current[key];
      const layoutSize = getRenderedLayoutSize(key);
      const maxX = Math.max(0, window.innerWidth - layoutSize.widthInPx);
      const maxY = Math.max(0, window.innerHeight - layoutSize.heightInPx);
      const nextX = clamp(currentPosition.x + deltaX, 0, maxX);
      const nextY = clamp(currentPosition.y + deltaY, 0, maxY);

      setLayoutPosition(key, { x: nextX, y: nextY });
      pushFeatureHistory(key, startSnapshot);
      persistLayoutSnapshot();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    editMode,
    endInteractions,
    getFeatureSnapshot,
    getRenderedLayoutSize,
    persistLayoutSnapshot,
    pushFeatureHistory,
    redoFeature,
    selectedLayout,
    setLayoutPosition,
    undoFeature,
  ]);

  useEffect(() => {
    if (!editMode) {
      gridActiveRef.current = false;
      setGridActive(false);
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Shift") return;
      gridActiveRef.current = true;
      setGridActive(true);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key !== "Shift") return;
      gridActiveRef.current = false;
      setGridActive(false);
    };
    const onBlur = () => {
      gridActiveRef.current = false;
      setGridActive(false);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [editMode]);

  useEffect(() => {
    positionsRef.current = positions;
  }, [positions]);

  useEffect(() => {
    scalesRef.current = scales;
  }, [scales]);

  useEffect(() => {
    if (!editMode) return;

    const onMouseMove = (event: MouseEvent) => {
      moveDrag(event.clientX, event.clientY);
      moveResize(event.clientX, event.clientY);
    };
    const onMouseUp = () => {
      endInteractions();
    };
    const onTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!touch) return;
      if (!dragStateRef.current && !resizeStateRef.current) return;

      event.preventDefault();
      moveDrag(touch.clientX, touch.clientY);
      moveResize(touch.clientX, touch.clientY);
    };
    const onTouchEnd = () => {
      endInteractions();
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd);
    window.addEventListener("touchcancel", onTouchEnd);

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [editMode, endInteractions, moveDrag, moveResize]);

  useEffect(() => {
    if (!theme) return;
    const updateDefaults = () => {
      const defaults = getDefaultLayoutSnapshot();
      const snapshot = getLayoutSnapshot();
      let changed = false;
      featureKeys.forEach((key) => {
        if (!defaultLayoutsRef.current.has(key)) return;
        const next = defaults.positions[key];
        if (Math.abs(next.x - snapshot.positions[key].x) > 0.5 ||
          Math.abs(next.y - snapshot.positions[key].y) > 0.5 ||
          snapshot.scales[key] !== defaults.scales[key]) {
          snapshot.positions[key] = next;
          snapshot.scales[key] = defaults.scales[key];
          changed = true;
        }
      });
      if (changed) applyLayoutSnapshot(snapshot, false);
    };
    const observer = new ResizeObserver(updateDefaults);
    featureKeys.forEach((key) => {
      const element = layoutRefs.current[key];
      if (element) observer.observe(element);
    });
    window.addEventListener("resize", updateDefaults);
    updateDefaults();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateDefaults);
    };
  }, [theme, editMode, getDefaultLayoutSnapshot, getLayoutSnapshot, applyLayoutSnapshot]);

  useNuiEvent("zUIv3:webapp:show_edit_mode", () => {
    setEditMode(true);
  });

  useNuiEvent("zUIv3:webapp:clear_local_storage", () => {
    dragStateRef.current = null;
    resizeStateRef.current = null;
    ignoreNextAppClickRef.current = false;
    gridActiveRef.current = false;
    defaultLayoutsRef.current = new Set(featureKeys);
    featureKeys.forEach((key) => {
      featureHistoryRef.current[key] = { past: [], future: [] };
    });
    setEditMode(false);
    setSelectedLayout("");
    setSnapGuides([]);
    setGridActive(false);

    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith(STORAGE_PREFIX)) {
        localStorage.removeItem(key);
      }
    });

    applyLayoutSnapshot(getDefaultLayoutSnapshot(), false);
  });

  return (
    <div
      id="app"
      className={app_mode == "dev" ? "dev" : "prod"}
      onClick={() => {
        if (ignoreNextAppClickRef.current) {
          ignoreNextAppClickRef.current = false;
          return;
        }

        setSelectedLayout("");
      }}
    >
      <ErrorBoundary name="interaction">
        <Interaction app_theme={(theme ?? DEFAULT_THEME).interaction} />
      </ErrorBoundary>
      <ErrorBoundary name="skillcheck">
        <SkillCheck app_theme={(theme ?? DEFAULT_THEME).skillcheck} />
      </ErrorBoundary>
      <ErrorBoundary name="radial">
        <Radial app_theme={(theme ?? DEFAULT_THEME).radial ?? {}} />
      </ErrorBoundary>
      <ErrorBoundary name="debug">
        <Debug />
      </ErrorBoundary>
      <ErrorBoundary name="context">
        <ContextMenu app_theme={(theme ?? DEFAULT_THEME).context} />
      </ErrorBoundary>
      <ErrorBoundary name="modal">
        <Modal app_theme={(theme ?? DEFAULT_THEME).modal} />
      </ErrorBoundary>
      {editMode && (
        <aside className="edit_controls" aria-label={t("edit.controls")}>
          <ul>
            <li>
              <kbd>{t("edit.drag")}</kbd>
              <span>{t("edit.move")}</span>
            </li>
            <li>
              <kbd>{t("edit.double_click")}</kbd>
              <span>{t("edit.reset")}</span>
            </li>
            <li>
              <kbd>{t("edit.corners")}</kbd>
              <span>{t("edit.resize")}</span>
            </li>
            <li className={gridActive ? "is_active" : undefined}>
              <kbd>Shift</kbd>
              <span>{t("edit.grid")}</span>
            </li>
            <li title={t("edit.on_selected")}>
              <kbd>↑ ↓ ← →</kbd>
              <span>{t("edit.adjust")}</span>
            </li>
            <li title={t("edit.on_selected")}>
              <kbd>{t("edit.shift_arrows")}</kbd>
              <span>{t("edit.fast_step")}</span>
            </li>
            <li title={t("edit.on_selected")}>
              <kbd>Ctrl + Z</kbd>
              <span>{t("edit.undo")}</span>
            </li>
            <li title={t("edit.on_selected")}>
              <kbd>Ctrl + Shift + Z</kbd>
              <span>{t("edit.redo")}</span>
            </li>
            <li>
              <kbd>{t("edit.escape")}</kbd>
              <span>{t("edit.quit")}</span>
            </li>
          </ul>
        </aside>
      )}
      {editMode && gridActive && <div className="edit_grid" />}
      {editMode &&
        snapGuides.map((guide, index) => (
          <div
            key={index}
            className={`snap_guide snap_guide--${guide.type}`}
            style={guide.type === "vertical" ? { left: guide.position } : { top: guide.position }}
          />
        ))}
      {featureEntries.map(([key, element]) => {
        const layoutSize = getLayoutSize(key, scales[key]);
        const uniformScale = true;
        const canDrag = editMode;
        const canResize = editMode;

        return (
          <div
            ref={(element) => {
              layoutRefs.current[key] = element;
            }}
            className={`layout layout--${key}${editMode ? " editmode" : ""}`}
            style={{
              left: `${positions[key].x}px`,
              top: `${positions[key].y}px`,
              width:
                key === "help"
                  ? "max-content"
                  : `${uniformScale ? layoutSize.baseWidthInVw : layoutSize.widthInVw}vw`,
              maxWidth:
                key === "help"
                  ? `min(32rem, ${layoutSize.baseWidthInVw}vw, calc(100vw - 32px))`
                  : undefined,
              transform: uniformScale ? `scale(${layoutSize.visualScale})` : undefined,
              transformOrigin: "top left",
              cursor: canDrag ? "grab" : "default",
              touchAction: "none",
            }}
            onMouseDown={(event) => {
              event.stopPropagation();
              if (!canDrag || event.button !== 0) return;

              event.preventDefault();
              startDrag(key, event.clientX, event.clientY);
            }}
            onDoubleClick={(event) => {
              if (!editMode || (event.target as HTMLElement).closest(".layout_actions, .handle")) return;
              event.stopPropagation();
              endInteractions();
              resetFeature(key);
              setSelectedLayout(key);
            }}
            onTouchStart={(event) => {
              event.stopPropagation();
              if (!canDrag) return;

              const touch = event.touches[0];
              if (!touch) return;

              event.preventDefault();
              startDrag(key, touch.clientX, touch.clientY);
            }}
            onClick={(event) => {
              event.stopPropagation();
              setSelectedLayout(key);
            }}
            key={key}
          >
            {editMode && (
              <span className={`layout_label layout_label--${key}`}>{getFeatureLabel(key)}</span>
            )}
            {editMode && (
              <div
                className="layout_actions"
                onMouseDown={(event) => event.stopPropagation()}
                onClick={(event) => event.stopPropagation()}
              >
                <button type="button" title={t("edit.undo")} onClick={() => undoFeature(key)}>
                  <UndoIcon />
                </button>
                <button type="button" title={t("edit.redo")} onClick={() => redoFeature(key)}>
                  <RedoIcon />
                </button>
                <button type="button" title={t("edit.reset")} onClick={() => resetFeature(key)}>
                  <ResetIcon />
                </button>
              </div>
            )}
            {editMode &&
              ResizeHandles.map((handle) => (
                <div
                  className="handle"
                  key={handle.id}
                  style={{
                    cursor: handle.cursor,
                    ...handle.position,
                  }}
                  onMouseDown={(event) => {
                    event.stopPropagation();
                    if (!canResize || event.button !== 0) return;

                    event.preventDefault();
                    startResize(
                      key,
                      handle.directionX,
                      handle.directionY,
                      event.clientX,
                      event.clientY
                    );
                  }}
                  onTouchStart={(event) => {
                    event.stopPropagation();
                    if (!canResize) return;

                    const touch = event.touches[0];
                    if (!touch) return;

                    event.preventDefault();
                    startResize(
                      key,
                      handle.directionX,
                      handle.directionY,
                      touch.clientX,
                      touch.clientY
                    );
                  }}
                ></div>
              ))}
            <div className="layout_content">
              <ErrorBoundary name={key}>{element(theme ?? DEFAULT_THEME, editMode)}</ErrorBoundary>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default App;
