import { useMemo } from "react";
import type { IconType } from "react-icons";
import {
  GiBearHead,
  GiButterfly,
  GiFilmProjector,
  GiFilmStrip,
  GiFlowerEmblem,
  GiGamepad,
  GiGamepadCross,
  GiHeartWings,
  GiHearts,
  GiMoon,
  GiSparkles,
  GiStarSwirl,
  GiStarsStack,
} from "react-icons/gi";

export const LETTER_THEMES = [
  {
    id: "hearts",
    label: "Sweet Hearts",
    Icon: GiHeartWings,
    accents: [GiHearts, GiHeartWings],
  },
  {
    id: "teddy",
    label: "Teddy Love",
    Icon: GiBearHead,
    accents: [GiBearHead, GiHearts],
  },
  {
    id: "movie",
    label: "Movie Night",
    Icon: GiFilmProjector,
    accents: [GiFilmStrip, GiFilmProjector],
  },
  {
    id: "gaming",
    label: "Gaming",
    Icon: GiGamepad,
    accents: [GiGamepadCross, GiGamepad],
  },
  {
    id: "cute",
    label: "Cute Stars",
    Icon: GiSparkles,
    accents: [GiStarsStack, GiSparkles],
  },
  {
    id: "floral",
    label: "Flower Garden",
    Icon: GiFlowerEmblem,
    accents: [GiButterfly, GiFlowerEmblem],
  },
  {
    id: "moonlight",
    label: "Moonlight",
    Icon: GiMoon,
    accents: [GiStarSwirl, GiMoon],
  },
] as const satisfies readonly {
  id: string;
  label: string;
  Icon: IconType;
  accents: readonly IconType[];
}[];

export type LetterThemeId = (typeof LETTER_THEMES)[number]["id"];

export function createLetterThemeSeed() {
  return Math.floor(Math.random() * 0x100000000);
}

type LetterThemeDecorationProps = {
  theme?: string;
  seed?: number;
  color: string;
  className?: string;
};

export function LetterThemeDecoration({
  theme,
  seed,
  color,
  className = "",
}: LetterThemeDecorationProps) {
  const selectedTheme = LETTER_THEMES.find((option) => option.id === theme);

  const decorations = useMemo(() => {
    if (!selectedTheme) return [];

    let value = (seed ?? selectedTheme.id.length) >>> 0;
    const random = () => {
      value += 0x6d2b79f5;
      let next = value;
      next = Math.imul(next ^ (next >>> 15), next | 1);
      next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
      return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
    };

    const columns = 4;
    const rows = 4;
    const cells = Array.from({ length: columns * rows }, (_, index) => index);

    for (let index = cells.length - 1; index > 0; index--) {
      const swapIndex = Math.floor(random() * (index + 1));
      [cells[index], cells[swapIndex]] = [cells[swapIndex], cells[index]];
    }

    return cells.slice(0, 12).map((cell, index) => {
      const column = cell % columns;
      const row = Math.floor(cell / columns);
      const Icon =
        selectedTheme.accents[
          Math.floor(random() * selectedTheme.accents.length)
        ];

      return {
        Icon,
        key: `${selectedTheme.id}-${index}`,
        left: column * (100 / columns) + 5 + random() * 12,
        top: row * (100 / rows) + 5 + random() * 12,
        size: 28 + random() * 34,
        rotation: Math.round(random() * 70 - 35),
        opacity: 0.11 + random() * 0.11,
      };
    });
  }, [selectedTheme, seed]);

  if (!selectedTheme) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      {decorations.map(({ Icon, key, left, top, size, rotation, opacity }) => {
        return (
          <Icon
            key={key}
            className="absolute"
            size={size}
            style={{
              left: `${left}%`,
              top: `${top}%`,
              transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
              color,
              opacity,
            }}
          />
        );
      })}
    </div>
  );
}
