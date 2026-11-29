import { memo, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FC } from "react";
import {
  mergeInteractionTheme,
  type InteractionDefinition,
  type InteractionFrameItem,
  type InteractionThemeProps,
} from "@src/types/interaction";
import applyFont from "@src/utils/applyFont";
import { fetchNui } from "@src/utils/fetchNui";
import formatString from "@src/utils/formatString";
import { isEnvBrowser } from "@src/utils/misc";
import { useNuiEvent } from "@src/utils/useNuiEvent";
import { resolveKey } from "@src/utils/keyboard";
import "./interaction.scss";

interface InteractionProps {
  app_theme?: Partial<InteractionThemeProps>;
}

const fontVariables = new Map<string, string>();

const useFontVariable = (font: string, appFont: string | undefined) => {
  return useMemo(() => {
    if (!font || font === appFont) return "var(--custom-interaction-font, sans-serif)";
    let name = fontVariables.get(font);
    if (!name) {
      name = `interaction-${fontVariables.size + 1}`;
      fontVariables.set(font, name);
      applyFont({ font }, name);
    }
    return `var(--custom-${name}-font, sans-serif)`;
  }, [font, appFont]);
};

const Prompt: FC<{
  definition: InteractionDefinition;
  appTheme?: Partial<InteractionThemeProps>;
  gamepad: boolean;
  register: (id: number, element: HTMLDivElement | null) => void;
}> = memo(({ definition, appTheme, gamepad, register }) => {
  const theme = useMemo(() => mergeInteractionTheme(appTheme, definition.theme), [appTheme, definition.theme]);
  const fontFamily = useFontVariable(theme.font, appTheme?.font);
  const ref = useCallback((element: HTMLDivElement | null) => register(definition.id, element), [definition.id, register]);
  const key = gamepad && definition.pad ? definition.pad : definition.key;

  return (
    <div
      ref={ref}
      className={`zui_interaction zui_interaction--appear-${theme.animations.appear}${theme.show_label_when_inactive ? " zui_interaction--label-always" : ""}`}
      data-visible="false"
      data-active="false"
      style={
        {
          "--zui-ia-scale": theme.scale,
          "--zui-ia-inactive-scale": theme.inactive_scale,
          "--zui-ia-min-opacity": theme.min_opacity,
          "--zui-ia-duration": `${theme.animations.duration}s`,
          "--zui-ia-radius": `${theme.corner_radius}em`,
          "--zui-ia-background": theme.colors.background,
          "--zui-ia-text": theme.colors.text,
          "--zui-ia-muted": theme.colors.muted,
          "--zui-ia-primary": theme.colors.primary,
          "--zui-ia-key-background": theme.colors.key_background,
          "--zui-ia-key-text": theme.colors.key_text,
          "--zui-ia-shadow": theme.shadow ? "0 0.6em 1.6em rgba(0, 0, 0, 0.38)" : "none",
          fontFamily,
        } as CSSProperties
      }
    >
      <span className="zui_interaction_dot" />
      <div className="zui_interaction_card">
        <span className="zui_interaction_key">{resolveKey(key).text}</span>
        <span className="zui_interaction_label">{formatString(definition.label)}</span>
      </div>
    </div>
  );
});

const PREVIEW_DEFINITIONS: InteractionDefinition[] = [
  { id: 1, label: "Ouvrir le ~r~coffre", key: "E" },
  { id: 2, label: "Fouiller", key: "G" },
];
const PREVIEW_FRAME: InteractionFrameItem[] = [
  { id: 1, x: 0.45, y: 0.5, p: 1, a: true },
  { id: 2, x: 0.6, y: 0.42, p: 0.3, a: false },
];

const Interaction: FC<InteractionProps> = ({ app_theme }) => {
  const [definitions, setDefinitions] = useState<Map<number, InteractionDefinition>>(() => new Map());
  const [gamepad, setGamepad] = useState(false);
  const elements = useRef(new Map<number, HTMLDivElement>());
  const lastFrame = useRef(new Map<number, InteractionFrameItem>());

  useEffect(() => {
    if (app_theme?.font) applyFont({ font: app_theme.font }, "interaction");
  }, [app_theme?.font]);

  const applyItem = (element: HTMLDivElement, item: InteractionFrameItem | undefined) => {
    if (!item) {
      if (element.dataset.visible !== "false") element.dataset.visible = "false";
      if (element.dataset.active !== "false") element.dataset.active = "false";
      return;
    }
    element.style.transform = `translate3d(${(item.x * window.innerWidth).toFixed(1)}px, ${(item.y * window.innerHeight).toFixed(1)}px, 0)`;
    element.style.setProperty("--zui-ia-p", item.p.toFixed(3));
    const active = item.a ? "true" : "false";
    if (element.dataset.active !== active) element.dataset.active = active;
    if (element.dataset.visible !== "true") element.dataset.visible = "true";
  };

  const register = useCallback((id: number, element: HTMLDivElement | null) => {
    if (!element) {
      elements.current.delete(id);
      return;
    }
    elements.current.set(id, element);
    applyItem(element, lastFrame.current.get(id));
  }, []);

  const applyFrame = useCallback((items: InteractionFrameItem[]) => {
    const next = new Map<number, InteractionFrameItem>();
    for (const item of items) next.set(item.id, item);
    for (const [id, element] of elements.current) {
      if (next.has(id) || lastFrame.current.has(id)) applyItem(element, next.get(id));
    }
    lastFrame.current = next;
  }, []);

  useNuiEvent<InteractionDefinition>("zUIv3:webapp:interaction:set", (definition) => {
    setDefinitions((previous) => new Map(previous).set(definition.id, definition));
  });

  useNuiEvent<{ id: number }>("zUIv3:webapp:interaction:remove", ({ id }) => {
    lastFrame.current.delete(id);
    setDefinitions((previous) => {
      if (!previous.has(id)) return previous;
      const next = new Map(previous);
      next.delete(id);
      return next;
    });
  });

  useNuiEvent<{ items: InteractionFrameItem[] | Record<string, never> }>("zUIv3:webapp:interaction:frame", (data) => {
    applyFrame(Array.isArray(data?.items) ? data.items : []);
  });

  useNuiEvent<{ gamepad: boolean }>("zUIv3:webapp:interaction:device", (data) => setGamepad(data?.gamepad === true));

  useEffect(() => {
    if (isEnvBrowser()) {
      setDefinitions(new Map(PREVIEW_DEFINITIONS.map((definition) => [definition.id, definition])));
      const timer = window.setTimeout(() => applyFrame(PREVIEW_FRAME), 50);
      return () => window.clearTimeout(timer);
    }
    fetchNui("zUIv3:webapp:interaction:sync", {}).catch(() => undefined);
  }, [applyFrame]);

  return (
    <div className="zui_interactions" aria-hidden="true">
      {Array.from(definitions.values(), (definition) => (
        <Prompt key={definition.id} definition={definition} appTheme={app_theme} gamepad={gamepad} register={register} />
      ))}
    </div>
  );
};

export default Interaction;
