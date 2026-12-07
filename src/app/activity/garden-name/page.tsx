"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

const CANVAS_WIDTH = 1200;
const CANVAS_HEIGHT = 675;
const MAX_NAME_LENGTH = 32;

const fonts = [
  { name: "Playfair", family: '"Playfair Display", serif' },
  { name: "Cormorant", family: '"Cormorant Garamond", serif' },
  { name: "Bodoni", family: '"Bodoni Moda", serif' },
  { name: "DM Serif", family: '"DM Serif Display", serif' },
  { name: "Italiana", family: '"Italiana", serif' },
  { name: "Dancing", family: '"Dancing Script", cursive' },
  { name: "Libre", family: '"Libre Baskerville", serif' },
];

const backgrounds = [
  { name: "Charcoal", color: "#141414", ink: "#f8f5ec" },
  { name: "Parchment", color: "#f2eadc", ink: "#241b20" },
  { name: "Lilac", color: "#7453b8", ink: "#fff8ff" },
  { name: "Evergreen", color: "#246b4d", ink: "#f7f4e8" },
  { name: "Cobalt", color: "#286b9b", ink: "#ffffff" },
  { name: "Marigold", color: "#e5b91e", ink: "#20170d" },
  { name: "Blush", color: "#d66d7b", ink: "#fff6f1" },
];

const flowerPalettes: Record<string, { petals: string[]; center: string; detail: string; leaf: string }> = {
  "#141414": { petals: ["#e60019", "#ff001f", "#b80012"], center: "#ffd84a", detail: "#ffe5d4", leaf: "#526dff" },
  "#f2eadc": { petals: ["#7136a0", "#8c4ac0", "#4c2375"], center: "#f5bd27", detail: "#eddbf8", leaf: "#286447" },
  "#7453b8": { petals: ["#ffe36e", "#fff3b0", "#f5bd27"], center: "#a82740", detail: "#fff6d8", leaf: "#62d1a2" },
  "#246b4d": { petals: ["#ff5265", "#ff8790", "#e82f52"], center: "#ffd84a", detail: "#ffe3d4", leaf: "#b8e86b" },
  "#286b9b": { petals: ["#ffb13b", "#ffd166", "#f27b35"], center: "#fff0a8", detail: "#fff0d4", leaf: "#78d8b0" },
  "#e5b91e": { petals: ["#8f174c", "#bd255e", "#67143a"], center: "#fff1ad", detail: "#f8d7e3", leaf: "#285c37" },
  "#d66d7b": { petals: ["#6c318e", "#8f48ad", "#51216e"], center: "#ffd15a", detail: "#f3d9f7", leaf: "#276044" },
};

type SceneOptions = {
  text: string;
  font: string;
  background: string;
  ink: string;
  enteredAt: number[];
  now: number;
  showCursor?: boolean;
  withering?: WitheringGlyph[];
};

type GardenPalette = { petals: string[]; center: string; detail: string; leaf: string };
type GlyphPosition = {
  char: string;
  index: number;
  wordStart: boolean;
  x: number;
  width: number;
  ascent: number;
  descent: number;
};
type WitheringGlyph = { text: string; enteredAt: number[]; index: number; removedAt: number };

