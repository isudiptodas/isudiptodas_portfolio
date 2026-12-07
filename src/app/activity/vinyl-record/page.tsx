
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    FiUploadCloud,
    FiImage,
    FiVideo,
    FiArrowLeft,
    FiRefreshCw,
    FiCheck,
} from "react-icons/fi";
import Link from "next/link";

type Ratio = "1:1" | "9:16" | "16:9";

type ColorOption = {
    name: string;
    value: string;
};

const FORMATS: { label: Ratio; width: number; height: number }[] = [
    { label: "1:1", width: 1080, height: 1080 },
    { label: "9:16", width: 1080, height: 1920 },
    { label: "16:9", width: 1920, height: 1080 },
];

const BACKGROUNDS: ColorOption[] = [
    { name: "Black", value: "#080808" },
    { name: "White", value: "#f1f1f1" },
    { name: "Red", value: "#651d26" },
    { name: "Green", value: "#174b36" },
    { name: "Blue", value: "#1d365f" },
    { name: "Pink", value: "#713c55" },
    { name: "Yellow", value: "#79601f" },
];

const PARTICLES: ColorOption[] = [
    { name: "Gold", value: "#d2aa65" },
    { name: "White", value: "#eeeeee" },
    { name: "Red", value: "#e34b54" },
    { name: "Green", value: "#45bd83" },
    { name: "Blue", value: "#579de8" },
    { name: "Pink", value: "#e77eb1" },
    { name: "Yellow", value: "#e8cb48" },
];

const VIDEO_DURATION = 8000;

