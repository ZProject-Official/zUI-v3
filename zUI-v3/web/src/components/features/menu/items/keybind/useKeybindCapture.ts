import { useCallback, useEffect, useRef, useState } from "react";

import type { ItemProps } from "@src/types/menu/Item";
import { fetchNui } from "@src/utils/fetchNui";
import { keyboardEventToKey } from "@src/utils/keyboard";
import { useNuiEvent } from "@src/utils/useNuiEvent";

interface NuiResult {
  ok?: boolean;
}

export const useKeybindCapture = (
  items: ItemProps[],
  menuUid: string | undefined,
  currentTab: number | undefined,
  enabled: boolean,
  onValueChange: (uid: string, value: string) => void
) => {
  const active = useRef(false);
  const capturingUidRef = useRef<string | undefined>(undefined);
  const contextRef = useRef<{ menuUid?: string; currentTab?: number }>({});
  const [capturingUid, setCapturingUid] = useState<string | undefined>(undefined);

  const clearCapture = useCallback(() => {
    active.current = false;
    capturingUidRef.current = undefined;
    contextRef.current = {};
    setCapturingUid(undefined);
  }, []);

  const cancel = useCallback(async () => {
    const uid = capturingUidRef.current;
    if (!uid) {
      clearCapture();
      return;
    }

    clearCapture();
    await fetchNui("zUIv3:webapp:menu:keybind_cancel", { uid });
  }, [clearCapture]);

  const start = useCallback(
    async (uid: string) => {
      if (!enabled || active.current) return false;

      const item = items.find((candidate) => candidate.uid === uid);
      if (
        !item ||
        item.type !== "keybind" ||
        item.properties?.IsDisabled ||
        item.properties?.Loading
      ) {
        return false;
      }

      const response = await fetchNui<NuiResult>("zUIv3:webapp:menu:keybind_start", { uid });
      if (!response?.ok) return false;

      active.current = true;
      capturingUidRef.current = uid;
      contextRef.current = { menuUid, currentTab };
      setCapturingUid(uid);
      return true;
    },
    [currentTab, enabled, items, menuUid]
  );

  useNuiEvent<{ uid?: string }>("zUIv3:webapp:menu:keybind_cancel", ({ uid } = {}) => {
    if (!active.current) return;
    if (uid && uid !== capturingUidRef.current) return;
    clearCapture();
  });

  useEffect(() => {
    if (!active.current) return;

    const uid = capturingUidRef.current;
    const item = items.find((candidate) => candidate.uid === uid);
    const contextChanged =
      contextRef.current.menuUid !== menuUid ||
      contextRef.current.currentTab !== currentTab;

    if (
      !enabled ||
      contextChanged ||
      !item ||
      item.type !== "keybind" ||
      item.properties?.IsDisabled ||
      item.properties?.Loading
    ) {
      void cancel();
    }
  }, [cancel, currentTab, enabled, items, menuUid]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!active.current || event.repeat) return;

      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      const value = keyboardEventToKey(event);
      if (!value) return;

      if (value === "BACK" || value === "ESCAPE") {
        void cancel();
        return;
      }

      const uid = capturingUidRef.current;
      if (!uid) {
        clearCapture();
        return;
      }

      void (async () => {
        const response = await fetchNui<NuiResult>("zUIv3:webapp:menu:keybind_submit", {
          uid,
          value,
        });

        if (!response?.ok) return;
        onValueChange(uid, value);
        clearCapture();
      })();
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [cancel, clearCapture, onValueChange]);

  useEffect(
    () => () => {
      if (active.current) {
        const uid = capturingUidRef.current;
        clearCapture();
        if (uid) {
          void fetchNui("zUIv3:webapp:menu:keybind_cancel", { uid });
        }
      }
    },
    [clearCapture]
  );

  return {
    active,
    capturingUid,
    start,
    cancel,
  };
};
