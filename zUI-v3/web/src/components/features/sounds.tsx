import { FC, useEffect } from "react";

import switchSound from "../../assets/switch.mp3";
import enterSound from "../../assets/enter.mp3";
import backspaceSound from "../../assets/backspace.mp3";

const SOUNDS: Record<string, string> = {
  switch: switchSound,
  enter: enterSound,
  backspace: backspaceSound,
};

const VOLUME = 0.25;

const playSound = (type: string) => {
  const src = SOUNDS[type];
  if (!src) return;
  const audio = new Audio(src);
  audio.volume = VOLUME;
  void audio.play().catch(() => undefined);
};

const Sounds: FC = () => {
  useEffect(() => {
    const handleMessage = (event: MessageEvent<{ type?: string; data?: { sound?: string } }>) => {
      if (event.data?.type === "sounds:play" && event.data.data?.sound) {
        playSound(event.data.data.sound);
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  return null;
};

export default Sounds;
