
"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    FiDownload,
    FiHeart,
    FiMapPin,
    FiCalendar,
    FiClock,
    FiUser,
    FiMessageSquare,
    FiStar,
    FiCheck,
    FiChevronDown,
    FiChevronLeft,
    FiChevronRight,
} from "react-icons/fi";
import Link from "next/link";

type Ratio = "1:1" | "9:16" | "16:9";

type DatePlan = {
    yourName: string;
    partnerName: string;
    location: string;
    date: string;
    time: string;
    vibe: string;
    message: string;
};

const initialPlan: DatePlan = {
    yourName: "",
    partnerName: "",
    location: "",
    date: "",
    time: "",
    vibe: "",
    message: "",
};

const ratios: { label: Ratio; width: number; height: number }[] = [
    { label: "1:1", width: 1200, height: 1200 },
    { label: "9:16", width: 1080, height: 1920 },
    { label: "16:9", width: 1920, height: 1080 },
];

const vibes = [
    "Dinner Date",
    "Coffee Date",
    "Movie Night",
    "Adventure",
    "Beach Date",
    "Road Trip",
    "Surprise Date",
    "Something Different",
];

const timeOptions = Array.from({ length: 96 }, (_, index) => {
    const totalMinutes = index * 15;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    const period = hours < 12 ? "AM" : "PM";
    const displayHour = hours % 12 || 12;

    return `${displayHour}:${String(minutes).padStart(2, "0")} ${period}`;
});

const colors = {
    background: "#090909",
    lime: "#D7FF36",
    pink: "#FF45AD",
    purple: "#C8ACFF",
    orange: "#FF671F",
    white: "#F7F5EF",
};

function roundedRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    color: string
) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
}