export default function VinylRecordPage() {
    const [imageUrl, setImageUrl] = useState<string | null>(null);
    const [ratio, setRatio] = useState<Ratio>("1:1");
    const [stage, setStage] = useState<"upload" | "loading" | "preview">("upload");
    const [exporting, setExporting] = useState(false);
    const [exportType, setExportType] = useState<"png" | "video" | null>(null);
    const [error, setError] = useState("");

    const [background, setBackground] = useState("#080808");
    const [particleColor, setParticleColor] = useState("#d2aa65");

    const fileInputRef = useRef<HTMLInputElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const cdImageRef = useRef<HTMLImageElement | null>(null);
    const photoImageRef = useRef<HTMLImageElement | null>(null);

    const selectedFormat = FORMATS.find((f) => f.label === ratio)!;

    // Load CD image
    useEffect(() => {
        const image = new Image();
        image.src = "/assets/music-cd.png";

        image.onload = () => {
            cdImageRef.current = image;
        };
    }, []);

    // Clean up image URL
    useEffect(() => {
        return () => {
            if (imageUrl) URL.revokeObjectURL(imageUrl);
        };
    }, [imageUrl]);

    const handleUpload = (file?: File) => {
        if (!file) return;

        if (!file.type.startsWith("image/")) {
            setError("Please upload a valid image.");
            return;
        }

        if (file.size > 15 * 1024 * 1024) {
            setError("Image size must be less than 15 MB.");
            return;
        }

        setError("");

        const url = URL.createObjectURL(file);
        setImageUrl(url);
        setStage("upload");
    };

    const createRecord = async () => {
        if (!imageUrl) return;

        setStage("loading");

        await new Promise((resolve) => setTimeout(resolve, 1600));

        setStage("preview");
    };

    // Draw rounded square image
    const drawRoundedImage = (
        ctx: CanvasRenderingContext2D,
        image: HTMLImageElement,
        x: number,
        y: number,
        size: number,
        radius: number
    ) => {
        const imageRatio = image.width / image.height;

        let sx = 0;
        let sy = 0;
        let sw = image.width;
        let sh = image.height;

        if (imageRatio > 1) {
            sw = image.height;
            sx = (image.width - sw) / 2;
        } else {
            sh = image.width;
            sy = (image.height - sh) / 2;
        }

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x, y, size, size, radius);
        ctx.clip();
        ctx.drawImage(image, sx, sy, sw, sh, x, y, size, size);
        ctx.restore();
    };

    // Fallback vinyl if CD image is unavailable
    const drawFallbackVinyl = (
        ctx: CanvasRenderingContext2D,
        cx: number,
        cy: number,
        size: number
    ) => {
        const radius = size / 2;

        const gradient = ctx.createRadialGradient(
            cx - radius * 0.2,
            cy - radius * 0.2,
            radius * 0.05,
            cx,
            cy,
            radius
        );

        gradient.addColorStop(0, "#444");
        gradient.addColorStop(0.5, "#151515");
        gradient.addColorStop(1, "#050505");

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();

        for (let i = 0; i < 14; i++) {
            const r = radius * (0.25 + i * 0.045);

            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255,255,255,${0.035 + i * 0.002})`;
            ctx.lineWidth = 2;
            ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(cx, cy, radius * 0.19, 0, Math.PI * 2);
        ctx.fillStyle = "#a58b62";
        ctx.fill();
    };

    // Main artwork renderer
    const renderArtwork = useCallback(
        (
            ctx: CanvasRenderingContext2D,
            width: number,
            height: number,
            photo: HTMLImageElement,
            cd: HTMLImageElement | null,
            elapsed: number,
            bgColor: string,
            particle: string
        ) => {
            const minDimension = Math.min(width, height);
            const cx = width / 2;
            const cy = height / 2;

            ctx.clearRect(0, 0, width, height);

            // Background
            ctx.fillStyle = bgColor;
            ctx.fillRect(0, 0, width, height);

            // Background glow
            const glow = ctx.createRadialGradient(
                cx,
                cy,
                0,
                cx,
                cy,
                minDimension * 0.65
            );

            glow.addColorStop(0, "rgba(255,255,255,0.055)");
            glow.addColorStop(0.55, "rgba(255,255,255,0.018)");
            glow.addColorStop(1, "rgba(255,255,255,0)");

            ctx.fillStyle = glow;
            ctx.fillRect(0, 0, width, height);

            const rotation = (elapsed / VIDEO_DURATION) * Math.PI * 2;
            const recordSize = minDimension * 0.82;

            // Vinyl shadow
            ctx.save();
            ctx.shadowColor = "rgba(0,0,0,0.65)";
            ctx.shadowBlur = minDimension * 0.045;

            ctx.beginPath();
            ctx.arc(cx, cy, recordSize * 0.5, 0, Math.PI * 2);
            ctx.fillStyle = "#080808";
            ctx.fill();

            ctx.restore();

            // Rotating CD
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(rotation);

            if (cd && cd.complete && cd.naturalWidth > 0) {
                ctx.drawImage(
                    cd,
                    -recordSize / 2,
                    -recordSize / 2,
                    recordSize,
                    recordSize
                );
            } else {
                drawFallbackVinyl(ctx, 0, 0, recordSize);
            }

            ctx.restore();

            // Decorative rotating particles
            for (let i = 0; i < 12; i++) {
                const angle = (i / 12) * Math.PI * 2 + rotation * 0.3;
                const distance = recordSize * (0.53 + (i % 3) * 0.045);

                const x = cx + Math.cos(angle) * distance;
                const y = cy + Math.sin(angle) * distance;

                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(angle);

                ctx.beginPath();
                ctx.ellipse(
                    0,
                    0,
                    minDimension * 0.009,
                    minDimension * 0.025,
                    0,
                    0,
                    Math.PI * 2
                );

                ctx.fillStyle = particle;
                ctx.globalAlpha = 0.55 + (i % 3) * 0.12;
                ctx.fill();

                ctx.restore();
            }

            // Floating particles
            for (let i = 0; i < 22; i++) {
                const angle = (i * 137.5 * Math.PI) / 180;
                const distance = minDimension * (0.35 + (i % 5) * 0.085);

                const x = cx + Math.cos(angle + rotation * 0.15) * distance;
                const y = cy + Math.sin(angle + rotation * 0.15) * distance;

                ctx.beginPath();
                ctx.arc(x, y, minDimension * 0.0025, 0, Math.PI * 2);
                ctx.fillStyle = particle;
                ctx.globalAlpha = 0.7;
                ctx.fill();
            }

            ctx.globalAlpha = 1;

            // Square uploaded photograph
            const photoSize = minDimension * 0.51;
            const photoX = cx - photoSize / 2;
            const photoY = cy - photoSize / 2;
            const cornerRadius = photoSize * 0.055;

            // Photo shadow
            ctx.save();
            ctx.shadowColor = "rgba(0,0,0,0.9)";
            ctx.shadowBlur = minDimension * 0.035;
            ctx.shadowOffsetY = minDimension * 0.012;

            ctx.beginPath();
            ctx.roundRect(
                photoX,
                photoY,
                photoSize,
                photoSize,
                cornerRadius
            );

            ctx.fillStyle = "#111";
            ctx.fill();
            ctx.restore();

            // Photograph
            drawRoundedImage(
                ctx,
                photo,
                photoX,
                photoY,
                photoSize,
                cornerRadius
            );

            // Photo border
            ctx.beginPath();
            ctx.roundRect(
                photoX,
                photoY,
                photoSize,
                photoSize,
                cornerRadius
            );

            ctx.strokeStyle = "rgba(255,255,255,0.2)";
            ctx.lineWidth = minDimension * 0.002;
            ctx.stroke();
        },
        []
    );

    // Preview canvas initialization and animation
    useEffect(() => {
        if (stage !== "preview" || !imageUrl) return;

        let animationFrame = 0;
        let running = true;
        let startTime = 0;
        let initialized = false;

        const photo = new Image();
        photo.src = imageUrl;

        photoImageRef.current = photo;

        const initializeCanvas = () => {
            if (!running || initialized) return;

            const canvas = canvasRef.current;

            if (!canvas) {
                animationFrame = requestAnimationFrame(initializeCanvas);
                return;
            }

            const ctx = canvas.getContext("2d");

            if (!ctx) return;

            // Set dimensions before drawing
            canvas.width = selectedFormat.width;
            canvas.height = selectedFormat.height;

            initialized = true;

            const animate = (timestamp: number) => {
                if (!running) return;

                if (!startTime) startTime = timestamp;

                if (photo.complete && photo.naturalWidth > 0) {
                    renderArtwork(
                        ctx,
                        canvas.width,
                        canvas.height,
                        photo,
                        cdImageRef.current,
                        timestamp - startTime,
                        background,
                        particleColor
                    );
                }

                animationFrame = requestAnimationFrame(animate);
            };

            // Draw the first frame immediately
            if (photo.complete && photo.naturalWidth > 0) {
                renderArtwork(
                    ctx,
                    canvas.width,
                    canvas.height,
                    photo,
                    cdImageRef.current,
                    0,
                    background,
                    particleColor
                );

                animationFrame = requestAnimationFrame(animate);
            } else {
                photo.onload = () => {
                    if (!running) return;

                    renderArtwork(
                        ctx,
                        canvas.width,
                        canvas.height,
                        photo,
                        cdImageRef.current,
                        0,
                        background,
                        particleColor
                    );

                    animationFrame = requestAnimationFrame(animate);
                };
            }
        };

        // Wait for the preview canvas to mount
        animationFrame = requestAnimationFrame(initializeCanvas);

        return () => {
            running = false;
            cancelAnimationFrame(animationFrame);
            photo.onload = null;
        };
    }, [
        stage,
        imageUrl,
        ratio,
        background,
        particleColor,
        selectedFormat.width,
        selectedFormat.height,
        renderArtwork,
    ]);

    // PNG download
    const downloadPNG = () => {
        const canvas = canvasRef.current;

        if (!canvas) return;

        setExporting(true);
        setExportType("png");
        setError("");

        canvas.toBlob((blob) => {
            if (!blob) {
                setError("Unable to generate PNG.");
                setExporting(false);
                setExportType(null);
                return;
            }

            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");

            link.href = url;
            link.download = `vinyl-record-${ratio.replace(":", "x")}.png`;
            link.click();

            setTimeout(() => URL.revokeObjectURL(url), 1000);

            setExporting(false);
            setExportType(null);
        }, "image/png");
    };

    // WebM video download
    const downloadVideo = async () => {
        const canvas = canvasRef.current;

        if (!canvas) return;

        if (!canvas.captureStream || !window.MediaRecorder) {
            setError("Video export is not supported in this browser. Try Chrome or Edge.");
            return;
        }

        setExporting(true);
        setExportType("video");
        setError("");

        const stream = canvas.captureStream(30);

        const mimeType = [
            "video/webm;codecs=vp9",
            "video/webm;codecs=vp8",
            "video/webm",
        ].find((type) => MediaRecorder.isTypeSupported(type));

        if (!mimeType) {
            stream.getTracks().forEach((track) => track.stop());
            setError("Your browser does not support WebM video export.");
            setExporting(false);
            setExportType(null);
            return;
        }

        const chunks: BlobPart[] = [];

        try {
            const recorder = new MediaRecorder(stream, {
                mimeType,
                videoBitsPerSecond: 8000000,
            });

            recorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    chunks.push(event.data);
                }
            };

            recorder.onerror = () => {
                stream.getTracks().forEach((track) => track.stop());
                setError("Something went wrong while recording.");
                setExporting(false);
                setExportType(null);
            };

            recorder.onstop = () => {
                const blob = new Blob(chunks, { type: mimeType });
                const url = URL.createObjectURL(blob);
                const link = document.createElement("a");

                link.href = url;
                link.download = `vinyl-record-${ratio.replace(":", "x")}.webm`;
                link.click();

                setTimeout(() => URL.revokeObjectURL(url), 1000);

                stream.getTracks().forEach((track) => track.stop());

                setExporting(false);
                setExportType(null);
            };

            recorder.start();

            setTimeout(() => {
                if (recorder.state === "recording") {
                    recorder.stop();
                }
            }, VIDEO_DURATION);
        } catch {
            stream.getTracks().forEach((track) => track.stop());
            setError("Unable to export video.");
            setExporting(false);
            setExportType(null);
        }
    };

    const reset = () => {
        setStage("upload");
        setError("");
    };

    return (
        <main className="min-h-screen w-full bg-[#080808] text-white selection:bg-[#b79b71] selection:text-black">

            {/* Header */}
            <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 pt-10 pb-5 md:px-12">

                <Link
                    href="/activity"
                    className="font-Red-Hat-Display text-xs tracking-[0.18em] text-white/55 transition hover:text-white"
                >
                    ← ALL ACTIVITIES
                </Link>

            </header>

            <section className="mx-auto flex min-h-[80vh] w-full max-w-7xl flex-col items-center px-5 pb-20 pt-10 md:px-12">

                <AnimatePresence mode="wait">

                    {/* UPLOAD SCREEN */}
                    {stage === "upload" && (
                        <motion.div
                            key="upload"
                            initial={{ opacity: 0, y: 18 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -12 }}
                            transition={{ duration: 0.4 }}
                            className="flex w-full max-w-xl flex-col items-center text-center"
                        >

                            <h1 className="text-4xl font-medium tracking-tight md:text-5xl">
                                Vinyl Record
                            </h1>

                            <p className="mt-4 max-w-sm text-sm leading-7 text-white/40">
                                Turn your favourite photograph into a rotating vinyl-inspired artwork.
                            </p>

                            {/* Upload area */}
                            <div
                                onClick={() => fileInputRef.current?.click()}
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    handleUpload(e.dataTransfer.files?.[0]);
                                }}
                                className="group relative mt-12 flex min-h-[280px] w-full cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-white/15 bg-white/[0.025] p-6 transition hover:border-[#b79b71]/60 hover:bg-white/[0.045]"
                            >

                                {imageUrl ? (
                                    <>
                                        <img
                                            src={imageUrl}
                                            alt="Uploaded preview"
                                            className="h-44 w-44 rounded-xl object-cover shadow-2xl"
                                        />

                                        <p className="mt-5 text-sm text-white/80">
                                            Image uploaded successfully
                                        </p>

                                        <p className="mt-2 text-xs text-white/35">
                                            Click to change image
                                        </p>
                                    </>
                                ) : (
                                    <>
                                        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-white/[0.06] text-2xl text-[#c6aa7d] transition group-hover:scale-110">
                                            <FiUploadCloud />
                                        </div>

                                        <p className="text-sm font-medium text-white/80">
                                            Upload your photograph
                                        </p>

                                        <p className="mt-2 text-xs text-white/35">
                                            Click or drag and drop your image here
                                        </p>

                                        <p className="mt-5 text-[10px] tracking-widest text-white/25 uppercase">
                                            JPG · PNG · WEBP · MAX 15 MB
                                        </p>
                                    </>
                                )}

                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => handleUpload(e.target.files?.[0])}
                                />

                            </div>

                            {error && (
                                <p className="mt-4 text-xs text-red-400">{error}</p>
                            )}

                            <motion.button
                                whileHover={{ scale: 1.025 }}
                                whileTap={{ scale: 0.97 }}
                                disabled={!imageUrl}
                                onClick={createRecord}
                                className="mt-7 flex w-full items-center justify-center gap-3 rounded-full bg-[#c1a47a] px-8 py-4 text-sm font-medium text-black transition hover:bg-[#d2b58a] disabled:cursor-not-allowed disabled:opacity-30"
                            >
                                Create Record
                            </motion.button>

                        </motion.div>
                    )}

                    {/* LOADING SCREEN */}
                    {stage === "loading" && (
                        <motion.div
                            key="loading"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 z-50 flex items-center justify-center bg-[#080808]/90 px-6 backdrop-blur-xl"
                        >

                            <div className="flex flex-col items-center">

                                <div className="relative flex h-32 w-32 items-center justify-center">

                                    <motion.div
                                        animate={{ rotate: 360 }}
                                        transition={{
                                            repeat: Infinity,
                                            duration: 2.5,
                                            ease: "linear",
                                        }}
                                        className="absolute inset-0 rounded-full border border-[#b79b71]/20 border-t-[#c1a47a]"
                                    />

                                    <motion.div
                                        animate={{ rotate: -360 }}
                                        transition={{
                                            repeat: Infinity,
                                            duration: 4,
                                            ease: "linear",
                                        }}
                                        className="absolute inset-3 rounded-full border border-white/10 border-b-white/50"
                                    />

                                    <FiImage className="text-3xl text-[#c1a47a]" />

                                </div>

                                <h2 className="mt-9 text-xl font-medium">
                                    Creating your record
                                </h2>

                                <p className="mt-3 text-xs tracking-wide text-white/40">
                                    Preparing your artwork...
                                </p>

                                <motion.div
                                    initial={{ width: "0%" }}
                                    animate={{ width: "100%" }}
                                    transition={{ duration: 1.5, ease: "easeInOut" }}
                                    className="mt-7 h-[2px] w-48 overflow-hidden bg-[#c1a47a]"
                                />

                            </div>

                        </motion.div>
                    )}

                    {/* PREVIEW SCREEN */}
                    {stage === "preview" && (
                        <motion.div
                            key="preview"
                            initial={{ opacity: 0, y: 15 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.45 }}
                            className="flex w-full flex-col items-center"
                        >

                            <div className="mb-8 flex w-full max-w-4xl items-center justify-between">

                                <div>
                                    <h1 className="text-2xl font-medium md:text-3xl">
                                        Your Vinyl Record
                                    </h1>

                                    <p className="mt-2 text-xs text-white/35">
                                        Choose a format and customize your artwork.
                                    </p>
                                </div>

                                <button
                                    onClick={reset}
                                    className="flex items-center gap-2 rounded-full border border-white/10 px-4 py-2.5 text-xs text-white/55 transition hover:border-white/30 hover:text-white"
                                >
                                    <FiRefreshCw />
                                    <span>Change image</span>
                                </button>

                            </div>

                            {/* Canvas preview */}
                            <div className="flex w-full max-w-4xl items-center justify-center overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0c0c0c] p-3 md:p-8">

                                <canvas
                                    ref={canvasRef}
                                    width={selectedFormat.width}
                                    height={selectedFormat.height}
                                    className="block max-h-[65vh] w-auto max-w-full rounded-lg object-contain"
                                    style={{
                                        aspectRatio: `${selectedFormat.width} / ${selectedFormat.height}`,
                                    }}
                                />

                            </div>

                            {/* Ratio selector */}
                            <div className="mt-9 flex w-full max-w-md flex-col items-center">

                                <p className="mb-4 text-[10px] tracking-[0.2em] text-white/35 uppercase">
                                    Select format
                                </p>

                                <div className="grid w-full grid-cols-3 gap-3">

                                    {FORMATS.map((format) => (
                                        <button
                                            key={format.label}
                                            onClick={() => setRatio(format.label)}
                                            className={`flex flex-col items-center gap-3 rounded-xl border px-3 py-4 transition ${
                                                ratio === format.label
                                                    ? "border-[#c1a47a] bg-[#c1a47a]/10 text-[#c1a47a]"
                                                    : "border-white/10 bg-white/[0.025] text-white/45 hover:border-white/25"
                                            }`}
                                        >

                                            <div
                                                className={`border rounded-[3px] ${
                                                    ratio === format.label
                                                        ? "border-[#c1a47a]"
                                                        : "border-white/40"
                                                }`}
                                                style={{
                                                    width:
                                                        format.label === "1:1"
                                                            ? 23
                                                            : format.label === "9:16"
                                                                ? 15
                                                                : 29,
                                                    height:
                                                        format.label === "1:1"
                                                            ? 23
                                                            : format.label === "9:16"
                                                                ? 27
                                                                : 17,
                                                }}
                                            />

                                            <span className="text-xs font-medium">
                                                {format.label}
                                            </span>

                                            {ratio === format.label && (
                                                <FiCheck className="text-xs" />
                                            )}

                                        </button>
                                    ))}

                                </div>

                            </div>

                            {/* Background customization */}
                            <div className="mt-10 w-full max-w-md">

                                <div className="mb-4 flex items-center justify-between">
                                    <p className="text-[10px] tracking-[0.2em] text-white/40 uppercase">
                                        Background
                                    </p>

                                    <span className="text-xs text-white/40">
                                        {BACKGROUNDS.find((c) => c.value === background)?.name}
                                    </span>
                                </div>

                                <div className="grid grid-cols-7 gap-3">

                                    {BACKGROUNDS.map((color) => (
                                        <button
                                            key={color.name}
                                            title={color.name}
                                            aria-label={`${color.name} background`}
                                            onClick={() => setBackground(color.value)}
                                            className={`relative flex aspect-square items-center justify-center rounded-full border transition hover:scale-110 ${
                                                background === color.value
                                                    ? "border-white"
                                                    : "border-white/15"
                                            }`}
                                            style={{ backgroundColor: color.value }}
                                        >
                                            {background === color.value && (
                                                <FiCheck
                                                    className="text-sm"
                                                    color={
                                                        color.name === "White" || color.name === "Yellow"
                                                            ? "#111"
                                                            : "#fff"
                                                    }
                                                />
                                            )}
                                        </button>
                                    ))}

                                </div>

                            </div>

                            {/* Particle customization */}
                            <div className="mt-8 w-full max-w-md">

                                <div className="mb-4 flex items-center justify-between">
                                    <p className="text-[10px] tracking-[0.2em] text-white/40 uppercase">
                                        Particle Color
                                    </p>

                                    <span className="text-xs text-white/40">
                                        {PARTICLES.find((c) => c.value === particleColor)?.name}
                                    </span>
                                </div>

                                <div className="grid grid-cols-7 gap-3">

                                    {PARTICLES.map((color) => (
                                        <button
                                            key={color.name}
                                            title={color.name}
                                            aria-label={`${color.name} particles`}
                                            onClick={() => setParticleColor(color.value)}
                                            className={`relative flex aspect-square items-center justify-center rounded-full border transition hover:scale-110 ${
                                                particleColor === color.value
                                                    ? "border-white"
                                                    : "border-white/15"
                                            }`}
                                            style={{ backgroundColor: color.value }}
                                        >
                                            {particleColor === color.value && (
                                                <FiCheck
                                                    className="text-sm"
                                                    color={color.name === "White" || color.name === "Yellow" ? "#111" : "#fff"}
                                                />
                                            )}
                                        </button>
                                    ))}

                                </div>

                            </div>

                            {/* Download buttons */}
                            <div className="mt-9 grid w-full max-w-md grid-cols-2 gap-3">

                                <button
                                    disabled={exporting}
                                    onClick={downloadPNG}
                                    className="flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 py-4 text-xs font-medium text-white transition hover:bg-white/10 disabled:opacity-40"
                                >
                                    {exporting && exportType === "png" ? (
                                        <FiRefreshCw className="animate-spin" />
                                    ) : (
                                        <FiImage />
                                    )}

                                    Download PNG
                                </button>

                                <button
                                    disabled={exporting}
                                    onClick={downloadVideo}
                                    className="flex items-center justify-center gap-2 rounded-full bg-[#c1a47a] px-5 py-4 text-xs font-medium text-black transition hover:bg-[#d2b58a] disabled:opacity-40"
                                >
                                    {exporting && exportType === "video" ? (
                                        <FiRefreshCw className="animate-spin" />
                                    ) : (
                                        <FiVideo />
                                    )}

                                    {exporting && exportType === "video"
                                        ? "Recording..."
                                        : "Download Video"}
                                </button>

                            </div>

                            <p className="mt-5 text-center text-[10px] leading-6 text-white/25">
                                Video exports are 8-second rotating WebM loops.
                                <br />
                                Add your favourite music using your preferred video editor.
                            </p>

                            {error && (
                                <p className="mt-4 text-xs text-red-400">{error}</p>
                            )}

                        </motion.div>
                    )}

                </AnimatePresence>

            </section>

            {/* Export progress overlay */}
            <AnimatePresence>
                {exporting && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 px-6 backdrop-blur-md"
                    >
                        <div className="flex flex-col items-center rounded-2xl border border-white/10 bg-[#111] px-10 py-9">

                            <motion.div
                                animate={{ rotate: 360 }}
                                transition={{
                                    repeat: Infinity,
                                    duration: 1.5,
                                    ease: "linear",
                                }}
                                className="mb-5 text-3xl text-[#c1a47a]"
                            >
                                <FiRefreshCw />
                            </motion.div>

                            <p className="text-sm font-medium">
                                {exportType === "video"
                                    ? "Recording your vinyl..."
                                    : "Preparing your image..."}
                            </p>

                            <p className="mt-2 text-xs text-white/35">
                                Please wait a moment
                            </p>

                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

        </main>
    );
}
