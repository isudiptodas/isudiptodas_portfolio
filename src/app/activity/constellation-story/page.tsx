
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { FiDownload, FiHeart, FiPlay } from "react-icons/fi";
import Link from "next/link";
import { Cinzel, Cormorant_Garamond } from "next/font/google";

const constellationFont = Cinzel({
    subsets: ["latin"],
    weight: ["400", "500", "600"],
});

const romanticFont = Cormorant_Garamond({
    subsets: ["latin"],
    weight: ["400", "500", "600"],
});

type Ratio = "landscape" | "portrait";

const DURATION = 27500;

export default function ConstellationStoryPage() {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const startTimeRef = useRef<number | null>(null);
    const animationRef = useRef<number | null>(null);
    const recorderRef = useRef<MediaRecorder | null>(null);
    const finishedRef = useRef(false);

    const [maleName, setMaleName] = useState("");
    const [femaleName, setFemaleName] = useState("");
    const [ratio, setRatio] = useState<Ratio>("landscape");
    const [created, setCreated] = useState(false);
    const [playing, setPlaying] = useState(false);
    const [recording, setRecording] = useState(false);

    const namesRef = useRef({ male: "", female: "" });

    const width = ratio === "landscape" ? 1920 : 1080;
    const height = ratio === "landscape" ? 1080 : 1920;

    const startAnimation = useCallback(() => {
        startTimeRef.current = performance.now();
        finishedRef.current = false;
        setPlaying(true);
    }, []);

    const createStory = () => {
        if (!maleName.trim() || !femaleName.trim()) return;

        namesRef.current = {
            male: maleName.trim(),
            female: femaleName.trim(),
        };

        setCreated(true);
        startAnimation();
    };

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");

        if (!canvas || !ctx) return;

        canvas.width = width;
        canvas.height = height;

        const W = width;
        const H = height;
        const centerX = W / 2;
        const centerY = H / 2;
        const scale = Math.min(W, H) / 1080;

        const stars = Array.from({ length: 140 }, (_, i) => ({
            x: ((i * 137.508) % 1000) / 1000 * W,
            y: ((i * 271.83) % 1000) / 1000 * H,
            r: (0.7 + (i % 4) * 0.6) * scale,
            a: 0.15 + (i % 5) * 0.07,
            speed: 0.7 + (i % 5) * 0.15,
        }));

        const heartStars = Array.from({ length: 105 }, (_, i) => {
            const angle = (i / 105) * Math.PI * 2;

            const hx = 16 * Math.pow(Math.sin(angle), 3);
            const hy =
                13 * Math.cos(angle) -
                5 * Math.cos(2 * angle) -
                2 * Math.cos(3 * angle) -
                Math.cos(4 * angle);

            const inside = (i % 3) * 0.12 + 0.68;

            return {
                x: hx * inside,
                y: -hy * inside,
                size: (1.5 + (i % 4) * 0.7) * scale,
                phase: i * 1.7,
            };
        });

        const ease = (value: number) => {
            const t = Math.max(0, Math.min(1, value));
            return t * t * (3 - 2 * t);
        };

        const easeOut = (value: number) => {
            const t = Math.max(0, Math.min(1, value));
            return 1 - Math.pow(1 - t, 4);
        };

        // Starts slowly and accelerates smoothly.
        const easeIn = (value: number) => {
            const t = Math.max(0, Math.min(1, value));
            return t * t * t;
        };

        const lerp = (a: number, b: number, t: number) =>
            a + (b - a) * t;

        const drawText = (
            text: string,
            x: number,
            y: number,
            size: number,
            alpha: number,
            color = "#ffffff",
            fontFamily = constellationFont.style.fontFamily
        ) => {
            ctx.save();
            ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
            ctx.fillStyle = color;
            ctx.font = `400 ${size}px ${fontFamily}`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(text, x, y);
            ctx.restore();
        };

        const drawGlow = (
            x: number,
            y: number,
            radius: number,
            color: string,
            alpha: number,
            coreColor = "#ffffff"
        ) => {
            ctx.save();
            ctx.globalAlpha = Math.max(0, alpha);

            const gradient = ctx.createRadialGradient(
                x,
                y,
                0,
                x,
                y,
                radius * 5
            );

            gradient.addColorStop(0, color);
            gradient.addColorStop(0.2, color);
            gradient.addColorStop(1, "transparent");

            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(x, y, radius * 5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = coreColor;
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
        };

        const drawLoveSymbol = (
            x: number,
            y: number,
            size: number,
            alpha: number
        ) => {
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = "#a33d59";
            ctx.lineWidth = 3 * scale;
            ctx.lineCap = "round";

            ctx.beginPath();
            ctx.moveTo(x, y + size * 0.8);

            ctx.bezierCurveTo(
                x - size * 2.2,
                y - size * 0.7,
                x - size * 1.2,
                y - size * 2,
                x,
                y - size * 0.9
            );

            ctx.bezierCurveTo(
                x + size * 1.2,
                y - size * 2,
                x + size * 2.2,
                y - size * 0.7,
                x,
                y + size * 0.8
            );

            ctx.stroke();
            ctx.restore();
        };

        const draw = (now: number) => {
            const elapsed =
                startTimeRef.current !== null
                    ? now - startTimeRef.current
                    : 0;

            const t = Math.min(elapsed, DURATION);
            const seconds = t / 1000;

            const male = namesRef.current.male;
            const female = namesRef.current.female;

            ctx.fillStyle = "#080b18";
            ctx.fillRect(0, 0, W, H);

            // Continuous background movement.

            const baseSpeed = 100 * scale;
            let backgroundDistance = 0;

            if (seconds <= 9) {
                backgroundDistance = baseSpeed * seconds;
            } else if (seconds <= 14) {
                const progress = seconds - 9;

                backgroundDistance =
                    baseSpeed * 9 +
                    baseSpeed * (
                        progress + 0.15 * progress * progress
                    );
            } else if (seconds <= 15) {
                const progress = seconds - 14;

                backgroundDistance =
                    baseSpeed * 17.75 +
                    baseSpeed * (
                        2.5 * progress - 0.75 * progress * progress
                    );
            } else {
                backgroundDistance =
                    baseSpeed * 19.5 +
                    baseSpeed * (seconds - 15);
            }

            stars.forEach((star, i) => {
                const y =
                    (star.y + backgroundDistance * star.speed) % H;

                const twinkle =
                    0.7 + Math.sin(now / 1000 + i) * 0.3;

                ctx.beginPath();
                ctx.arc(star.x, y, star.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(255,255,255,${star.a * twinkle})`;
                ctx.fill();
            });

            // Initial preview.

            if (!created) {
                drawGlow(
                    centerX - 55 * scale,
                    centerY,
                    5 * scale,
                    "#f2a1bb",
                    0.9
                );

                drawGlow(
                    centerX + 55 * scale,
                    centerY,
                    5 * scale,
                    "#f2a1bb",
                    0.9
                );

                return;
            }

            // Orbital movement.

            const initialX1 = centerX - 55 * scale;
            const initialX2 = centerX + 55 * scale;
            const initialY = centerY;

            let orbitAngle = 0;

            if (seconds > 5 && seconds <= 9) {
                orbitAngle = (seconds - 5) * 1.1;
            } else if (seconds > 9) {
                const progress = Math.min(seconds - 9, 5);

                orbitAngle =
                    4.4 +
                    1.1 * progress +
                    0.31 * progress * progress;
            }

            const orbitRadius = 105 * scale;
            const orbitCenterY = centerY - 100 * scale;

            const orbitX1 =
                centerX + Math.cos(orbitAngle) * orbitRadius;

            const orbitY1 =
                orbitCenterY + Math.sin(orbitAngle) * orbitRadius;

            const orbitX2 =
                centerX + Math.cos(orbitAngle + Math.PI) * orbitRadius;

            const orbitY2 =
                orbitCenterY + Math.sin(orbitAngle + Math.PI) * orbitRadius;

            const orbitEntry = ease((t - 5000) / 800);

            let x1 = lerp(initialX1, orbitX1, orbitEntry);
            let y1 = lerp(initialY, orbitY1, orbitEntry);

            let x2 = lerp(initialX2, orbitX2, orbitEntry);
            let y2 = lerp(initialY, orbitY2, orbitEntry);

            // Stars approach and combine.

            const joining = ease((t - 14000) / 1000);

            x1 = lerp(x1, centerX, joining);
            y1 = lerp(y1, orbitCenterY, joining);

            x2 = lerp(x2, centerX, joining);
            y2 = lerp(y2, orbitCenterY, joining);

            const dotAlpha = 1 - joining;

            // Heart animation.

            const heartPop = easeOut((t - 15000) / 700);
            const heartWhite = ease((t - 18000) / 2000);
            const explosion = easeIn((t - 20000) / 1500);

            const heartScale = (0.1 + heartPop * 0.9) * scale;

            const heartColor = `rgb(
                ${Math.round(244 + heartWhite * 11)},
                ${Math.round(116 + heartWhite * 139)},
                ${Math.round(157 + heartWhite * 98)}
            )`;

            // Draw the two stars and their names before joining.

            if (t < 15000) {
                drawGlow(
                    x1,
                    y1,
                    8 * scale,
                    "#f4a8bd",
                    dotAlpha
                );

                drawGlow(
                    x2,
                    y2,
                    8 * scale,
                    "#f4a8bd",
                    dotAlpha
                );

                drawText(
                    male,
                    x1,
                    y1 - 35 * scale,
                    23 * scale,
                    dotAlpha
                );

                drawText(
                    female,
                    x2,
                    y2 - 35 * scale,
                    23 * scale,
                    dotAlpha
                );
            }

            // Heart made of particles.
            // The additional central glowing dot has been removed.

            if (t >= 15000 && t < 21500) {
                ctx.save();

                ctx.globalAlpha = (1 - explosion) * heartPop;

                heartStars.forEach((star) => {
                    const twinkle =
                        0.65 +
                        Math.sin(now / 180 + star.phase) * 0.35;

                    const x =
                        centerX + star.x * heartScale * 5;

                    const y =
                        orbitCenterY + star.y * heartScale * 5;

                    drawGlow(
                        x,
                        y,
                        star.size * (0.8 + twinkle * 0.3),
                        heartColor,
                        twinkle,
                        heartColor
                    );
                });

                ctx.restore();
            }

            // Expanding white heart.
            // Slow beginning, smooth acceleration, 1.5-second duration.

            if (t >= 20000 && t < 21500) {
                const progress = easeIn((t - 20000) / 1500);

                const maxRadius = Math.sqrt(W * W + H * H);
                const radius = progress * maxRadius;

                ctx.save();
                ctx.fillStyle = "#ffffff";
                ctx.beginPath();
                ctx.arc(
                    centerX,
                    orbitCenterY,
                    radius,
                    0,
                    Math.PI * 2
                );
                ctx.fill();
                ctx.restore();
            }

            // White screen.

            if (t >= 21500) {
                ctx.fillStyle = "#ffffff";
                ctx.fillRect(0, 0, W, H);
            }

            // Final names appear one after another.

            const finalTextSize =
                (ratio === "portrait" ? 66 : 76) * scale;

            const lineGap = 100 * scale;
            const groupY = centerY;

            // Boy's name: starts 1 second after the screen turns white.

            if (t >= 22500) {
                const maleReveal = ease((t - 22500) / 600);

                drawText(
                    male,
                    centerX,
                    groupY - lineGap,
                    finalTextSize,
                    maleReveal,
                    "#171018",
                    romanticFont.style.fontFamily
                );
            }

            // Heart: appears 1 second after the boy's name.

            if (t >= 23500) {
                const heartReveal = ease((t - 23500) / 600);

                drawLoveSymbol(
                    centerX,
                    groupY,
                    27 * scale,
                    heartReveal
                );
            }

            // Girl's name: appears 1 second after the heart.

            if (t >= 24500) {
                const femaleReveal = ease((t - 24500) / 600);

                drawText(
                    female,
                    centerX,
                    groupY + lineGap,
                    finalTextSize,
                    femaleReveal,
                    "#171018",
                    romanticFont.style.fontFamily
                );
            }

            // Keep the final frame visible.

            if (t >= DURATION && !finishedRef.current) {
                finishedRef.current = true;
                setPlaying(false);
            }
        };

        const animate = (now: number) => {
            draw(now);
            animationRef.current = requestAnimationFrame(animate);
        };

        animationRef.current = requestAnimationFrame(animate);

        return () => {
            if (animationRef.current !== null) {
                cancelAnimationFrame(animationRef.current);
            }
        };
    }, [width, height, ratio, created]);

    const downloadVideo = () => {
        const canvas = canvasRef.current;

        if (!canvas || recording) return;

        if (!canvas.captureStream || !window.MediaRecorder) {
            alert("Video recording is not supported in this browser.");
            return;
        }

        const stream = canvas.captureStream(30);

        const mimeType = MediaRecorder.isTypeSupported(
            "video/webm;codecs=vp9"
        )
            ? "video/webm;codecs=vp9"
            : "video/webm";

        const chunks: BlobPart[] = [];

        const recorder = new MediaRecorder(stream, { mimeType });
        recorderRef.current = recorder;

        recorder.ondataavailable = (event) => {
            if (event.data.size > 0) chunks.push(event.data);
        };

        recorder.onstop = () => {
            const blob = new Blob(chunks, { type: mimeType });
            const url = URL.createObjectURL(blob);

            const link = document.createElement("a");
            link.href = url;
            link.download = `constellation-story-${ratio}.webm`;
            link.click();

            URL.revokeObjectURL(url);
            stream.getTracks().forEach((track) => track.stop());

            setRecording(false);
        };

        recorder.start();
        setRecording(true);
        startAnimation();

        window.setTimeout(() => {
            if (recorder.state === "recording") {
                recorder.stop();
            }
        }, DURATION + 300);
    };

    return (
        <main className="min-h-screen bg-[#080808] text-white selection:bg-[#963c54] selection:text-white">
            <style jsx global>{`
                * {
                    box-sizing: border-box;
                }

                body {
                    background: #080808;
                }

                .rose {
                    color: #a33d59;
                }

                .rose-button {
                    background: #963c54;
                    transition: 0.3s ease;
                }

                .rose-button:hover {
                    background: #b24e6b;
                }

                input {
                    outline: none;
                }

                input:focus {
                    border-color: #963c54 !important;
                }
            `}</style>

            <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-12">
                <Link
                    href="/activity"
                    className="font-Red-Hat-Display text-xs tracking-[0.18em] text-white/55 transition hover:text-white"
                >
                    ← ALL ACTIVITIES
                </Link>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.7 }}
                    className="mb-10 mt-10"
                >
                    <h1 className="text-4xl font-light tracking-tight sm:text-6xl">
                        Constellation <span className="rose">Story.</span>
                    </h1>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15, duration: 0.7 }}
                    className="mb-10 grid gap-5 sm:grid-cols-2"
                >
                    <div>
                        <label className="mb-3 block text-sm text-white/60">
                            His name
                        </label>
                        <input
                            value={maleName}
                            onChange={(e) => setMaleName(e.target.value)}
                            placeholder="Enter his name"
                            maxLength={25}
                            className="w-full rounded-xl border border-white/10 bg-[#111111] px-5 py-4 text-sm text-white placeholder:text-white/25 transition"
                        />
                    </div>

                    <div>
                        <label className="mb-3 block text-sm text-white/60">
                            Her name
                        </label>
                        <input
                            value={femaleName}
                            onChange={(e) => setFemaleName(e.target.value)}
                            placeholder="Enter her name"
                            maxLength={25}
                            className="w-full rounded-xl border border-white/10 bg-[#111111] px-5 py-4 text-sm text-white placeholder:text-white/25 transition"
                        />
                    </div>
                </motion.div>

                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={createStory}
                    disabled={!maleName.trim() || !femaleName.trim()}
                    className="rose-button mb-12 flex items-center justify-center gap-3 rounded-full px-8 py-4 text-sm font-medium tracking-wide disabled:cursor-not-allowed disabled:opacity-30"
                >
                    <FiHeart />
                    Create Story
                </motion.button>

                {created && (
                    <motion.section
                        initial={{ opacity: 0, y: 25 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.7 }}
                    >
                        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                            <h2 className="text-lg font-light tracking-wide">
                                Your constellation
                            </h2>

                            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-[#111111] p-1">
                                <button
                                    onClick={() => setRatio("landscape")}
                                    className={`rounded-full px-4 py-2 text-xs transition ${
                                        ratio === "landscape"
                                            ? "bg-[#963c54] text-white"
                                            : "text-white/50"
                                    }`}
                                >
                                    16:9
                                </button>

                                <button
                                    onClick={() => setRatio("portrait")}
                                    className={`rounded-full px-4 py-2 text-xs transition ${
                                        ratio === "portrait"
                                            ? "bg-[#963c54] text-white"
                                            : "text-white/50"
                                    }`}
                                >
                                    9:16
                                </button>
                            </div>
                        </div>

                        <div className="overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl">
                            <canvas
                                ref={canvasRef}
                                className="block h-auto w-full"
                                style={{
                                    aspectRatio:
                                        ratio === "landscape"
                                            ? "16 / 9"
                                            : "9 / 16",
                                    objectFit: "contain",
                                }}
                            />
                        </div>

                        <div className="mt-5 flex flex-wrap gap-3">
                            <button
                                onClick={startAnimation}
                                disabled={playing || recording}
                                className="flex items-center gap-2 rounded-full border border-white/15 px-6 py-3 text-sm text-white/80 transition hover:border-white/40 disabled:opacity-30"
                            >
                                <FiPlay />
                                Replay
                            </button>

                            <button
                                onClick={downloadVideo}
                                disabled={recording}
                                className="rose-button flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium disabled:opacity-50"
                            >
                                <FiDownload />
                                {recording ? "Recording..." : "Download Video"}
                            </button>
                        </div>

                        <p className="mt-4 text-xs text-white/30">
                            Video export:{" "}
                            {ratio === "landscape"
                                ? "1920 × 1080"
                                : "1080 × 1920"}{" "}
                            · 30 FPS · WebM
                        </p>
                    </motion.section>
                )}
            </div>
        </main>
    );
}
