
"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

interface KeyboardProps {
  enableSound?: boolean;
  className?: string;
}

const SOUND: Record<string, number> = {
  Escape: 2894,
  F1: 3610, F2: 4210, F3: 4758, F4: 5250,
  F5: 5831, F6: 6396, F7: 6900, F8: 7443,
  F9: 7955, F10: 8504, F11: 9046, F12: 9582,
  Backquote: 12476,
  Digit1: 12946, Digit2: 13470, Digit3: 13963,
  Digit4: 14481, Digit5: 14994, Digit6: 15505,
  Digit7: 15990, Digit8: 16529, Digit9: 17012,
  Digit0: 17550, Minus: 18052, Equal: 18553,
  Backspace: 19065, Tab: 21734,
  KeyQ: 22245, KeyW: 22790, KeyE: 23317,
  KeyR: 23817, KeyT: 24297, KeyY: 24811,
  KeyU: 25313, KeyI: 25795, KeyO: 26309,
  KeyP: 26804, BracketLeft: 27330,
  BracketRight: 27883, Backslash: 28393,
  CapsLock: 31011, KeyA: 31542, KeyS: 32031,
  KeyD: 32492, KeyF: 32973, KeyG: 33453,
  KeyH: 33986, KeyJ: 34425, KeyK: 34932,
  KeyL: 35410, Semicolon: 35914, Quote: 36428,
  Enter: 36902, ShiftLeft: 38136,
  KeyZ: 38694, KeyX: 39148, KeyC: 39632,
  KeyV: 40136, KeyB: 40621, KeyN: 41103,
  KeyM: 41610, Comma: 42110, Period: 42594,
  Slash: 43105, ShiftRight: 43565,
  ControlLeft: 45327, AltLeft: 45750,
  MetaLeft: 46199, Space: 51541,
  MetaRight: 47929, AltRight: 49329,
  ArrowLeft: 49837, ArrowDown: 50333,
  ArrowRight: 50783, ArrowUp: 44251,
};

const LABELS: Record<string, string> = {
  Escape: "esc",
  Backspace: "delete",
  Tab: "tab",
  CapsLock: "caps lock",
  Enter: "return",
  ShiftLeft: "shift",
  ShiftRight: "shift",
  ControlLeft: "control",
  AltLeft: "option",
  MetaLeft: "⌘",
  MetaRight: "⌘",
  AltRight: "option",
  Space: "",
  ArrowLeft: "←",
  ArrowRight: "→",
  ArrowUp: "↑",
  ArrowDown: "↓",
  Backquote: "`",
  BracketLeft: "[",
  BracketRight: "]",
  Backslash: "\\",
  Semicolon: ";",
  Quote: "'",
  Comma: ",",
  Period: ".",
  Slash: "/",
  Minus: "-",
  Equal: "=",
};

function label(code: string) {
  if (LABELS[code] !== undefined) return LABELS[code];
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  return code;
}

interface KeyData {
  code?: string;
  label: React.ReactNode;
  sub?: string;
  width?: number;
  special?: boolean;
}

const Key = ({
  data,
  pressed,
}: {
  data: KeyData;
  pressed: boolean;
}) => {
  return (
    <motion.div
      animate={{
        y: pressed ? 2 : 0,
        scale: pressed ? 0.975 : 1,
      }}
      transition={{
        type: "spring",
        stiffness: 550,
        damping: 28,
      }}
      style={{ flex: data.width || 1 }}
      className="relative min-w-0"
    >
      <div
        className={`relative flex h-[34px] sm:h-[39px] items-center justify-center rounded-[5px] border border-white/80 ${
          pressed
            ? "bg-[#c8c8c8] shadow-[0_1px_1px_rgba(0,0,0,.2)]"
            : "bg-gradient-to-b from-[#fafafa] to-[#e7e7e7] shadow-[0_2px_0_#b9b9b9,0_3px_5px_rgba(0,0,0,.13)]"
        }`}
      >
        <div className="flex h-full w-full flex-col items-center justify-center overflow-hidden text-[9px] sm:text-[10px] font-medium text-[#383838]">
          {data.sub && (
            <span className="text-[7px] text-[#777] leading-none">
              {data.sub}
            </span>
          )}
          <span className={data.special ? "text-[8px]" : ""}>
            {data.label}
          </span>
        </div>
      </div>
    </motion.div>
  );
};

const makeRow = (
  codes: string[],
  widths: number[] = [],
): KeyData[] =>
  codes.map((code, index) => ({
    code,
    label: label(code),
    width: widths[index] || 1,
  }));

