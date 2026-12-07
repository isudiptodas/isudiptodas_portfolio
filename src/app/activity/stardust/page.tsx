
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";

type Phase = "intro" | "loading" | "generated";

type Particle = {
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
};

export default function StardustPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particleCanvasRef = useRef<HTMLCanvasElement>(null);
  const particleContainerRef = useRef<HTMLDivElement>(null);
  const transitionStart = useRef(0);

  const mouseRef = useRef({
    x: -1000,
    y: -1000,
    active: false,
  });

  const [name, setName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [phase, setPhase] = useState<Phase>("intro");
  const [error, setError] = useState("");

  const generate = useCallback(() => {
    if (!name.trim()) {
      setError("Give the stars a name to remember.");
      return;
    }

    setError("");
    setDisplayName(name.trim());
    transitionStart.current = performance.now();
    setPhase("loading");
  }, [name]);

  // Download standalone Stardust HTML

  const downloadStardust = useCallback(() => {
    if (!displayName) return;

    const safeName = JSON.stringify(displayName).replace(/</g, "\\u003c");

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${displayName.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")} - Stardust</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:100%;height:100%;overflow:hidden;background:#000}
body{position:relative}
canvas{position:fixed;inset:0;width:100%;height:100%;display:block}
#background{z-index:0;pointer-events:none}
#vignette{position:fixed;inset:0;z-index:1;pointer-events:none;background:radial-gradient(ellipse at center,transparent 10%,rgba(0,0,0,.42) 100%)}
#nameCanvas{z-index:2;touch-action:none;cursor:crosshair}
</style>
</head>
<body>
<canvas id="background"></canvas>
<div id="vignette"></div>
<canvas id="nameCanvas"></canvas>

<script>
const NAME = ${safeName};

const background = document.getElementById("background");
const bg = background.getContext("2d");
const nameCanvas = document.getElementById("nameCanvas");
const ctx = nameCanvas.getContext("2d");

let width = 0;
let height = 0;
let dpr = 1;
let particles = [];
let lastTime = 0;
let startTime = performance.now();

const mouse = { x: -1000, y: -1000, active: false };

const random = (seed) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

const stars = Array.from({ length: 1100 }, (_, i) => ({
  x: random(i + 1),
  y: random(i + 800),
  radius: 0.3 + random(i + 1600) * 1.1,
  brightness: 0.12 + random(i + 2500) * 0.85,
  speed: 0.3 + random(i + 3200) * 1.4,
  phase: random(i + 4000) * Math.PI * 2,
  glow: random(i + 4500) > 0.87
}));

const galaxyParticles = Array.from({ length: 5500 }, (_, i) => {
  const armCount = 4;
  const arm = i % armCount;
  const distance = Math.pow(random(i + 5100), 0.72);

  const angle =
    (arm / armCount) * Math.PI * 2 +
    distance * 8.5 +
    (random(i + 6200) - 0.5) * 0.85;

  const spread = (random(i + 7300) - 0.5) * 0.22;
  const radius = distance * 0.46;

  return {
    x: Math.cos(angle + spread) * radius,
    y: Math.sin(angle + spread) * radius * 0.53,
    size: 0.25 + random(i + 8400) * 1.2,
    alpha: 0.12 + random(i + 9500) * 0.7,
    brightness: random(i + 10600)
  };
});

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;

  [background, nameCanvas].forEach((canvas) => {
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
  });

  bg.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  createParticles();
}

function createParticles() {
  const offscreen = document.createElement("canvas");
  offscreen.width = Math.floor(width);
  offscreen.height = Math.floor(height);

  const offCtx = offscreen.getContext("2d");
  if (!offCtx) return;

  let fontSize = Math.min(height * 0.48, 500);

  offCtx.textAlign = "center";
  offCtx.textBaseline = "middle";

  const maxTextWidth = width * 0.90;

  offCtx.font = "700 " + fontSize + "px Georgia, serif";

  while (
    offCtx.measureText(NAME).width > maxTextWidth &&
    fontSize > 18
  ) {
    fontSize -= 2;
    offCtx.font = "700 " + fontSize + "px Georgia, serif";
  }

  offCtx.fillStyle = "#ffffff";
  offCtx.fillText(NAME, width / 2, height / 2);

  const imageData = offCtx.getImageData(0, 0, width, height);
  const data = imageData.data;

  particles = [];

  const step = 3;

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const index = (y * width + x) * 4;
      const alpha = data[index + 3] / 255;

      if (alpha > 0.3) {
        particles.push({
          x,
          y,
          homeX: x,
          homeY: y,
          vx: 0,
          vy: 0,
          size: 0.7 + Math.random() * 0.55,
          alpha
        });
      }
    }
  }
}

function drawBackgroundStars(time) {
  bg.save();
  bg.translate(width / 2, height / 2);
  bg.rotate(time * 0.000009);

  stars.forEach((star) => {
    const twinkle =
      0.48 +
      Math.sin(time * 0.001 * star.speed + star.phase) * 0.48;

    const alpha = Math.max(0.06, star.brightness * twinkle);

    const x = (star.x - 0.5) * width * 1.6;
    const y = (star.y - 0.5) * height * 1.6;

    bg.beginPath();
    bg.arc(x, y, star.radius, 0, Math.PI * 2);
    bg.fillStyle = "rgba(255,255,255," + alpha + ")";
    bg.fill();

    if (star.glow && alpha > 0.5) {
      bg.beginPath();
      bg.arc(x, y, star.radius * 3.5, 0, Math.PI * 2);
      bg.fillStyle = "rgba(255,255,255," + alpha * 0.12 + ")";
      bg.fill();
    }
  });

  bg.restore();
}

function drawGalaxy(time, opacity) {
  if (opacity <= 0) return;

  const centerX = width * 0.5;
  const centerY = height * 0.49;
  const baseScale = Math.min(width, height) * 1.55;

  const breathing = 1 + Math.sin(time * 0.00035) * 0.045;
  const scale = baseScale * breathing;

  bg.save();
  bg.globalAlpha = opacity;
  bg.translate(centerX, centerY);
  bg.rotate(time * 0.000012);

  const core = bg.createRadialGradient(
    0, 0, 0,
    0, 0, scale * 0.16
  );

  core.addColorStop(0, "rgba(255,255,255,0.11)");
  core.addColorStop(0.22, "rgba(255,255,255,0.055)");
  core.addColorStop(0.55, "rgba(255,255,255,0.015)");
  core.addColorStop(1, "rgba(0,0,0,0)");

  bg.beginPath();
  bg.arc(0, 0, scale * 0.16, 0, Math.PI * 2);
  bg.fillStyle = core;
  bg.fill();

  galaxyParticles.forEach((particle) => {
    const x = particle.x * scale;
    const y = particle.y * scale;
    const distance = Math.sqrt(x * x + y * y);

    const centerFade = Math.min(1, distance / (scale * 0.055));
    const alpha = particle.alpha * centerFade;
    const brightness = particle.brightness > 0.85 ? 1 : 0.78;

    bg.beginPath();
    bg.arc(x, y, particle.size, 0, Math.PI * 2);
    bg.fillStyle = "rgba(255,255,255," + alpha * brightness + ")";
    bg.fill();
  });

  for (let i = 0; i < 100; i++) {
    const angle = i * 0.21 + time * 0.00002;
    const distance = scale * (0.12 + (i % 13) * 0.027);

    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance * 0.52;

    bg.beginPath();
    bg.arc(x, y, 0.7 + (i % 3) * 0.5, 0, Math.PI * 2);
    bg.fillStyle = "rgba(255,255,255," + (0.07 + (i % 5) * 0.025) + ")";
    bg.fill();
  }

  bg.restore();
}

function animateBackground(time) {
  bg.clearRect(0, 0, width, height);
  bg.fillStyle = "#000000";
  bg.fillRect(0, 0, width, height);

  drawBackgroundStars(time);

  const progress = Math.min((performance.now() - startTime) / 1900, 1);
  const galaxyOpacity = 1 - progress * progress;

  drawGalaxy(time, galaxyOpacity);

  requestAnimationFrame(animateBackground);
}

function animateParticles(time) {
  const delta = lastTime
    ? Math.min((time - lastTime) / 16.67, 2)
    : 1;

  lastTime = time;

  ctx.clearRect(0, 0, width, height);

  const mouseX = mouse.x;
  const mouseY = mouse.y;
  const radius = 250;

  particles.forEach((particle) => {
    const dx = particle.x - mouseX;
    const dy = particle.y - mouseY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    let forceX = 0;
    let forceY = 0;

    if (mouse.active && distance < radius) {
      const influence = Math.pow(1 - distance / radius, 1.6);
      const safeDistance = Math.max(distance, 1);

      const directionX = dx / safeDistance;
      const directionY = dy / safeDistance;

      forceX =
        directionX * influence * 4.0 -
        directionY * influence * 2.5;

      forceY =
        directionY * influence * 4.0 +
        directionX * influence * 2.5;
    }

    const spring = 0.018;
    const friction = 0.84;

    particle.vx += (
      (particle.homeX - particle.x) * spring + forceX
    ) * delta;

    particle.vy += (
      (particle.homeY - particle.y) * spring + forceY
    ) * delta;

    particle.vx *= Math.pow(friction, delta);
    particle.vy *= Math.pow(friction, delta);

    particle.x += particle.vx * delta;
    particle.y += particle.vy * delta;

    const distanceFromHome = Math.sqrt(
      Math.pow(particle.x - particle.homeX, 2) +
      Math.pow(particle.y - particle.homeY, 2)
    );

    ctx.beginPath();
    ctx.arc(
      particle.x,
      particle.y,
      particle.size,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = "rgba(255,255,255," +
      particle.alpha * Math.max(0.45, 1 - distanceFromHome / 180) +
      ")";

    ctx.fill();

    if (distanceFromHome > 5 && particle.size > 1) {
      ctx.beginPath();
      ctx.arc(
        particle.x,
        particle.y,
        particle.size * 2.5,
        0,
        Math.PI * 2
      );

      ctx.fillStyle = "rgba(255,255,255," + particle.alpha * 0.08 + ")";
      ctx.fill();
    }
  });

  requestAnimationFrame(animateParticles);
}

nameCanvas.addEventListener("pointermove", (event) => {
  const rect = nameCanvas.getBoundingClientRect();

  mouse.x = event.clientX - rect.left;
  mouse.y = event.clientY - rect.top;
  mouse.active = true;
});

nameCanvas.addEventListener("pointerleave", () => {
  mouse.active = false;
});

window.addEventListener("resize", resize);

resize();
requestAnimationFrame(animateBackground);
requestAnimationFrame(animateParticles);
</script>
</body>
</html>`;

    const blob = new Blob([html], {
      type: "text/html;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    const safeFileName = displayName
      .replace(/[^a-z0-9-_]/gi, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");

    link.href = url;
    link.download = `${safeFileName || "Stardust"}-Stardust.html`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [displayName]);

  useEffect(() => {
    if (phase !== "loading") return;

    const timer = window.setTimeout(() => {
      setPhase("generated");
    }, 1900);

    return () => window.clearTimeout(timer);
  }, [phase]);

  // Background universe

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let animationId = 0;
    let alive = true;

    const random = (seed: number) => {
      const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
      return value - Math.floor(value);
    };

    const stars = Array.from({ length: 1100 }, (_, i) => ({
      x: random(i + 1),
      y: random(i + 800),
      radius: 0.3 + random(i + 1600) * 1.1,
      brightness: 0.12 + random(i + 2500) * 0.85,
      speed: 0.3 + random(i + 3200) * 1.4,
      phase: random(i + 4000) * Math.PI * 2,
      glow: random(i + 4500) > 0.87,
    }));

    const galaxyParticles = Array.from({ length: 5500 }, (_, i) => {
      const armCount = 4;
      const arm = i % armCount;

      const distance = Math.pow(random(i + 5100), 0.72);

      const angle =
        (arm / armCount) * Math.PI * 2 +
        distance * 8.5 +
        (random(i + 6200) - 0.5) * 0.85;

      const spread = (random(i + 7300) - 0.5) * 0.22;
      const radius = distance * 0.46;

      return {
        x: Math.cos(angle + spread) * radius,
        y: Math.sin(angle + spread) * radius * 0.53,
        size: 0.25 + random(i + 8400) * 1.2,
        alpha: 0.12 + random(i + 9500) * 0.7,
        brightness: random(i + 10600),
      };
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      width = window.innerWidth;
      height = window.innerHeight;

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);

      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawBackgroundStars = (time: number) => {
      const centerX = width / 2;
      const centerY = height / 2;

      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(time * 0.000009);

      stars.forEach((star) => {
        const twinkle =
          0.48 +
          Math.sin(time * 0.001 * star.speed + star.phase) * 0.48;

        const alpha = Math.max(0.06, star.brightness * twinkle);

        const x = (star.x - 0.5) * width * 1.6;
        const y = (star.y - 0.5) * height * 1.6;

        ctx.beginPath();
        ctx.arc(x, y, star.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${alpha})`;
        ctx.fill();

        if (star.glow && alpha > 0.5) {
          ctx.beginPath();
          ctx.arc(x, y, star.radius * 3.5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255,255,255,${alpha * 0.12})`;
          ctx.fill();
        }
      });

      ctx.restore();
    };

    const drawGalaxy = (time: number, opacity: number) => {
      if (opacity <= 0) return;

      const centerX = width * 0.5;
      const centerY = height * 0.49;
      const baseScale = Math.min(width, height) * 1.55;

      const breathing = 1 + Math.sin(time * 0.00035) * 0.045;
      const scale = baseScale * breathing;

      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.translate(centerX, centerY);
      ctx.rotate(time * 0.000012);

      const core = ctx.createRadialGradient(
        0, 0, 0,
        0, 0, scale * 0.16
      );

      core.addColorStop(0, "rgba(255,255,255,0.11)");
      core.addColorStop(0.22, "rgba(255,255,255,0.055)");
      core.addColorStop(0.55, "rgba(255,255,255,0.015)");
      core.addColorStop(1, "rgba(0,0,0,0)");

      ctx.beginPath();
      ctx.arc(0, 0, scale * 0.16, 0, Math.PI * 2);
      ctx.fillStyle = core;
      ctx.fill();

      galaxyParticles.forEach((particle) => {
        const x = particle.x * scale;
        const y = particle.y * scale;
        const distance = Math.sqrt(x * x + y * y);

        const centerFade = Math.min(
          1,
          distance / (scale * 0.055)
        );

        const alpha = particle.alpha * centerFade;
        const brightness = particle.brightness > 0.85 ? 1 : 0.78;

        ctx.beginPath();
        ctx.arc(x, y, particle.size, 0, Math.PI * 2);

        ctx.fillStyle = `rgba(255,255,255,${
          alpha * brightness
        })`;

        ctx.fill();
      });

      for (let i = 0; i < 100; i++) {
        const angle = i * 0.21 + time * 0.00002;
        const distance = scale * (0.12 + (i % 13) * 0.027);

        const x = Math.cos(angle) * distance;
        const y = Math.sin(angle) * distance * 0.52;

        ctx.beginPath();
        ctx.arc(
          x,
          y,
          0.7 + (i % 3) * 0.5,
          0,
          Math.PI * 2
        );

        ctx.fillStyle = `rgba(255,255,255,${
          0.07 + (i % 5) * 0.025
        })`;

        ctx.fill();
      }

      ctx.restore();
    };

    const animate = (time: number) => {
      if (!alive) return;

      ctx.clearRect(0, 0, width, height);

      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, width, height);

      drawBackgroundStars(time);

      let galaxyOpacity = 1;

      if (phase === "loading") {
        const progress = Math.min(
          (performance.now() - transitionStart.current) / 1900,
          1
        );

        galaxyOpacity = 1 - progress * progress;
      } else if (phase === "generated") {
        galaxyOpacity = 0;
      }

      drawGalaxy(time, galaxyOpacity);

      animationId = requestAnimationFrame(animate);
    };

    resize();
    window.addEventListener("resize", resize);
    animationId = requestAnimationFrame(animate);

    return () => {
      alive = false;
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resize);
    };
  }, [phase]);

  // Particle-based name animation

  useEffect(() => {
    if (phase !== "generated" || !displayName) return;

    const canvas = particleCanvasRef.current;
    const container = particleContainerRef.current;

    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let particles: Particle[] = [];
    let animationId = 0;
    let alive = true;
    let width = 0;
    let height = 0;
    let lastTime = 0;

    const mouse = mouseRef.current;

    const createParticles = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      width = container.clientWidth;
      height = Math.min(window.innerHeight * 0.68, 680);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      container.style.height = `${height}px`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const offscreen = document.createElement("canvas");
      offscreen.width = Math.floor(width);
      offscreen.height = Math.floor(height);

      const offCtx = offscreen.getContext("2d");
      if (!offCtx) return;

      // Dynamically size the name based on its character count

      let fontSize = Math.min(height * 0.82, 500);

      offCtx.textAlign = "center";
      offCtx.textBaseline = "middle";

      const maxTextWidth = width * 0.90;

      offCtx.font = `700 ${fontSize}px Georgia, serif`;

      while (
        offCtx.measureText(displayName).width > maxTextWidth &&
        fontSize > 18
      ) {
        fontSize -= 2;
        offCtx.font = `700 ${fontSize}px Georgia, serif`;
      }

      offCtx.fillStyle = "#ffffff";
      offCtx.fillText(displayName, width / 2, height / 2);

      const imageData = offCtx.getImageData(
        0,
        0,
        width,
        height
      );

      const data = imageData.data;
      particles = [];

      const step = 3;

      for (let y = 0; y < height; y += step) {
        for (let x = 0; x < width; x += step) {
          const index = (y * width + x) * 4;
          const alpha = data[index + 3] / 255;

          if (alpha > 0.3) {
            particles.push({
              x,
              y,
              homeX: x,
              homeY: y,
              vx: 0,
              vy: 0,
              size: 0.7 + Math.random() * 0.55,
              alpha,
            });
          }
        }
      }
    };

    const animateParticles = (time: number) => {
      if (!alive) return;

      const delta = lastTime
        ? Math.min((time - lastTime) / 16.67, 2)
        : 1;

      lastTime = time;

      ctx.clearRect(0, 0, width, height);

      const elapsed = time - transitionStart.current - 1900;
      const reveal = Math.min(Math.max(elapsed / 900, 0), 1);

      const mouseX = mouse.x;
      const mouseY = mouse.y;
      const radius = 250;

      particles.forEach((particle) => {
        const dx = particle.x - mouseX;
        const dy = particle.y - mouseY;
        const distance = Math.sqrt(dx * dx + dy * dy);

        let forceX = 0;
        let forceY = 0;

        if (mouse.active && distance < radius) {
          const influence = Math.pow(
            1 - distance / radius,
            1.6
          );

          const safeDistance = Math.max(distance, 1);

          const directionX = dx / safeDistance;
          const directionY = dy / safeDistance;

          forceX =
            directionX * influence * 4.0 -
            directionY * influence * 2.5;

          forceY =
            directionY * influence * 4.0 +
            directionX * influence * 2.5;
        }

        const spring = 0.018;
        const friction = 0.84;

        particle.vx += (
          (particle.homeX - particle.x) * spring +
          forceX
        ) * delta;

        particle.vy += (
          (particle.homeY - particle.y) * spring +
          forceY
        ) * delta;

        particle.vx *= Math.pow(friction, delta);
        particle.vy *= Math.pow(friction, delta);

        particle.x += particle.vx * delta;
        particle.y += particle.vy * delta;

        const distanceFromHome = Math.sqrt(
          Math.pow(particle.x - particle.homeX, 2) +
          Math.pow(particle.y - particle.homeY, 2)
        );

        const particleAlpha = Math.min(
          1,
          reveal * 1.3
        ) * particle.alpha;

        ctx.beginPath();

        ctx.arc(
          particle.x,
          particle.y,
          particle.size,
          0,
          Math.PI * 2
        );

        ctx.fillStyle = `rgba(255,255,255,${
          particleAlpha * Math.max(0.45, 1 - distanceFromHome / 180)
        })`;

        ctx.fill();

        if (distanceFromHome > 5 && particle.size > 1) {
          ctx.beginPath();
          ctx.arc(
            particle.x,
            particle.y,
            particle.size * 2.5,
            0,
            Math.PI * 2
          );

          ctx.fillStyle = `rgba(255,255,255,${
            particleAlpha * 0.08
          })`;

          ctx.fill();
        }
      });

      animationId = requestAnimationFrame(animateParticles);
    };

    const handleResize = () => {
      createParticles();
    };

    createParticles();

    window.addEventListener("resize", handleResize);
    animationId = requestAnimationFrame(animateParticles);

    return () => {
      alive = false;
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", handleResize);
      mouse.active = false;
    };
  }, [phase, displayName]);

  const handlePointerMove = (
    event: React.PointerEvent<HTMLCanvasElement>
  ) => {
    const rect = event.currentTarget.getBoundingClientRect();

    mouseRef.current.x = event.clientX - rect.left;
    mouseRef.current.y = event.clientY - rect.top;
    mouseRef.current.active = true;
  };

  const handlePointerLeave = () => {
    mouseRef.current.active = false;
  };

  return (
    <main className="relative isolate min-h-[100svh] w-full overflow-hidden bg-black text-white">

      {/* Animated Cosmic Canvas */}

      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      />

      {/* Dark vignette */}

      <div className="pointer-events-none fixed inset-0 z-[1] bg-[radial-gradient(ellipse_at_center,transparent_10%,rgba(0,0,0,0.42)_100%)]" />

      {/* Header */}

      <header className="absolute left-5 right-0 top-5 z-20 flex items-start justify-between px-5 py-7 sm:px-10 sm:py-9">
        <Link
          href="/activity"
          className="font-Red-Hat-Display text-xs tracking-[0.18em] text-white/55 transition hover:text-white"
        >
          ← ALL ACTIVITIES
        </Link>
      </header>

      {/* Heading */}

      <motion.section
        className="pointer-events-none absolute left-0 right-0 top-[13%] z-10 px-5 text-center"
        animate={{
          y: phase === "intro" ? 0 : "-9vh",
          scale: phase === "intro" ? 1 : 0.35,
          opacity: phase === "intro" ? 1 : 0.72,
        }}
        transition={{
          duration: 1.9,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: "easeOut" }}
        >
          <h1
            className="text-7xl font-Hatton-Medium font-normal tracking-[0.06em] text-white sm:text-8xl md:text-9xl"
            style={{
              textShadow: "0 0 35px rgba(255,255,255,0.12)",
            }}
          >
            Stardust
          </h1>
        </motion.div>
      </motion.section>

      {/* Generated Particle Name */}

      <AnimatePresence>
        {phase === "generated" && (
          <motion.section
            key="generated-name"
            initial={{
              opacity: 0,
              scale: 0.92,
              filter: "blur(18px)",
            }}
            animate={{
              opacity: 1,
              scale: 1,
              filter: "blur(0px)",
            }}
            exit={{
              opacity: 0,
              scale: 0.95,
            }}
            transition={{
              duration: 1.4,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="absolute inset-x-0 top-[50%] z-10 flex -translate-y-1/2 flex-col items-center justify-center overflow-hidden px-2 text-center"
          >
            <div
              ref={particleContainerRef}
              className="relative w-[96vw] max-w-none overflow-hidden"
            >
              <canvas
                ref={particleCanvasRef}
                onPointerMove={handlePointerMove}
                onPointerLeave={handlePointerLeave}
                className="block w-full cursor-crosshair touch-none"
              />
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Download Button */}

      <AnimatePresence>
        {phase === "generated" && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="fixed bottom-8 left-1/2 z-30 -translate-x-1/2 sm:bottom-10"
          >
            <button
              onClick={downloadStardust}
              className="flex items-center justify-center gap-3 whitespace-nowrap rounded-full border border-white/20 bg-white/[0.08] px-7 py-3.5 text-[10px] font-medium uppercase tracking-[0.24em] text-white/80 shadow-[0_10px_50px_rgba(0,0,0,0.35)] backdrop-blur-xl transition-all duration-300 hover:border-white/50 hover:bg-white/[0.16] hover:text-white active:scale-[0.97] sm:text-xs"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <path d="m7 10 5 5 5-5" />
                <path d="M12 15V3" />
              </svg>
              Download Stardust
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Loading Transition */}

      <AnimatePresence>
        {phase === "loading" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-black/20 backdrop-blur-[1px]"
          >
            <motion.div
              animate={{
                rotate: 360,
                scale: [1, 1.15, 1],
              }}
              transition={{
                rotate: {
                  duration: 2,
                  repeat: Infinity,
                  ease: "linear",
                },
                scale: {
                  duration: 1,
                  repeat: Infinity,
                },
              }}
              className="mb-8 flex h-14 w-14 items-center justify-center rounded-full border border-white/10 border-t-white/90"
            >
              <span className="text-lg text-white/80">✧</span>
            </motion.div>

            <motion.p
              animate={{
                opacity: [0.35, 1, 0.35],
              }}
              transition={{
                duration: 1.2,
                repeat: Infinity,
              }}
              className="text-[10px] uppercase tracking-[0.45em] text-white/75 sm:text-xs"
            >
              Connecting the stars
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Input Panel */}

      <AnimatePresence mode="wait">
        {phase === "intro" && (
          <motion.section
            key="input-panel"
            initial={{
              opacity: 0,
              y: 30,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            exit={{
              opacity: 0,
              y: 30,
            }}
            transition={{
              duration: 0.7,
            }}
            className="absolute bottom-8 left-1/2 z-20 w-[calc(100%-32px)] max-w-[440px] -translate-x-1/2 sm:bottom-12"
          >
            <div className="rounded-2xl border border-white/[0.13] bg-white/[0.055] p-4 shadow-[0_15px_80px_rgba(0,0,0,0.4)] backdrop-blur-2xl sm:p-5">
              <label
                htmlFor="stardust-name"
                className="mb-3 block text-center text-[10px] uppercase tracking-[0.25em] text-white/50"
              >
                Add your name to the universe
              </label>

              <input
                id="stardust-name"
                type="text"
                maxLength={20}
                value={name}
                onChange={(e) => {
                  setName(e.target.value.slice(0, 20));
                  setError("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") generate();
                }}
                placeholder="Your name..."
                className="w-full border-b border-white/15 bg-transparent px-3 py-3 text-center text-lg tracking-wide text-white outline-none transition placeholder:text-white/25 focus:border-white/50 sm:text-xl"
                style={{
                  fontFamily: "'Cormorant Garamond', 'Didot', Georgia, serif",
                }}
              />

              <div className="mt-2 flex items-center justify-between px-1">
                <span className="text-[9px] tracking-wider text-white/30">
                  MAXIMUM 20 CHARACTERS
                </span>

                <span className="text-[9px] tabular-nums text-white/30">
                  {name.length}/20
                </span>
              </div>

              {error && (
                <p className="mt-2 text-center text-xs text-red-300">
                  {error}
                </p>
              )}

              <button
                onClick={generate}
                className="mt-5 flex w-full items-center justify-center gap-3 rounded-xl border border-white/20 bg-white/[0.09] py-3.5 text-[10px] font-medium uppercase tracking-[0.24em] text-white transition-all duration-300 hover:border-white/50 hover:bg-white/[0.16] active:scale-[0.98] sm:text-xs"
              >
                Generate Stardust
                <span className="text-base">✧</span>
              </button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </main>
  );
}