function exportBaseName(text: string) {
  const name = text
    .trim()
    .replace(/[<>:"|?*\u0000-\u001f]/g, "")
    .replace(/[\\/]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return name ? `garden-name-${name}` : "garden-name";
}

function easeOut(value: number) {
  const progress = Math.max(0, Math.min(1, value));
  return 1 - Math.pow(1 - progress, 3);
}

function drawStem(
  ctx: CanvasRenderingContext2D,
  start: [number, number],
  control1: [number, number],
  control2: [number, number],
  end: [number, number],
  progress: number,
  color: string,
  width: number,
) {
  if (progress <= 0) return;
  const steps = Math.max(2, Math.ceil(progress * 22));
  ctx.beginPath();
  for (let step = 0; step <= steps; step += 1) {
    const t = (step / steps) * progress;
    const inverse = 1 - t;
    const x = inverse ** 3 * start[0]
      + 3 * inverse ** 2 * t * control1[0]
      + 3 * inverse * t ** 2 * control2[0]
      + t ** 3 * end[0];
    const y = inverse ** 3 * start[1]
      + 3 * inverse ** 2 * t * control1[1]
      + 3 * inverse * t ** 2 * control2[1]
      + t ** 3 * end[1];
    if (step === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
}

function drawLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  size: number,
  color: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(size * 0.5, -size * 0.72, size, 0);
  ctx.quadraticCurveTo(size * 0.48, size * 0.48, 0, 0);
  ctx.fill();
  ctx.strokeStyle = "rgba(12,18,28,0.56)";
  ctx.lineWidth = Math.max(0.8, size * 0.055);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(size * 0.45, -size * 0.06, size * 0.9, 0);
  ctx.stroke();
  ctx.restore();
}

function seededValue(seed: number, offset: number) {
  const value = Math.sin(seed * 127.1 + offset * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function makeVinePoints(
  start: [number, number],
  direction: number,
  length: number,
  seed: number,
  phase: number,
  fontSize: number,
) {
  const points: [number, number][] = [start];
  const count = 32;
  let x = start[0];
  let y = start[1];
  const bend = (seededValue(seed, 1) - 0.5) * 1.35;
  const waveCount = 1.1 + seededValue(seed, 2) * 1.5;
  const curve = 0.25 + seededValue(seed, 3) * 0.45;

  for (let index = 1; index <= count; index += 1) {
    const progress = index / count;
    const angle = direction
      + bend * progress
      + Math.sin(progress * Math.PI * waveCount + seed) * curve * Math.min(1, progress * 3);
    x += Math.cos(angle) * (length / count);
    y += Math.sin(angle) * (length / count);
    const wind = phase + seed + progress * 4;
    points.push([
      x + Math.sin(wind) * fontSize * 0.055 * progress,
      y + Math.sin(wind + 1.2) * fontSize * 0.025 * progress,
    ]);
  }
  return points;
}

function drawVine(
  ctx: CanvasRenderingContext2D,
  points: [number, number][],
  progress: number,
  color: string,
  width: number,
) {
  if (progress <= 0 || points.length < 2) return;
  const end = Math.min(1, progress) * (points.length - 1);
  const lastFullPoint = Math.floor(end);
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let index = 1; index <= lastFullPoint; index += 1) {
    ctx.lineTo(points[index][0], points[index][1]);
  }
  if (lastFullPoint < points.length - 1) {
    const fraction = end - lastFullPoint;
    const current = points[lastFullPoint];
    const next = points[lastFullPoint + 1];
    ctx.lineTo(
      current[0] + (next[0] - current[0]) * fraction,
      current[1] + (next[1] - current[1]) * fraction,
    );
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
}

function pointOnVine(points: [number, number][], progress: number) {
  const position = Math.max(0, Math.min(1, progress)) * (points.length - 1);
  const index = Math.min(points.length - 2, Math.floor(position));
  const fraction = position - index;
  const current = points[index];
  const next = points[index + 1];
  return {
    x: current[0] + (next[0] - current[0]) * fraction,
    y: current[1] + (next[1] - current[1]) * fraction,
    angle: Math.atan2(next[1] - current[1], next[0] - current[0]),
  };
}

function addVineCurl(points: [number, number][], radius: number, direction: number, side: number) {
  const tip = points[points.length - 1];
  const centerX = tip[0] - Math.cos(direction) * radius;
  const centerY = tip[1] - Math.sin(direction) * radius;
  for (let index = 1; index <= 18; index += 1) {
    const progress = index / 18;
    const angle = direction + side * progress * Math.PI * 1.65;
    const reach = radius * (1 - progress * 0.48);
    points.push([
      centerX + Math.cos(angle) * reach,
      centerY + Math.sin(angle) * reach,
    ]);
  }
}

function drawRose(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation: number,
  palette: GardenPalette,
  variant: number,
  bloomAge: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);

  for (let layer = 0; layer < 2; layer += 1) {
    const petalCount = layer === 0 ? 5 : 4;
    for (let index = 0; index < petalCount; index += 1) {
      const delay = (layer * 5 + index) * 62;
      const opening = easeOut((bloomAge - delay) / 330);
      if (opening <= 0) continue;

      const angle = (index / petalCount) * Math.PI * 2
        + variant * 0.41
        + layer * 0.34;
      const ring = layer === 0 ? 0.16 : 0.1;
      const petalLength = radius * (layer === 0 ? 0.76 : 0.54);
      const petalWidth = radius * (layer === 0 ? 0.39 : 0.32);
      ctx.save();
      ctx.translate(Math.cos(angle) * radius * ring, Math.sin(angle) * radius * ring * 0.78);
      ctx.rotate(angle + Math.PI / 2);
      ctx.scale(0.12 + opening * 0.88, 0.12 + opening * 0.88);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(
        petalWidth * 0.94,
        -petalLength * 0.2,
        petalWidth * 1.02,
        -petalLength * 0.77,
        0,
        -petalLength,
      );
      ctx.bezierCurveTo(
        -petalWidth * 1.02,
        -petalLength * 0.77,
        -petalWidth * 0.94,
        -petalLength * 0.2,
        0,
        0,
      );
      ctx.closePath();
      ctx.fillStyle = palette.petals[(variant + index + layer) % palette.petals.length];
      ctx.fill();
      ctx.strokeStyle = palette.detail;
      ctx.globalAlpha *= layer === 0 ? 0.46 : 0.26;
      ctx.lineWidth = Math.max(0.8, radius * 0.022);
      ctx.stroke();
      ctx.restore();
    }
  }

  const spiralGrowth = easeOut((bloomAge - 350) / 430);
  if (spiralGrowth > 0) {
    const spiralSteps = Math.max(2, Math.ceil(spiralGrowth * 44));
    ctx.beginPath();
    for (let index = 0; index <= spiralSteps; index += 1) {
      const progress = (index / spiralSteps) * spiralGrowth;
      const angle = variant * 0.4 + progress * Math.PI * 4.2;
      const reach = radius * (0.46 - progress * 0.34);
      const pointX = Math.cos(angle) * reach;
      const pointY = Math.sin(angle) * reach * 0.76 - radius * 0.08;
      if (index === 0) ctx.moveTo(pointX, pointY);
      else ctx.lineTo(pointX, pointY);
    }
    ctx.strokeStyle = palette.detail;
    ctx.lineWidth = Math.max(1, radius * 0.045);
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.fillStyle = palette.center;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.105 * spiralGrowth, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlant(
  ctx: CanvasRenderingContext2D,
  glyph: GlyphPosition,
  palette: GardenPalette,
  fontSize: number,
  baseline: number,
  now: number,
  enteredAt: number[],
  layer: number,
) {
  if (glyph.char === " ") return;
  const age = Math.max(0, now - (enteredAt[glyph.index] ?? now));
  const phase = ((now % 2400) / 2400) * Math.PI * 2;
  const seed = glyph.char.charCodeAt(0) * 0.37 + glyph.index * 2.13;
  const branchCount = 1 + Number(seededValue(seed, 0) > 0.68)
    + Number(seededValue(seed, 5) > 0.84);

  for (let branchIndex = 0; branchIndex < branchCount; branchIndex += 1) {
    const branchSeed = seed + branchIndex * 13.7;
    const branchLayer = seededValue(branchSeed, 6) > 0.5 ? 1 : 0;
    if (branchLayer !== layer) continue;

    const side = seededValue(branchSeed, 7) > 0.5 ? 1 : -1;
    const orientation = seededValue(branchSeed, 10);
    const rootX = glyph.x + glyph.width * (
      orientation < 0.48
        ? 0.18 + seededValue(branchSeed, 8) * 0.64
        : side > 0
          ? 0.66 + seededValue(branchSeed, 8) * 0.2
          : 0.14 + seededValue(branchSeed, 8) * 0.2
    );
    const rootY = baseline - glyph.ascent * (
      orientation < 0.48
        ? 0.06 + seededValue(branchSeed, 9) * 0.24
        : orientation < 0.79
          ? 0.2 + seededValue(branchSeed, 9) * 0.24
          : 0.04 + seededValue(branchSeed, 9) * 0.12
    );
    const direction = orientation < 0.48
      ? -Math.PI / 2 + (seededValue(branchSeed, 11) - 0.5) * 1.25
      : orientation < 0.79
        ? (side > 0 ? 0 : Math.PI) + (seededValue(branchSeed, 11) - 0.5) * 0.65
        : Math.PI / 2 + (seededValue(branchSeed, 11) - 0.5) * 0.9 + side * 0.1;
    const length = fontSize * (orientation < 0.48
      ? 0.48 + seededValue(branchSeed, 12) * 0.38
      : orientation < 0.79
        ? 0.3 + seededValue(branchSeed, 12) * 0.34
        : 0.26 + seededValue(branchSeed, 12) * 0.28);
    const delay = 45 + branchIndex * 105;
    const duration = 500 + seededValue(branchSeed, 13) * 230;
    const branchAge = age - delay;
    const growth = easeOut(branchAge / duration);
    if (growth <= 0) continue;

    const points = makeVinePoints(
      [rootX, rootY],
      direction,
      length,
      branchSeed,
      phase,
      fontSize,
    );
    const tipRoll = seededValue(branchSeed, 14);
    const tip = branchIndex === 0
      ? glyph.wordStart || tipRoll < 0.7
        ? "rose"
        : tipRoll < 0.86
          ? "curl"
          : "fan"
      : tipRoll < 0.36
        ? "rose"
        : tipRoll < 0.72
          ? "curl"
          : "fan";
    if (tip === "curl") {
      addVineCurl(points, fontSize * 0.1, direction, side);
    }

    drawVine(
      ctx,
      points,
      growth,
      palette.leaf,
      Math.max(2, fontSize * (orientation < 0.48 ? 0.026 : 0.021)),
    );

    for (let leafIndex = 0; leafIndex < 2; leafIndex += 1) {
      const position = 0.28 + leafIndex * 0.29 + seededValue(branchSeed, 14 + leafIndex) * 0.08;
      const leafAge = branchAge - duration * position - 55;
      const leafGrowth = easeOut(leafAge / 240);
      if (leafGrowth <= 0) continue;
      const leafPoint = pointOnVine(points, position);
      const leafSize = fontSize * (0.12 + seededValue(branchSeed, 16 + leafIndex) * 0.09);
      const leafSide = leafIndex % 2 === 0 ? side : -side;
      drawLeaf(
        ctx,
        leafPoint.x,
        leafPoint.y,
        leafPoint.angle + leafSide * (0.72 + Math.sin(phase + branchSeed) * 0.14),
        leafSize * leafGrowth,
        palette.leaf,
      );
    }

    const tipPoint = pointOnVine(points, 1);
    if (tip === "fan") {
      const fanGrowth = easeOut((branchAge - duration * 0.72 - 40) / 250);
      if (fanGrowth > 0) {
        const fanSize = fontSize * 0.15 * fanGrowth;
        drawLeaf(ctx, tipPoint.x, tipPoint.y, tipPoint.angle - 0.6, fanSize, palette.leaf);
        drawLeaf(ctx, tipPoint.x, tipPoint.y, tipPoint.angle + 0.6, fanSize, palette.leaf);
      }
    } else if (tip === "rose") {
      const bloomAge = branchAge - duration * 0.62;
      if (bloomAge > 0) {
        const radius = Math.max(14, Math.min(50, fontSize * (0.24 + tipRoll * 0.1)));
        const sway = Math.sin(phase + branchSeed) * 0.13;
        drawRose(
          ctx,
          tipPoint.x,
          tipPoint.y,
          radius,
          sway + direction * 0.08,
          palette,
          glyph.index + branchIndex,
          bloomAge,
        );
      }
    }
  }
}

function drawWordBridges(
  ctx: CanvasRenderingContext2D,
  glyphs: GlyphPosition[],
  palette: GardenPalette,
  fontSize: number,
  baseline: number,
  now: number,
  enteredAt: number[],
  layer: number,
) {
  for (let index = 0; index < glyphs.length - 1; index += 1) {
    const current = glyphs[index];
    const next = glyphs[index + 1];
    if (current.char === " " || next.char === " " || index % 2 !== layer) continue;
    const bridgeSeed = current.char.charCodeAt(0) * 0.43
      + next.char.charCodeAt(0) * 0.71
      + index * 2.9;
    if (seededValue(bridgeSeed, 4) > 0.46) continue;

    const age = Math.max(0, now - Math.max(enteredAt[index] ?? now, enteredAt[index + 1] ?? now));
    const growth = easeOut(age / 600);
    if (growth <= 0) continue;
    const startX = current.x + current.width * 0.6;
    const endX = next.x + next.width * 0.4;
    const phase = ((now % 2400) / 2400) * Math.PI * 2;
    const startY = baseline - current.ascent * 0.18
      + Math.sin(phase + index * 0.9) * fontSize * 0.035;
    const endY = baseline - next.ascent * 0.18
      + Math.sin(phase + (index + 1) * 0.9) * fontSize * 0.035;
    const bendSide = seededValue(bridgeSeed, 5) > 0.5 ? -1 : 1;
    const bend = bendSide * fontSize * (0.12 + seededValue(bridgeSeed, 6) * 0.22);
    const wind = Math.sin(phase + bridgeSeed) * fontSize * 0.055;
    ctx.save();
    ctx.globalAlpha = growth * 0.78;
    drawStem(
      ctx,
      [startX, startY],
      [startX + (endX - startX) * 0.32, startY + bend + wind],
      [startX + (endX - startX) * 0.68, endY + bend + wind],
      [endX, endY],
      growth,
      palette.leaf,
      Math.max(1.5, fontSize * 0.018),
    );
    ctx.restore();
  }
}

function drawGardenLayer(
  ctx: CanvasRenderingContext2D,
  glyphs: GlyphPosition[],
  palette: GardenPalette,
  fontSize: number,
  baseline: number,
  now: number,
  enteredAt: number[],
  layer: number,
) {
  drawWordBridges(ctx, glyphs, palette, fontSize, baseline, now, enteredAt, layer);
  for (const glyph of glyphs) {
    drawPlant(ctx, glyph, palette, fontSize, baseline, now, enteredAt, layer);
  }
}

function drawWitheringGlyphs(
  ctx: CanvasRenderingContext2D,
  ghosts: WitheringGlyph[],
  font: string,
  ink: string,
  palette: GardenPalette,
  now: number,
) {
  for (const ghost of ghosts) {
    const opacity = 1 - easeOut((now - ghost.removedAt) / 560);
    if (opacity <= 0) continue;

    const characters = ghost.text.split("");
    let fontSize = Math.min(120, Math.max(56, 1320 / Math.max(1, characters.length)));
    ctx.font = `700 ${fontSize}px ${font}`;
    if (ctx.measureText(ghost.text).width > CANVAS_WIDTH * 0.82) {
      fontSize *= (CANVAS_WIDTH * 0.82) / ctx.measureText(ghost.text).width;
      ctx.font = `700 ${fontSize}px ${font}`;
    }

    const widths = characters.map((char) => ctx.measureText(char).width);
    const textWidth = widths.reduce((total, width) => total + width, 0);
    const metrics = ctx.measureText(ghost.text || "Ag");
    const ascent = metrics.actualBoundingBoxAscent || fontSize * 0.74;
    const descent = metrics.actualBoundingBoxDescent || fontSize * 0.18;
    const baseline = (CANVAS_HEIGHT + ascent - descent) / 2;
    const x = (CANVAS_WIDTH - textWidth) / 2
      + widths.slice(0, ghost.index).reduce((total, width) => total + width, 0);
    const char = characters[ghost.index];
    if (!char) continue;
    const glyphMetrics = ctx.measureText(char);
    const glyph: GlyphPosition = {
      char,
      index: ghost.index,
      wordStart: ghost.index === 0 || characters[ghost.index - 1] === " ",
      x,
      width: widths[ghost.index],
      ascent: glyphMetrics.actualBoundingBoxAscent || fontSize * 0.68,
      descent: glyphMetrics.actualBoundingBoxDescent || fontSize * 0.12,
    };

    ctx.save();
    ctx.globalAlpha = opacity;
    drawPlant(ctx, glyph, palette, fontSize, baseline, now, ghost.enteredAt, 0);
    drawPlant(ctx, glyph, palette, fontSize, baseline, now, ghost.enteredAt, 1);
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = ink;
    ctx.fillText(char, x + glyph.width / 2, baseline);
    ctx.restore();
  }
}

function drawScene(ctx: CanvasRenderingContext2D, options: SceneOptions) {
  const { text, font, background, ink, enteredAt, now, showCursor = true, withering = [] } = options;
  const width = CANVAS_WIDTH;
  const height = CANVAS_HEIGHT;
  const palette = flowerPalettes[background] ?? flowerPalettes["#141414"];

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);

  let fontSize = Math.min(120, Math.max(56, 1320 / Math.max(1, text.length)));
  ctx.font = `700 ${fontSize}px ${font}`;
  if (text && ctx.measureText(text).width > width * 0.82) {
    fontSize *= (width * 0.82) / ctx.measureText(text).width;
    ctx.font = `700 ${fontSize}px ${font}`;
  }

  const characters = text.split("");
  const characterWidths = characters.map((char) => ctx.measureText(char).width);
  const textWidth = characterWidths.reduce((total, charWidth) => total + charWidth, 0);
  const textStart = (width - textWidth) / 2;
  const fullMetrics = ctx.measureText(text || "Ag");
  const ascent = fullMetrics.actualBoundingBoxAscent || fontSize * 0.74;
  const descent = fullMetrics.actualBoundingBoxDescent || fontSize * 0.18;
  const baseline = text ? (height + ascent - descent) / 2 : height / 2;
  const glyphs: GlyphPosition[] = [];
  let cursorX = textStart;

  characters.forEach((char, index) => {
    const metrics = ctx.measureText(char);
    const charWidth = characterWidths[index];
    glyphs.push({
      char,
      index,
      wordStart: index === 0 || characters[index - 1] === " ",
      x: cursorX,
      width: charWidth,
      ascent: metrics.actualBoundingBoxAscent || fontSize * 0.68,
      descent: metrics.actualBoundingBoxDescent || fontSize * 0.12,
    });
    cursorX += charWidth;
  });

  drawGardenLayer(ctx, glyphs, palette, fontSize, baseline, now, enteredAt, 0);

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = ink;
  characters.forEach((char, index) => {
    const charWidth = characterWidths[index];
    const age = Math.max(0, now - (enteredAt[index] ?? now));
    const progress = easeOut(age / 360);
    const timeSlice = Math.floor(now / 120);
    const settle = Math.exp(-age / 240);
    const bounce = Math.sin(age / 52 + index * 0.8) * settle * fontSize * 0.035;
    const tremble = Math.sin(timeSlice * 0.72 + index * 2.4) * fontSize * 0.007;
    ctx.save();
    ctx.globalAlpha = progress;
    ctx.translate(glyphs[index].x + charWidth / 2 + tremble, baseline + bounce);
    ctx.rotate(Math.sin(age / 64 + index) * settle * 0.018);
    const scale = 0.75 + progress * 0.25
      + Math.sin(age / 70 + index * 0.4) * settle * 0.028;
    ctx.scale(scale, scale);
    ctx.fillText(char, 0, 0);
    ctx.restore();
  });

  drawGardenLayer(ctx, glyphs, palette, fontSize, baseline, now, enteredAt, 1);
  drawWitheringGlyphs(ctx, withering, font, ink, palette, now);

  const cursorXPosition = text ? textStart + textWidth + 5 : width / 2;
  if (showCursor && Math.floor(now / 520) % 2 === 0) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.86;
    ctx.beginPath();
    ctx.moveTo(cursorXPosition, baseline - fontSize * 0.48);
    ctx.lineTo(cursorXPosition, baseline + fontSize * 0.46);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function makeGif(frames: ImageData[], width: number, height: number, background: string) {
  const parts: BlobPart[] = [];
  const append = (values: number[]) => parts.push(new Uint8Array(values));
  const appendWord = (value: number) => append([value & 255, (value >> 8) & 255]);
  const appendString = (value: string) => append(Array.from(value, (character) => character.charCodeAt(0)));
  const quantize = (red: number, green: number, blue: number) => {
    const r = Math.round((red / 255) * 5);
    const g = Math.round((green / 255) * 6);
    const b = Math.round((blue / 255) * 5);
    return r * 42 + g * 6 + b;
  };

  appendString("GIF89a");
  appendWord(width);
  appendWord(height);
  const backgroundRed = Number.parseInt(background.slice(1, 3), 16);
  const backgroundGreen = Number.parseInt(background.slice(3, 5), 16);
  const backgroundBlue = Number.parseInt(background.slice(5, 7), 16);
  const backgroundIndex = quantize(backgroundRed, backgroundGreen, backgroundBlue);
  append([0xf7, backgroundIndex, 0]);

  const palette = new Uint8Array(256 * 3);
  for (let red = 0; red < 6; red += 1) {
    for (let green = 0; green < 7; green += 1) {
      for (let blue = 0; blue < 6; blue += 1) {
        const index = red * 42 + green * 6 + blue;
        const offset = index * 3;
        palette[offset] = Math.round((red / 5) * 255);
        palette[offset + 1] = Math.round((green / 6) * 255);
        palette[offset + 2] = Math.round((blue / 5) * 255);
      }
    }
  }
  const backgroundOffset = backgroundIndex * 3;
  palette[backgroundOffset] = backgroundRed;
  palette[backgroundOffset + 1] = backgroundGreen;
  palette[backgroundOffset + 2] = backgroundBlue;
  for (let index = 252; index < 256; index += 1) {
    palette.set(palette.subarray(251 * 3, 252 * 3), index * 3);
  }
  parts.push(palette);

  append([0x21, 0xff, 0x0b]);
  appendString("NETSCAPE2.0");
  append([3, 1, 0, 0, 0]);

  for (const frame of frames) {
    append([0x21, 0xf9, 4, 0x04]);
    appendWord(10);
    append([0, 0, 0x2c]);
    appendWord(0);
    appendWord(0);
    appendWord(width);
    appendWord(height);
    append([0, 8]);

    const indices = new Uint8Array(width * height);
    for (let pixel = 0; pixel < indices.length; pixel += 1) {
      const source = pixel * 4;
      indices[pixel] = quantize(frame.data[source], frame.data[source + 1], frame.data[source + 2]);
    }

    const maxCodes = indices.length + Math.ceil(indices.length / 100) + 1;
    const compressed = new Uint8Array(Math.ceil((maxCodes * 9) / 8) + 2);
    let bitBuffer = 0;
    let bitCount = 0;
    let byteCount = 0;
    const writeCode = (code: number) => {
      bitBuffer |= code << bitCount;
      bitCount += 9;
      while (bitCount >= 8) {
        compressed[byteCount] = bitBuffer & 255;
        byteCount += 1;
        bitBuffer >>= 8;
        bitCount -= 8;
      }
    };

    for (let offset = 0; offset < indices.length; offset += 100) {
      writeCode(256);
      const end = Math.min(indices.length, offset + 100);
      for (let index = offset; index < end; index += 1) writeCode(indices[index]);
    }
    writeCode(257);
    if (bitCount > 0) {
      compressed[byteCount] = bitBuffer & 255;
      byteCount += 1;
    }
    const blockCount = Math.ceil(byteCount / 255);
    const imageData = new Uint8Array(byteCount + blockCount + 1);
    let sourceOffset = 0;
    let targetOffset = 0;
    while (sourceOffset < byteCount) {
      const length = Math.min(255, byteCount - sourceOffset);
      imageData[targetOffset] = length;
      imageData.set(compressed.subarray(sourceOffset, sourceOffset + length), targetOffset + 1);
      sourceOffset += length;
      targetOffset += length + 1;
    }
    imageData[targetOffset] = 0;
    parts.push(imageData);
  }

  append([0x3b]);
  return new Blob(parts, { type: "image/gif" });
}

export default function GardenNamePage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const textRef = useRef("");
  const enteredAtRef = useRef<number[]>([]);
  const witheringRef = useRef<WitheringGlyph[]>([]);
  const [text, setText] = useState("");
  const [font, setFont] = useState(fonts[0]);
  const [background, setBackground] = useState(backgrounds[0]);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  useEffect(() => {
    const googleFonts = document.createElement("link");
    googleFonts.rel = "stylesheet";
    googleFonts.href =
      "https://fonts.googleapis.com/css2?family=Bodoni+Moda:wght@400;500;700&family=Cormorant+Garamond:wght@400;500;600;700&family=Dancing+Script:wght@400;500;600;700&family=DM+Serif+Display&family=Italiana&family=Libre+Baskerville:wght@400;700&family=Playfair+Display:wght@400;500;600;700&display=swap";
    document.head.appendChild(googleFonts);
    return () => googleFonts.remove();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 3);
      const pixelWidth = Math.round(bounds.width * ratio);
      const pixelHeight = Math.round(bounds.height * ratio);
      if (canvas.width === pixelWidth && canvas.height === pixelHeight) return;
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
      ctx.setTransform(pixelWidth / CANVAS_WIDTH, 0, 0, pixelHeight / CANVAS_HEIGHT, 0, 0);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    window.addEventListener("resize", resize);
    resize();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let frameId = 0;
    const render = () => {
      drawScene(ctx, {
        text,
        font: font.family,
        background: background.color,
        ink: background.ink,
        enteredAt: enteredAtRef.current,
        now: Date.now(),
        showCursor: true,
        withering: witheringRef.current,
      });
      frameId = window.requestAnimationFrame(render);
    };
    render();
    return () => window.cancelAnimationFrame(frameId);
  }, [text, font, background]);

  const updateText = useCallback((value: string) => {
    const next = value.slice(0, MAX_NAME_LENGTH);
    const previous = textRef.current;
    const now = Date.now();
    witheringRef.current = witheringRef.current.filter((ghost) => now - ghost.removedAt < 560);
    if (next.length < previous.length && previous.startsWith(next)) {
      const previousTimes = enteredAtRef.current.slice();
      for (let index = previous.length - 1; index >= next.length; index -= 1) {
        if (previous[index] !== " ") {
          witheringRef.current.push({ text: previous, enteredAt: previousTimes, index, removedAt: now });
        }
      }
    }
    const nextTimes = enteredAtRef.current.slice(0, next.length);
    for (let index = 0; index < next.length; index += 1) {
      if (next[index] !== previous[index]) nextTimes[index] = now;
    }
    enteredAtRef.current = nextTimes;
    textRef.current = next;
    setText(next);
  }, []);

  const downloadPng = () => {
    const canvas = document.createElement("canvas");
    canvas.width = CANVAS_WIDTH * 2;
    canvas.height = CANVAS_HEIGHT * 2;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(2, 2);
    drawScene(ctx, {
      text,
      font: font.family,
      background: background.color,
      ink: background.ink,
      enteredAt: enteredAtRef.current,
      now: Date.now(),
      showCursor: false,
    });
    const link = document.createElement("a");
    link.download = `${exportBaseName(text)}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const downloadGif = async () => {
    if (isExporting) return;
    setIsExporting(true);
    setExportError("");
    try {
      await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
      const width = 960;
      const height = 540;
      const exportCanvas = document.createElement("canvas");
      exportCanvas.width = width;
      exportCanvas.height = height;
      const ctx = exportCanvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) throw new Error("GIF export canvas is not available.");

      const frames: ImageData[] = [];
      const now = Date.now();
      for (let index = 0; index < 24; index += 1) {
        ctx.save();
        ctx.scale(width / CANVAS_WIDTH, height / CANVAS_HEIGHT);
        drawScene(ctx, {
          text,
          font: font.family,
          background: background.color,
          ink: background.ink,
          enteredAt: enteredAtRef.current,
          now: now + index * 100,
          showCursor: false,
        });
        ctx.restore();
        frames.push(ctx.getImageData(0, 0, width, height));
      }

      const gif = makeGif(frames, width, height, background.color);
      const url = URL.createObjectURL(gif);
      const link = document.createElement("a");
      link.download = `${exportBaseName(text)}.gif`;
      link.href = url;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      console.error("Could not export the garden as a GIF.", error);
      setExportError("The GIF could not be created. Please try downloading a PNG instead.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#080808] px-4 py-6 text-[#f5f1e8] sm:px-8 sm:py-10">
      <div className="mx-auto flex max-w-6xl flex-col">
        <div className="mb-8 flex items-center justify-between">
          <Link
            href="/activity"
            className="font-Red-Hat-Display text-xs tracking-[0.18em] text-white/55 transition hover:text-white"
          >
            ← ALL ACTIVITIES
          </Link>
        </div>

        <header className="mb-7 text-center sm:mb-9">
          <h1 className="font-Hatton-Medium text-5xl leading-tight text-[#f5f1e8] sm:text-7xl">
            Garden name
          </h1>
        </header>

        <section
          aria-label="Garden name canvas"
          className="relative w-full overflow-hidden rounded-[1.35rem] border border-white/10 shadow-[0_24px_100px_rgba(0,0,0,0.28)]"
          style={{ aspectRatio: "16 / 9" }}
          onClick={() => inputRef.current?.focus()}
        >
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            aria-hidden="true"
            className="absolute inset-0 h-full w-full"
          />
          <input
            ref={inputRef}
            value={text}
            onChange={(event) => updateText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") inputRef.current?.blur();
              if (event.key === "Enter") {
                event.preventDefault();
                textRef.current = "";
                enteredAtRef.current = [];
                witheringRef.current = [];
                setText("");
              }
            }}
            maxLength={MAX_NAME_LENGTH}
            aria-label="Type your name to grow a garden"
            autoComplete="off"
            autoCapitalize="words"
            spellCheck={false}
            className="absolute inset-0 h-full w-full cursor-text opacity-0"
          />
        </section>

        <div className="mt-7 grid grid-cols-1 gap-5 rounded-2xl border border-white/10 bg-white/[0.035] p-4 sm:p-6">
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <p className="mb-3 font-Red-Hat-Display text-[10px] uppercase tracking-[0.2em] text-white/45">
                01 / Letter style
              </p>
              <div className="flex flex-wrap gap-2">
                {fonts.map((option) => (
                  <button
                    key={option.name}
                    type="button"
                    onClick={() => setFont(option)}
                    aria-pressed={font.name === option.name}
                    className={`rounded-full border px-3 py-2 font-Red-Hat-Display text-xs transition ${
                      font.name === option.name
                        ? "border-[#b9c9a7] bg-[#b9c9a7] text-[#1d241a]"
                        : "border-white/10 text-white/65 hover:border-white/35 hover:text-white"
                    }`}
                    style={{ fontFamily: option.family }}
                  >
                    {option.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-3 font-Red-Hat-Display text-[10px] uppercase tracking-[0.2em] text-white/45">
                02 / Background color
              </p>
              <div className="flex flex-wrap gap-2">
                {backgrounds.map((option) => (
                  <button
                    key={option.name}
                    type="button"
                    onClick={() => setBackground(option)}
                    aria-label={`${option.name} background`}
                    aria-pressed={background.name === option.name}
                    title={option.name}
                    className={`grid h-8 w-8 place-items-center rounded-full border transition ${
                      background.name === option.name
                        ? "border-[#b9c9a7] ring-2 ring-[#b9c9a7]/30"
                        : "border-white/20 hover:scale-110"
                    }`}
                    style={{ backgroundColor: option.color }}
                  >
                    {background.name === option.name && (
                      <span className="h-2 w-2 rounded-full bg-black/50" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={downloadPng}
                className="flex-1 rounded-full border border-white/20 px-5 py-3 font-Red-Hat-Display text-xs transition hover:border-white/50 hover:bg-white/5 sm:flex-none"
              >
                Download PNG
              </button>
              <button
                type="button"
                onClick={downloadGif}
                disabled={isExporting}
                className="flex-1 rounded-full bg-[#b9c9a7] px-5 py-3 font-Red-Hat-Display text-xs font-semibold text-[#1d241a] transition hover:bg-[#c9d8b8] disabled:cursor-wait disabled:opacity-60 sm:flex-none"
              >
                {isExporting ? "Growing GIF…" : "Download GIF"}
              </button>
            </div>
          </div>
          {exportError && (
            <p role="status" className="font-Red-Hat-Display text-xs text-[#e7a4a4]">
              {exportError}
            </p>
          )}
        </div>

      </div>
    </main>
  );
}
