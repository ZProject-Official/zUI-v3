import { useEffect, useRef } from "react";
import { noop } from "./misc";

interface NuiMessageData<T = unknown> {
  action: string;
  data: T;
}

type NuiHandlerSignature<T> = (data: T) => void;

type NuiEventHandler = (data: unknown) => void;

const nuiEventHandlers = new Map<string, Set<NuiEventHandler>>();
let isNuiMessageListenerActive = false;

const handleNuiMessage = (event: MessageEvent<NuiMessageData>) => {
  const { action, data } = event.data ?? {};
  if (!action) return;

  const handlers = nuiEventHandlers.get(action);
  if (!handlers) return;

  handlers.forEach((eventHandler) => {
    eventHandler(data);
  });
};

const subscribeNuiEvent = (action: string, handler: NuiEventHandler) => {
  let handlers = nuiEventHandlers.get(action);
  if (!handlers) {
    handlers = new Set();
    nuiEventHandlers.set(action, handlers);
  }

  handlers.add(handler);

  if (!isNuiMessageListenerActive) {
    window.addEventListener("message", handleNuiMessage);
    isNuiMessageListenerActive = true;
  }

  return () => {
    handlers.delete(handler);

    if (handlers.size === 0) {
      nuiEventHandlers.delete(action);
    }

    if (nuiEventHandlers.size === 0 && isNuiMessageListenerActive) {
      window.removeEventListener("message", handleNuiMessage);
      isNuiMessageListenerActive = false;
    }
  };
};

export const useNuiEvent = <T = unknown>(action: string, handler: (data: T) => void) => {
  const savedHandler = useRef<NuiHandlerSignature<T>>(noop);

  useEffect(() => {
    savedHandler.current = handler;
  }, [handler]);

  useEffect(() => {
    const eventHandler = (data: unknown) => {
      savedHandler.current(data as T);
    };

    return subscribeNuiEvent(action, eventHandler);
  }, [action]);
};