function drawText(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    size: number,
    color: string,
    weight = 700,
    align: CanvasTextAlign = "left"
) {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px Arial, sans-serif`;
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
}

function fitText(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    maxWidth: number,
    size: number,
    color: string,
    weight = 700
) {
    let currentSize = size;

    ctx.font = `${weight} ${currentSize}px Arial, sans-serif`;

    while (
        ctx.measureText(text).width > maxWidth &&
        currentSize > 12
    ) {
        currentSize -= 1;
        ctx.font = `${weight} ${currentSize}px Arial, sans-serif`;
    }

    drawText(ctx, text, x, y, currentSize, color, weight);
}

function wrapText(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    maxWidth: number,
    lineHeight: number,
    maxLines = 4
) {
    if (!text) return;

    const words = text.split(/\s+/);
    const lines: string[] = [];
    let line = "";

    for (const word of words) {
        const testLine = line ? `${line} ${word}` : word;

        if (ctx.measureText(testLine).width <= maxWidth) {
            line = testLine;
        } else {
            if (line) {
                lines.push(line);
                line = word;
            } else {
                lines.push(word);
                line = "";
            }
        }
    }

    if (line) lines.push(line);

    lines.slice(0, maxLines).forEach((textLine, index) => {
        ctx.fillText(textLine, x, y + index * lineHeight);
    });
}

function drawFittedParagraph(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    maxWidth: number,
    maxHeight: number,
    preferredSize: number,
    minSize: number,
    color: string,
    weight = 500
) {
    if (!text.trim()) return;

    const words = text.trim().split(/\s+/);

    for (let size = preferredSize; size >= minSize; size--) {
        ctx.font = `${weight} ${size}px Arial, sans-serif`;

        const lines: string[] = [];
        let line = "";

        for (const word of words) {
            const testLine = line ? `${line} ${word}` : word;

            if (ctx.measureText(testLine).width <= maxWidth) {
                line = testLine;
                continue;
            }

            if (line) {
                lines.push(line);
                line = "";
            }

            if (ctx.measureText(word).width <= maxWidth) {
                line = word;
            } else {
                let remaining = word;

                while (remaining.length > 0) {
                    let fittingPart = "";

                    for (const character of remaining) {
                        const candidate = fittingPart + character;

                        if (ctx.measureText(candidate).width > maxWidth) {
                            break;
                        }

                        fittingPart = candidate;
                    }

                    if (!fittingPart) {
                        fittingPart = remaining[0];
                    }

                    if (fittingPart.length < remaining.length) {
                        lines.push(fittingPart);
                        remaining = remaining.slice(fittingPart.length);
                    } else {
                        line = fittingPart;
                        remaining = "";
                    }
                }
            }
        }

        if (line) lines.push(line);

        const lineHeight = size * 1.28;
        const totalHeight = lines.length * lineHeight;

        if (totalHeight <= maxHeight) {
            ctx.fillStyle = color;
            ctx.textAlign = "left";
            ctx.font = `${weight} ${size}px Arial, sans-serif`;

            lines.forEach((textLine, index) => {
                ctx.fillText(
                    textLine,
                    x,
                    y + size + index * lineHeight
                );
            });

            return;
        }
    }
}

function drawStar(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    color: string
) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();

    for (let i = 0; i < 8; i++) {
        const angle = (Math.PI / 4) * i - Math.PI / 2;
        const radius = i % 2 === 0 ? size : size * 0.25;
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;

        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }

    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function formatDate(dateString: string) {
    if (!dateString) return "DATE TO BE DECIDED";

    const [year, month, day] = dateString.split("-").map(Number);

    return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
}

function drawPoster(
    canvas: HTMLCanvasElement,
    plan: DatePlan,
    ratio: Ratio
) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dimensions = ratios.find((r) => r.label === ratio)!;

    const W = dimensions.width;
    const H = dimensions.height;

    canvas.width = W;
    canvas.height = H;

    ctx.fillStyle = colors.background;
    ctx.fillRect(0, 0, W, H);

    const scale = W / 1000;

    ctx.save();
    ctx.scale(scale, scale);

    const pad = 42;
    const innerW = 1000 - pad * 2;

    const couple = `${plan.yourName.trim()} + ${plan.partnerName.trim()}`;
    const dateText = formatDate(plan.date);
    const timeText = plan.time;
    const location = plan.location.trim();

    const isPortrait = ratio === "9:16";
    const isLandscape = ratio === "16:9";

    drawStar(ctx, 925, 65, 23, colors.pink);
    drawStar(ctx, 75, H / scale - 70, 17, colors.lime);

    // LANDSCAPE
    if (isLandscape) {
        // Decorative lines
        roundedRect(ctx, pad, 90, 120, 5, 3, colors.pink);
        roundedRect(ctx, pad + 130, 90, 70, 5, 3, colors.lime);

        // Left column: heading and couple
        drawText(ctx, "A DATE TO", pad, 185, 54, colors.white, 900);
        drawText(ctx, "REMEMBER.", pad, 247, 54, colors.lime, 900);

        fitText(ctx, couple, pad, 292, 420, 24, colors.white, 700);

        // Right column: destination
        const rx = 535;
        const rw = 423;

        roundedRect(ctx, rx, 120, rw, 160, 24, colors.pink);
        drawText(ctx, "THE DESTINATION", rx + 28, 158, 15, "#171017", 700);
        drawText(ctx, "LOCATION", rx + 28, 211, 36, "#090909", 900);

        ctx.font = "600 21px Arial, sans-serif";
        wrapText(ctx, location, rx + 28, 253, rw - 56, 25, 1);

        // Date and time cards
        const cardY = 300;
        const cardH = 120;

        roundedRect(ctx, rx, cardY, 202, cardH, 22, colors.lime);
        drawText(ctx, "DATE", rx + 22, cardY + 34, 14, "#090909", 700);

        ctx.font = "800 23px Arial, sans-serif";
        wrapText(ctx, dateText, rx + 22, cardY + 77, 158, 27, 2);

        roundedRect(ctx, rx + 218, cardY, 205, cardH, 22, colors.purple);
        drawText(ctx, "TIME", rx + 240, cardY + 34, 14, "#090909", 700);

        fitText(
            ctx,
            timeText,
            rx + 240,
            cardY + 78,
            160,
            24,
            "#090909",
            800
        );

        // Vibe card: separated from couple and note
        roundedRect(ctx, pad, 325, 430, 95, 18, colors.orange);
        drawText(ctx, "THE VIBE", pad + 22, 357, 14, "#090909", 700);

        fitText(
            ctx,
            plan.vibe.toUpperCase(),
            pad + 22,
            395,
            386,
            25,
            "#090909",
            900
        );

        // Note card: full width, below all other cards
        roundedRect(ctx, pad, 440, innerW, 110, 18, "#202020");
        drawText(ctx, "A LITTLE NOTE", pad + 25, 470, 14, colors.lime, 700);

        drawFittedParagraph(
            ctx,
            plan.message,
            pad + 25,
            480,
            innerW - 50,
            55,
            19,
            12,
            colors.white
        );
    }

    // PORTRAIT
    else if (isPortrait) {
        roundedRect(ctx, pad, 105, 130, 5, 3, colors.pink);
        roundedRect(ctx, pad + 140, 105, 75, 5, 3, colors.lime);

        drawText(ctx, "A DATE", pad, 220, 112, colors.white, 900);
        drawText(ctx, "TO REMEMBER.", pad, 340, 91, colors.lime, 900);

        fitText(ctx, couple, pad, 405, innerW, 30, colors.white, 700);

        roundedRect(ctx, pad, 465, innerW, 300, 32, colors.pink);
        drawText(ctx, "THE DESTINATION", pad + 32, 525, 20, "#090909", 700);

        ctx.font = "900 65px Arial, sans-serif";
        wrapText(ctx, location, pad + 32, 615, innerW - 64, 75, 2);

        roundedRect(ctx, pad, 795, 438, 240, 28, colors.lime);
        drawText(ctx, "DATE", pad + 28, 850, 19, "#090909", 700);

        ctx.font = "900 36px Arial, sans-serif";
        wrapText(ctx, dateText, pad + 28, 925, 375, 43, 2);

        roundedRect(ctx, pad + 460, 795, 458, 240, 28, colors.purple);
        drawText(ctx, "TIME", pad + 490, 850, 19, "#090909", 700);

        fitText(
            ctx,
            timeText,
            pad + 490,
            925,
            395,
            38,
            "#090909",
            900
        );

        roundedRect(ctx, pad, 1065, innerW, 190, 28, colors.orange);
        drawText(ctx, "THE VIBE", pad + 30, 1120, 19, "#090909", 700);

        fitText(
            ctx,
            plan.vibe.toUpperCase(),
            pad + 30,
            1195,
            innerW - 60,
            48,
            "#090909",
            900
        );

        roundedRect(ctx, pad, 1285, innerW, 270, 28, "#242424");
        drawText(ctx, "A LITTLE NOTE", pad + 30, 1345, 19, colors.lime, 700);

        drawFittedParagraph(
            ctx,
            plan.message,
            pad + 30,
            1365,
            innerW - 60,
            145,
            29,
            17,
            colors.white
        );

        drawStar(ctx, 900, 1640, 40, colors.pink);
    }

    // SQUARE
    else {
        roundedRect(ctx, pad, 105, 130, 5, 3, colors.pink);
        roundedRect(ctx, pad + 140, 105, 75, 5, 3, colors.lime);

        drawText(ctx, "A DATE TO", pad, 165, 85, colors.white, 900);
        drawText(ctx, "REMEMBER.", pad, 255, 85, colors.lime, 900);

        fitText(ctx, couple, pad, 305, innerW, 24, colors.white, 700);

        roundedRect(ctx, pad, 345, innerW, 145, 24, colors.pink);
        drawText(ctx, "THE DESTINATION", pad + 25, 385, 15, "#090909", 700);

        ctx.font = "900 43px Arial, sans-serif";
        wrapText(ctx, location, pad + 25, 445, innerW - 50, 48, 2);

        const gap = 16;
        const cardW = (innerW - gap) / 2;

        roundedRect(ctx, pad, 510, cardW, 130, 20, colors.lime);
        drawText(ctx, "DATE", pad + 22, 545, 15, "#090909", 700);

        ctx.font = "900 25px Arial, sans-serif";
        wrapText(ctx, dateText, pad + 22, 600, cardW - 44, 30, 2);

        roundedRect(
            ctx,
            pad + cardW + gap,
            510,
            cardW,
            130,
            20,
            colors.purple
        );

        drawText(
            ctx,
            "TIME",
            pad + cardW + gap + 22,
            545,
            15,
            "#090909",
            700
        );

        fitText(
            ctx,
            timeText,
            pad + cardW + gap + 22,
            605,
            cardW - 44,
            28,
            "#090909",
            900
        );

        roundedRect(ctx, pad, 660, cardW, 110, 20, colors.orange);
        drawText(ctx, "THE VIBE", pad + 22, 695, 15, "#090909", 700);

        fitText(
            ctx,
            plan.vibe.toUpperCase(),
            pad + 22,
            745,
            cardW - 44,
            27,
            "#090909",
            900
        );

        roundedRect(ctx, pad, 790, innerW, 145, 20, "#222222");
        drawText(ctx, "A LITTLE NOTE", pad + 22, 827, 15, colors.lime, 700);

        drawFittedParagraph(
            ctx,
            plan.message,
            pad + 22,
            838,
            innerW - 44,
            80,
            20,
            13,
            colors.white
        );
    }

    ctx.restore();
}

export default function PlanMyDatePage() {
    const [plan, setPlan] = useState<DatePlan>(initialPlan);
    const [ratio, setRatio] = useState<Ratio>("1:1");
    const [generated, setGenerated] = useState(false);

    const [vibeOpen, setVibeOpen] = useState(false);
    const [dateOpen, setDateOpen] = useState(false);
    const [timeOpen, setTimeOpen] = useState(false);

    const [calendarMonth, setCalendarMonth] = useState(() => {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth(), 1);
    });

    const canvasRef = useRef<HTMLCanvasElement>(null);

    const updateField = (field: keyof DatePlan, value: string) => {
        setPlan((prev) => ({
            ...prev,
            [field]: value,
        }));

        setGenerated(false);
    };

    const allFieldsFilled = Object.values(plan).every(
        (value) => typeof value === "string" && value.trim().length > 0
    );

    useEffect(() => {
        if (generated && allFieldsFilled && canvasRef.current) {
            drawPoster(canvasRef.current, plan, ratio);
        }
    }, [plan, ratio, generated, allFieldsFilled]);

    const handleGenerate = () => {
        if (!allFieldsFilled) {
            setGenerated(false);
            return;
        }

        setGenerated(true);
    };

    const handleDownload = () => {
        if (!canvasRef.current || !generated || !allFieldsFilled) return;

        const link = document.createElement("a");

        link.download = `our-date-${ratio.replace(":", "x")}.png`;
        link.href = canvasRef.current.toDataURL("image/png");

        link.click();
    };

    const selectDate = (day: number) => {
        const year = calendarMonth.getFullYear();
        const month = calendarMonth.getMonth() + 1;

        const dateString = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

        updateField("date", dateString);
        setDateOpen(false);
    };

    const changeMonth = (amount: number) => {
        setCalendarMonth((prev) =>
            new Date(
                prev.getFullYear(),
                prev.getMonth() + amount,
                1
            )
        );
    };

    const selectedDate = plan.date
        ? new Date(`${plan.date}T00:00:00`)
        : null;

    const monthName = calendarMonth.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
    });

    const firstDay = new Date(
        calendarMonth.getFullYear(),
        calendarMonth.getMonth(),
        1
    ).getDay();

    const daysInMonth = new Date(
        calendarMonth.getFullYear(),
        calendarMonth.getMonth() + 1,
        0
    ).getDate();

    const calendarCells = [
        ...Array.from({ length: firstDay }, () => null),
        ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
    ];

    const inputClass =
        "w-full rounded-xl border border-white/10 bg-[#171717] px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-[#D7FF36]/70";

    const labelClass =
        "mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-white/60";

    const dropdownButtonClass =
        "flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#171717] px-4 py-3.5 text-left text-sm text-white outline-none transition hover:border-[#D7FF36]/50 focus:border-[#D7FF36]/70";

    return (
        <main className="min-h-screen overflow-hidden bg-[#090909] px-4 py-6 text-white sm:px-6 lg:px-10 lg:py-8">
            <div className="mx-auto max-w-[1500px]">

                {/* HEADER */}
                <div className="mb-10 mt-4 flex items-center justify-between">
                    <Link
                        href="/activity"
                        className="font-Red-Hat-Display text-xs tracking-[0.18em] text-white/55 transition hover:text-white"
                    >
                        ← ALL ACTIVITIES
                    </Link>
                </div>

                {/* TITLE */}
                <div className="mb-8">
                    <h1 className="text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl">
                        Plan my <span className="text-[#D7FF36]">date.</span>
                    </h1>
                </div>

                {/* MAIN LAYOUT */}
                <div className="grid items-start gap-6 lg:grid-cols-[0.85fr_1.15fr] xl:gap-10">

                    {/* FORM */}
                    <motion.section
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4 }}
                        className="rounded-[26px] border border-white/10 bg-[#111111] p-5 sm:p-7"
                    >
                        <div className="mb-7 flex items-center justify-between">
                            <h2 className="text-lg font-bold">
                                Your date details
                            </h2>

                            <FiStar className="text-[#D7FF36]" size={19} />
                        </div>

                        <div className="space-y-5">

                            {/* YOUR NAME */}
                            <div>
                                <label className={labelClass}>
                                    Your name
                                </label>

                                <div className="relative">
                                    <FiUser className="absolute left-4 top-1/2 -translate-y-1/2 text-white/35" />

                                    <input
                                        required
                                        className={`${inputClass} pl-11`}
                                        placeholder="Your name"
                                        value={plan.yourName}
                                        onChange={(e) =>
                                            updateField("yourName", e.target.value)
                                        }
                                    />
                                </div>
                            </div>

                            {/* PARTNER NAME */}
                            <div>
                                <label className={labelClass}>
                                    Partner's name
                                </label>

                                <div className="relative">
                                    <FiHeart className="absolute left-4 top-1/2 -translate-y-1/2 text-[#FF45AD]" />

                                    <input
                                        required
                                        className={`${inputClass} pl-11`}
                                        placeholder="Enter their name"
                                        value={plan.partnerName}
                                        onChange={(e) =>
                                            updateField("partnerName", e.target.value)
                                        }
                                    />
                                </div>
                            </div>

                            {/* LOCATION */}
                            <div>
                                <label className={labelClass}>
                                    Date location
                                </label>

                                <div className="relative">
                                    <FiMapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-white/35" />

                                    <input
                                        required
                                        className={`${inputClass} pl-11`}
                                        placeholder="Where are you going?"
                                        value={plan.location}
                                        onChange={(e) =>
                                            updateField("location", e.target.value)
                                        }
                                    />
                                </div>
                            </div>

                            {/* DATE AND TIME */}
                            <div className="grid grid-cols-2 gap-3">

                                {/* DATE PICKER */}
                                <div className="relative">
                                    <label className={labelClass}>
                                        Date
                                    </label>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setDateOpen(!dateOpen);
                                            setTimeOpen(false);
                                            setVibeOpen(false);
                                        }}
                                        className={dropdownButtonClass}
                                    >
                                        <span className="flex min-w-0 items-center gap-2">
                                            <FiCalendar className="shrink-0 text-white/40" />

                                            <span className="truncate">
                                                {selectedDate
                                                    ? selectedDate.toLocaleDateString("en-IN", {
                                                        day: "2-digit",
                                                        month: "short",
                                                        year: "numeric",
                                                    })
                                                    : "Select date"}
                                            </span>
                                        </span>

                                        <motion.span animate={{ rotate: dateOpen ? 180 : 0 }}>
                                            <FiChevronDown />
                                        </motion.span>
                                    </button>

                                    <AnimatePresence>
                                        {dateOpen && (
                                            <motion.div
                                                initial={{ opacity: 0, y: 10, scale: 0.97 }}
                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                exit={{ opacity: 0, y: 10, scale: 0.97 }}
                                                transition={{ duration: 0.2 }}
                                                className="absolute left-0 top-full z-50 mt-2 w-[min(320px,calc(100vw-48px))] rounded-2xl border border-white/10 bg-[#171717] p-4 shadow-2xl"
                                            >
                                                <div className="mb-5 flex items-center justify-between">
                                                    <button
                                                        type="button"
                                                        onClick={() => changeMonth(-1)}
                                                        className="rounded-lg p-2 text-white/60 transition hover:bg-white/10 hover:text-white"
                                                    >
                                                        <FiChevronLeft />
                                                    </button>

                                                    <span className="text-sm font-bold">
                                                        {monthName}
                                                    </span>

                                                    <button
                                                        type="button"
                                                        onClick={() => changeMonth(1)}
                                                        className="rounded-lg p-2 text-white/60 transition hover:bg-white/10 hover:text-white"
                                                    >
                                                        <FiChevronRight />
                                                    </button>
                                                </div>

                                                <div className="mb-2 grid grid-cols-7 gap-1 text-center">
                                                    {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => (
                                                        <span
                                                            key={day}
                                                            className="py-2 text-[10px] font-semibold text-white/35"
                                                        >
                                                            {day}
                                                        </span>
                                                    ))}
                                                </div>

                                                <div className="grid grid-cols-7 gap-1">
                                                    {calendarCells.map((day, index) => {
                                                        if (day === null) {
                                                            return <div key={`empty-${index}`} />;
                                                        }

                                                        const isSelected =
                                                            selectedDate?.getFullYear() === calendarMonth.getFullYear() &&
                                                            selectedDate?.getMonth() === calendarMonth.getMonth() &&
                                                            selectedDate?.getDate() === day;

                                                        const isToday =
                                                            new Date().getFullYear() === calendarMonth.getFullYear() &&
                                                            new Date().getMonth() === calendarMonth.getMonth() &&
                                                            new Date().getDate() === day;

                                                        return (
                                                            <motion.button
                                                                key={day}
                                                                type="button"
                                                                whileTap={{ scale: 0.88 }}
                                                                onClick={() => selectDate(day)}
                                                                className={`aspect-square rounded-lg text-xs font-medium transition ${
                                                                    isSelected
                                                                        ? "bg-[#D7FF36] text-black"
                                                                        : isToday
                                                                            ? "border border-[#D7FF36]/60 text-[#D7FF36]"
                                                                            : "text-white/75 hover:bg-white/10"
                                                                }`}
                                                            >
                                                                {day}
                                                            </motion.button>
                                                        );
                                                    })}
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        updateField("date", "");
                                                        setDateOpen(false);
                                                    }}
                                                    className="mt-4 w-full border-t border-white/10 pt-3 text-xs text-white/40 transition hover:text-white"
                                                >
                                                    Clear date
                                                </button>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>

                                {/* TIME PICKER */}
                                <div className="relative">
                                    <label className={labelClass}>
                                        Time
                                    </label>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setTimeOpen(!timeOpen);
                                            setDateOpen(false);
                                            setVibeOpen(false);
                                        }}
                                        className={dropdownButtonClass}
                                    >
                                        <span className="flex min-w-0 items-center gap-2">
                                            <FiClock className="shrink-0 text-white/40" />

                                            <span className="truncate">
                                                {plan.time || "Select time"}
                                            </span>
                                        </span>

                                        <motion.span animate={{ rotate: timeOpen ? 180 : 0 }}>
                                            <FiChevronDown />
                                        </motion.span>
                                    </button>

                                    <AnimatePresence>
                                        {timeOpen && (
                                            <motion.div
                                                initial={{ opacity: 0, y: 10, scale: 0.97 }}
                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                exit={{ opacity: 0, y: 10, scale: 0.97 }}
                                                transition={{ duration: 0.2 }}
                                                className="absolute right-0 top-full z-50 mt-2 w-[min(240px,calc(100vw-48px))] overflow-hidden rounded-2xl border border-white/10 bg-[#171717] shadow-2xl"
                                            >
                                                <div className="border-b border-white/10 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-white/40">
                                                    Select a time
                                                </div>

                                                <div className="max-h-64 overflow-y-auto p-2 [scrollbar-width:thin] [scrollbar-color:#444_transparent]">
                                                    {timeOptions.map((time) => (
                                                        <button
                                                            type="button"
                                                            key={time}
                                                            onClick={() => {
                                                                updateField("time", time);
                                                                setTimeOpen(false);
                                                            }}
                                                            className={`w-full rounded-lg px-4 py-2.5 text-left text-sm transition ${
                                                                plan.time === time
                                                                    ? "bg-[#D7FF36] font-bold text-black"
                                                                    : "text-white/75 hover:bg-white/10 hover:text-white"
                                                            }`}
                                                        >
                                                            {time}
                                                        </button>
                                                    ))}
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            </div>

                            {/* VIBE DROPDOWN */}
                            <div className="relative">
                                <label className={labelClass}>
                                    Date vibe
                                </label>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setVibeOpen(!vibeOpen);
                                        setDateOpen(false);
                                        setTimeOpen(false);
                                    }}
                                    className={dropdownButtonClass}
                                >
                                    <span className={plan.vibe ? "text-white" : "text-white/30"}>
                                        {plan.vibe || "Choose your date vibe"}
                                    </span>

                                    <motion.span animate={{ rotate: vibeOpen ? 180 : 0 }}>
                                        <FiChevronDown />
                                    </motion.span>
                                </button>

                                <AnimatePresence>
                                    {vibeOpen && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 10, scale: 0.97 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: 10, scale: 0.97 }}
                                            transition={{ duration: 0.2 }}
                                            className="absolute left-0 right-0 top-full z-40 mt-2 max-h-48 overflow-y-auto rounded-2xl border border-white/10 bg-[#171717] p-2 shadow-2xl [scrollbar-width:thin] [scrollbar-color:#444_transparent]"
                                        >
                                            {vibes.map((vibe, index) => (
                                                <motion.button
                                                    key={vibe}
                                                    type="button"
                                                    initial={{ opacity: 0, x: -8 }}
                                                    animate={{ opacity: 1, x: 0 }}
                                                    transition={{ delay: index * 0.025 }}
                                                    onClick={() => {
                                                        updateField("vibe", vibe);
                                                        setVibeOpen(false);
                                                    }}
                                                    className={`flex w-full items-center justify-between rounded-xl px-4 py-2 text-left text-sm transition ${
                                                        plan.vibe === vibe
                                                            ? "bg-[#D7FF36] font-bold text-black"
                                                            : "text-white/75 hover:bg-white/10 hover:text-white"
                                                    }`}
                                                >
                                                    {vibe}

                                                    {plan.vibe === vibe && (
                                                        <FiCheck size={16} />
                                                    )}
                                                </motion.button>
                                            ))}
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            {/* MESSAGE */}
                            <div>
                                <label className={labelClass}>
                                    A little message
                                </label>

                                <div className="relative">
                                    <FiMessageSquare className="absolute left-4 top-4 text-white/35" />

                                    <textarea
                                        required
                                        rows={3}
                                        maxLength={100}
                                        className={`${inputClass} resize-none pl-11`}
                                        placeholder="Write something special..."
                                        value={plan.message}
                                        onChange={(e) =>
                                            updateField("message", e.target.value)
                                        }
                                    />
                                </div>

                                <div className="mt-1 text-right text-[10px] text-white/30">
                                    {plan.message.length}/100
                                </div>
                            </div>

                            {/* GENERATE */}
                            <motion.button
                                whileTap={{ scale: 0.98 }}
                                onClick={handleGenerate}
                                disabled={!allFieldsFilled}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D7FF36] px-5 py-4 text-sm font-black text-black transition hover:bg-[#c7f02c] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <FiStar size={17} />
                                Plan my date
                            </motion.button>
                        </div>
                    </motion.section>

                    {/* POSTER PREVIEW */}
                    <motion.section
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.1 }}
                        className="min-w-0 rounded-[26px] border border-white/10 bg-[#111111] p-5 sm:p-7"
                    >
                        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                            <h2 className="text-lg font-bold">
                                Your date wrapped
                            </h2>

                            <span className="rounded-full bg-white/5 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-white/50">
                                Live Preview
                            </span>
                        </div>

                        {/* RATIO SELECTOR */}
                        <div className="mb-5 flex items-center gap-2">
                            {ratios.map((item) => (
                                <button
                                    key={item.label}
                                    onClick={() => setRatio(item.label)}
                                    className={`rounded-lg border px-4 py-2.5 text-xs font-bold transition ${
                                        ratio === item.label
                                            ? "border-[#D7FF36] bg-[#D7FF36] text-black"
                                            : "border-white/10 bg-white/5 text-white/60 hover:border-white/30"
                                    }`}
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>

                        {/* CANVAS */}
                        <div className="flex min-h-[300px] items-center justify-center overflow-hidden rounded-2xl bg-[#080808] p-3 sm:p-5">
                            {generated && allFieldsFilled ? (
                                <canvas
                                    ref={canvasRef}
                                    className="h-auto max-h-[650px] w-full rounded-lg object-contain"
                                    style={{
                                        aspectRatio: ratio.replace(":", "/"),
                                    }}
                                />
                            ) : (
                                <div
                                    className="flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-[#0D0D0D] text-center"
                                    style={{
                                        aspectRatio: ratio.replace(":", "/"),
                                        maxHeight: 500,
                                    }}
                                >
                                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D7FF36] text-black">
                                        <FiHeart size={25} />
                                    </div>

                                    <p className="text-sm font-bold text-white/80">
                                        Your poster starts here.
                                    </p>

                                    <p className="mt-2 text-xs text-white/35">
                                        Fill in all the details to create it.
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* DOWNLOAD */}
                        <button
                            onClick={handleDownload}
                            disabled={!generated || !allFieldsFilled}
                            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-4 text-sm font-bold text-white transition hover:border-[#D7FF36]/50 hover:text-[#D7FF36] disabled:cursor-not-allowed disabled:opacity-30"
                        >
                            <FiDownload size={17} />
                            Download poster
                        </button>

                        {generated && allFieldsFilled && (
                            <div className="mt-3 flex items-center justify-center gap-2 text-[11px] text-[#D7FF36]">
                                <FiCheck size={13} />
                                Poster generated successfully
                            </div>
                        )}
                    </motion.section>
                </div>
            </div>
        </main>
    );
}
