
"use client";

import { useEffect, useRef } from "react";

type ActivityWaveProps = {
  href?: string;
  className?: string;
};

type Particle = {
  x: number;
  y: number;
  depth: number;
  brightness: number;
  size: number;
};

export default function ActivityWave({
  href = "/activities",
  className = "",
}: ActivityWaveProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hoverCircleRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;

    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d", { alpha: false });

    if (!ctx) return;

    let width = 0;
    let height = 0;
    let time = 0;
    let animationFrame = 0;
    let lastFrame = 0;
    let fpsInterval = 1000 / 40;

    let columns = 85;
    let rows = 34;

    let particles: Particle[] = [];
    let visible = true;

    const mouse = {
      x: -1000,
      y: -1000,
      active: false,
      strength: 0,
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();

      width = rect.width;
      height = rect.height;

      const isCompactDevice =
        window.matchMedia("(pointer: coarse)").matches || width <= 640;
      const dpr = Math.min(window.devicePixelRatio || 1, isCompactDevice ? 1 : 1.25);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, width, height);

      if (isCompactDevice) {
        columns = Math.min(50, Math.max(24, Math.floor(width / 16)));
        rows = Math.min(28, Math.max(16, Math.floor(height / 20)));
        fpsInterval = 1000 / 30;
      } else {
        columns = Math.min(110, Math.max(55, Math.floor(width / 12)));
        rows = Math.min(42, Math.max(26, Math.floor(height / 12)));
        fpsInterval = 1000 / 40;
      }

      particles = [];

      for (let row = 0; row <= rows; row++) {
        for (let col = 0; col <= columns; col++) {
          const depth = row / rows;

          particles.push({
            x: col / columns,
            y: depth,
            depth,
            brightness: Math.random(),
            size: 0.65 + Math.random() * 0.4,
          });
        }
      }
    };

    const getPosition = (
      particle: Particle,
      index: number
    ) => {
      const depth = particle.depth;
      const u = particle.x;

      const perspective = 0.24 + depth * 0.88;

      let x =
        width / 2 +
        (u - 0.5) * width * perspective;

      const amplitude = 7 + depth * 35;

      const wave1 =
        Math.sin(u * 13 + depth * 5.5 - time * 0.9) *
        amplitude;

      const wave2 =
        Math.sin(u * 22 - depth * 7 + time * 0.58) *
        amplitude * 0.32;

      const wave3 =
        Math.cos(u * 7 + depth * 11 - time * 0.48) *
        amplitude * 0.55;

      const wave4 =
        Math.sin(depth * 15 - time * 0.7 + u * 4) *
        amplitude * 0.25;

      const baseY =
        height * 0.18 +
        Math.pow(depth, 1.12) * height * 0.82;

      let y = baseY + wave1 + wave2 + wave3 + wave4;

      const dx = x - mouse.x;
      const dy = y - mouse.y;

      const distance = Math.sqrt(dx * dx + dy * dy);
      const radius = 175;

      const influence = Math.exp(
        -(distance * distance) / (radius * radius)
      );

      if (mouse.strength > 0.001 && influence > 0.001) {
        const ripple =
          Math.sin(distance * 0.055 - time * 3.2) *
          19 *
          influence *
          mouse.strength;

        const scatter =
          12 * influence * mouse.strength;

        const safeDistance = Math.max(distance, 1);

        x += (dx / safeDistance) * scatter;
        y += ripple;

        y -=
          Math.cos(distance * 0.035 - time * 2.5) *
          7 *
          influence *
          mouse.strength;
      }

      return { x, y, influence, index };
    };

    const draw = (timestamp: number) => {
      if (!visible) {
        animationFrame = 0;
        return;
      }

      if (timestamp - lastFrame < fpsInterval) {
        animationFrame = requestAnimationFrame(draw);
        return;
      }

      const delta = lastFrame
        ? Math.min((timestamp - lastFrame) / 16.67, 2)
        : 1;

      lastFrame = timestamp;

      time += 0.012 * delta;

      mouse.strength +=
        ((mouse.active ? 1 : 0) - mouse.strength) * 0.055;

      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, width, height);

      const positions = new Array(particles.length);

      // Calculate particle positions once per frame
      for (let i = 0; i < particles.length; i++) {
        positions[i] = getPosition(particles[i], i);
      }

      // Draw connected particle mesh
      ctx.lineWidth = 0.45;

      for (let row = 0; row <= rows; row++) {
        for (let col = 0; col <= columns; col++) {
          const index = row * (columns + 1) + col;

          const point = positions[index];
          const depth = particles[index].depth;

          const opacity = 0.07 + depth * 0.14;

          ctx.strokeStyle =
            `rgba(115, 120, 128, ${opacity})`;

          ctx.beginPath();
          ctx.moveTo(point.x, point.y);

          if (col < columns) {
            const next = positions[index + 1];
            ctx.lineTo(next.x, next.y);
          }

          if (row < rows) {
            const next = positions[index + columns + 1];

            ctx.moveTo(point.x, point.y);
            ctx.lineTo(next.x, next.y);
          }

          ctx.stroke();
        }
      }

      // Draw individual particles
      for (let i = 0; i < particles.length; i++) {
        const particle = particles[i];
        const point = positions[i];

        const depth = particle.depth;

        const sparkle = Math.pow(
          Math.max(
            0,
            Math.sin(
              time * 3 +
              particle.x * 95 +
              depth * 65
            )
          ),
          8
        );

        const mouseSparkle =
          point.influence *
          mouse.strength *
          (0.35 +
            0.65 *
              Math.max(
                0,
                Math.sin(time * 8 + i * 0.17)
              ));

        const size =
          (0.55 + depth * 1.05 + sparkle * 0.7) *
          particle.size *
          (1 + mouseSparkle * 1.8);

        const opacity = Math.min(
          0.22 +
            depth * 0.35 +
            sparkle * 0.22 +
            mouseSparkle * 0.55,
          0.9
        );

        const gray =
          125 + Math.floor(particle.brightness * 65);

        ctx.fillStyle =
          `rgba(${gray}, ${gray + 2}, ${gray + 6}, ${opacity})`;

        ctx.beginPath();
        ctx.arc(point.x, point.y, size, 0, Math.PI * 2);
        ctx.fill();

        if (mouseSparkle > 0.35) {
          ctx.fillStyle =
            `rgba(255, 255, 255, ${mouseSparkle * 0.8})`;

          ctx.beginPath();
          ctx.arc(
            point.x,
            point.y,
            size * 1.8,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }

      animationFrame = requestAnimationFrame(draw);
    };

    const startAnimation = () => {
      if (!visible || animationFrame) return;

      lastFrame = 0;
      animationFrame = requestAnimationFrame(draw);
    };

    const stopAnimation = () => {
      if (animationFrame) {
        cancelAnimationFrame(animationFrame);
        animationFrame = 0;
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();

      mouse.x = event.clientX - rect.left;
      mouse.y = event.clientY - rect.top;
      mouse.active = true;
    };

    const handlePointerLeave = () => {
      mouse.active = false;
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopAnimation();
      } else {
        startAnimation();
      }
    };

    resize();

    const resizeObserver = new ResizeObserver(() => {
      resize();
    });

    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;

        if (visible && !document.hidden) {
          startAnimation();
        } else {
          stopAnimation();
        }
      },
      { threshold: 0 }
    );

    intersectionObserver.observe(container);

    container.addEventListener(
      "pointermove",
      handlePointerMove,
      { passive: true }
    );

    container.addEventListener(
      "pointerleave",
      handlePointerLeave,
      { passive: true }
    );

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    startAnimation();

    return () => {
      stopAnimation();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();

      container.removeEventListener(
        "pointermove",
        handlePointerMove
      );

      container.removeEventListener(
        "pointerleave",
        handlePointerLeave
      );

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative h-[500px] xl:h-[550px] w-full overflow-hidden bg-white ${className}`}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 h-full w-full bg-white"
      />

      <div className="pointer-events-none absolute inset-0 z-40 flex flex-col items-center justify-center gap-5">
        
        <h1 className={`text-3xl md:text-5xl xl:text-6xl font-bold w-full text-center px-5`}>A little more to explore</h1>
        <p className={`w-full md:w-[60%] px-5 text-xs md:text-sm xl:text-lg select-none text-center font-light`}>Discover interactive experiences, creative tools, and little surprises designed to make your time here more interesting.</p>
        
        <div
          className="activity-wave-hover-target group relative isolate inline-flex transition-transform duration-300 hover:scale-105"
          onPointerMove={(event) => {
            const blendLayer = hoverCircleRef.current;
            const bounds = event.currentTarget.getBoundingClientRect();

            if (blendLayer) {
              const scaleX = bounds.width / event.currentTarget.offsetWidth;
              const scaleY = bounds.height / event.currentTarget.offsetHeight;
              blendLayer.style.left = `${(event.clientX - bounds.left) / scaleX}px`;
              blendLayer.style.top = `${(event.clientY - bounds.top) / scaleY}px`;
            }
          }}
        >
          <a
            href={href}
            className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white/85 px-7 py-3.5 text-sm font-medium text-neutral-800 shadow-[0_4px_25px_rgba(0,0,0,0.08)] backdrop-blur-md transition-all duration-300 hover:bg-white hover:shadow-[0_8px_35px_rgba(0,0,0,0.13)]"
          >
            Explore Activities

            <span className="transition-transform duration-300 group-hover:translate-x-1">
              →
            </span>
          </a>
          <span
            ref={hoverCircleRef}
            className="activity-wave-hover-blend pointer-events-none absolute z-10 rounded-full"
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
  );
}