const ROWS: KeyData[][] = [
  [
    { code: "Escape", label: "esc", width: 1.3 },
    ...makeRow(
      ["F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12"],
    ),
    { label: "●", width: 1.3 },
  ],
  [
    { code: "Backquote", label: "`", sub: "~" },
    ...makeRow([
      "Digit1", "Digit2", "Digit3", "Digit4", "Digit5",
      "Digit6", "Digit7", "Digit8", "Digit9", "Digit0",
      "Minus", "Equal",
    ]),
    { code: "Backspace", label: "delete", width: 1.7, special: true },
  ],
  [
    { code: "Tab", label: "tab", width: 1.5, special: true },
    ...makeRow([
      "KeyQ", "KeyW", "KeyE", "KeyR", "KeyT",
      "KeyY", "KeyU", "KeyI", "KeyO", "KeyP",
      "BracketLeft", "BracketRight",
    ]),
    { code: "Backslash", label: "\\", width: 1.5 },
  ],
  [
    { code: "CapsLock", label: "caps lock", width: 1.8, special: true },
    ...makeRow([
      "KeyA", "KeyS", "KeyD", "KeyF", "KeyG",
      "KeyH", "KeyJ", "KeyK", "KeyL",
      "Semicolon", "Quote",
    ]),
    { code: "Enter", label: "return", width: 2, special: true },
  ],
  [
    { code: "ShiftLeft", label: "shift", width: 2.2, special: true },
    ...makeRow([
      "KeyZ", "KeyX", "KeyC", "KeyV", "KeyB",
      "KeyN", "KeyM", "Comma", "Period", "Slash",
    ]),
    { code: "ShiftRight", label: "shift", width: 2.2, special: true },
  ],
  [
    { label: "fn", width: 1.1 },
    { code: "ControlLeft", label: "control", width: 1.3, special: true },
    { code: "AltLeft", label: "option", width: 1.3, special: true },
    { code: "MetaLeft", label: "⌘", width: 1.2 },
    { code: "Space", label: "", width: 5.5 },
    { code: "MetaRight", label: "⌘", width: 1.2 },
    { code: "AltRight", label: "option", width: 1.3, special: true },
    { code: "ArrowLeft", label: "←" },
    { code: "ArrowDown", label: "↓" },
    { code: "ArrowUp", label: "↑" },
    { code: "ArrowRight", label: "→" },
  ],
];

export function Keyboard({
  enableSound = true,
  className = "",
}: KeyboardProps) {
  const [pressedKeys, setPressedKeys] = useState<Set<string>>(new Set());
  const [soundReady, setSoundReady] = useState(false);

  const audioContext = useRef<AudioContext | null>(null);
  const audioBuffer = useRef<AudioBuffer | null>(null);
  const loading = useRef(false);

  const initializeSound = useCallback(async () => {
    if (!enableSound || loading.current || audioBuffer.current) return;

    loading.current = true;

    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as typeof window & {
          webkitAudioContext?: typeof AudioContext;
        }).webkitAudioContext;

      if (!AudioContextClass) return;

      const context = new AudioContextClass();
      audioContext.current = context;

      await context.resume();

      const response = await fetch("/sounds/sound.ogg");
      if (!response.ok) throw new Error("Sound file not found");

      const buffer = await response.arrayBuffer();
      audioBuffer.current = await context.decodeAudioData(buffer);

      setSoundReady(true);
    } catch (error) {
      console.error("Keyboard audio initialization failed:", error);
    } finally {
      loading.current = false;
    }
  }, [enableSound]);

  const playSound = useCallback(
    (code: string) => {
      if (!enableSound || !audioContext.current || !audioBuffer.current) return;

      const start = SOUND[code];
      if (start === undefined) return;

      const context = audioContext.current;

      if (context.state === "suspended") {
        void context.resume();
      }

      const source = context.createBufferSource();
      source.buffer = audioBuffer.current;
      source.connect(context.destination);
      source.start(0, start / 1000, 0.12);
    },
    [enableSound],
  );

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.repeat) return;

      setPressedKeys((previous) => {
        const next = new Set(previous);
        next.add(event.code);
        return next;
      });

      playSound(event.code);
    };

    const up = (event: KeyboardEvent) => {
      setPressedKeys((previous) => {
        const next = new Set(previous);
        next.delete(event.code);
        return next;
      });
    };

    const clear = () => setPressedKeys(new Set());

    document.addEventListener("keydown", down);
    document.addEventListener("keyup", up);
    window.addEventListener("blur", clear);

    return () => {
      document.removeEventListener("keydown", down);
      document.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, [playSound]);

  useEffect(() => {
    return () => {
      if (audioContext.current) {
        void audioContext.current.close();
      }
    };
  }, []);

  return (
    <div
      onPointerDown={() => {
        if (enableSound) void initializeSound();
      }}
      className={`w-full max-w-[780px] select-none ${className}`}
    >
      <div className="rounded-[12px] border border-[#d2d2d2] bg-gradient-to-b from-[#dedede] to-[#c9c9c9] p-[5px] sm:p-[8px] shadow-[0_15px_35px_rgba(0,0,0,.13),0_3px_8px_rgba(0,0,0,.08)]">
        <div className="flex flex-col gap-[5px] sm:gap-[7px]">
          {ROWS.map((row, rowIndex) => (
            <div key={rowIndex} className="flex gap-[3px] sm:gap-[5px]">
              {row.map((key, index) => (
                <Key
                  key={`${rowIndex}-${index}`}
                  data={key}
                  pressed={key.code ? pressedKeys.has(key.code) : false}
                />
              ))}
            </div>
          ))}
        </div>

        <div className="mt-2 flex items-center justify-between px-1 text-[8px] tracking-[0.18em] text-[#777]">
          <span></span>
          <span>MAC KEYBOARD</span>
          <span>{enableSound && soundReady ? "SOUND READY" : " "}</span>
        </div>
      </div>
    </div>
  );
}

export default Keyboard;
