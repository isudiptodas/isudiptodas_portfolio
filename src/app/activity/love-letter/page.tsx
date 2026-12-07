
"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
    FiArrowLeft, FiBold, FiItalic, FiUnderline, FiList,
    FiVolume2, FiVolumeX, FiHeart, FiLink, FiCopy, FiCheck,
    FiLoader, FiX, FiRefreshCw, FiChevronDown,
} from "react-icons/fi";
import Keyboard from "@/components/Keyboard";
import {
    createLetterThemeSeed,
    LETTER_THEMES,
    LetterThemeDecoration,
    type LetterThemeId,
} from "./LetterTheme";

const MAX_CHARACTERS = 500;

const PAGE_COLORS = [
    "#ffffff", "#F8D7DA", "#FCE1C3", "#E8D9FF",
    "#D8E9FF", "#D7F0E2", "#F6E7B5", "#F1D5E7",
];

const FONT_OPTIONS = [
    { label: "Lora", value: '"Lora", serif' },
    { label: "Cormorant Garamond", value: '"Cormorant Garamond", serif' },
    { label: "Playfair Display", value: '"Playfair Display", serif' },
    { label: "Merriweather", value: '"Merriweather", serif' },
    { label: "Caveat", value: '"Caveat", cursive' },
    { label: "Great Vibes", value: '"Great Vibes", cursive' },
    { label: "Poppins", value: '"Poppins", sans-serif' },
];

const TEXT_COLORS = [
    "#292524", "#171717", "#7f1d1d", "#9d174d",
    "#6b21a8", "#1e40af", "#166534",
];

const KEY_SOUND_SPRITES: Record<string, [number, number]> = {
    Escape: [2894, 113], F1: [3610, 98], F2: [4210, 90],
    F3: [4758, 90], F4: [5250, 100], F5: [5831, 105],
    F6: [6396, 105], F7: [6900, 105], F8: [7443, 111],
    F9: [7955, 91], F10: [8504, 105], F11: [9046, 94],
    F12: [9582, 96], Backquote: [12476, 100],
    Digit1: [12946, 96], Digit2: [13470, 95],
    Digit3: [13963, 100], Digit4: [14481, 102],
    Digit5: [14994, 94], Digit6: [15505, 109],
    Digit7: [15990, 97], Digit8: [16529, 92],
    Digit9: [17012, 103], Digit0: [17550, 87],
    Minus: [18052, 93], Equal: [18553, 89],
    Backspace: [19065, 110], Tab: [21734, 119],
    KeyQ: [22245, 95], KeyW: [22790, 89],
    KeyE: [23317, 83], KeyR: [23817, 92],
    KeyT: [24297, 92], KeyY: [24811, 93],
    KeyU: [25313, 95], KeyI: [25795, 91],
    KeyO: [26309, 84], KeyP: [26804, 83],
    BracketLeft: [27330, 85], BracketRight: [27883, 99],
    Backslash: [28393, 100], CapsLock: [31011, 126],
    KeyA: [31542, 85], KeyS: [32031, 88],
    KeyD: [32492, 85], KeyF: [32973, 87],
    KeyG: [33453, 94], KeyH: [33986, 93],
    KeyJ: [34425, 88], KeyK: [34932, 90],
    KeyL: [35410, 95], Semicolon: [35914, 95],
    Quote: [36428, 87], Enter: [36902, 117],
    ShiftLeft: [38136, 133], KeyZ: [38694, 80],
    KeyX: [39148, 76], KeyC: [39632, 95],
    KeyV: [40136, 94], KeyB: [40621, 107],
    KeyN: [41103, 90], KeyM: [41610, 93],
    Comma: [42110, 92], Period: [42594, 90],
    Slash: [43105, 95], ShiftRight: [43565, 137],
    Fn: [44251, 110], ControlLeft: [45327, 83],
    AltLeft: [45750, 82], MetaLeft: [46199, 100],
    Space: [51541, 144], MetaRight: [47929, 75],
    AltRight: [49329, 82], ArrowUp: [44251, 110],
    ArrowLeft: [49837, 88], ArrowDown: [50333, 90],
    ArrowRight: [50783, 111],
};

function getFontSize(length: number) {
    if (length < 120) return "19px";
    if (length < 250) return "17px";
    if (length < 380) return "15px";
    return "14px";
}

function toBase64(buffer: ArrayBuffer) {
    const bytes = new Uint8Array(buffer);
    let binary = "";

    for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
    }

    return btoa(binary);
}

async function encryptLetter(data: object) {
    const cryptoKey = await window.crypto.subtle.generateKey(
        { name: "AES-GCM", length: 256 },
        true,
        ["encrypt", "decrypt"],
    );

    const rawKey = await window.crypto.subtle.exportKey("raw", cryptoKey);
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(JSON.stringify(data));

    const encrypted = await window.crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        cryptoKey,
        encoded,
    );

    return {
        ciphertext: toBase64(encrypted),
        iv: toBase64(iv.buffer),
        key: toBase64(rawKey),
    };
}

/* Trim blank lines only at the beginning and end.
   All intentional spacing inside the letter remains untouched. */
function trimEdgeBlankLines(editor: HTMLElement) {
    const clone = editor.cloneNode(true) as HTMLElement;

    const isBlank = (node: Node) => {
        if (node.nodeType === Node.TEXT_NODE) {
            return !(node.textContent || "").trim();
        }

        if (node instanceof HTMLElement) {
            return !node.textContent?.trim() &&
                (["DIV", "P", "BR", "BLOCKQUOTE"].includes(node.tagName));
        }

        return false;
    };

    while (clone.firstChild && isBlank(clone.firstChild)) {
        clone.firstChild.remove();
    }

    while (clone.lastChild && isBlank(clone.lastChild)) {
        clone.lastChild.remove();
    }

    return {
        html: clone.innerHTML,
        text: clone.innerText.replace(/\r\n/g, "\n").replace(/\n$/, ""),
    };
}

export default function LoveLetterPage() {
    const editorRef = useRef<HTMLDivElement>(null);
    const fontDropdownRef = useRef<HTMLDivElement>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const audioBufferRef = useRef<AudioBuffer | null>(null);

    const [isDesktop, setIsDesktop] = useState(false);
    const [pageColor, setPageColor] = useState("#F8D7DA");
    const [textColor, setTextColor] = useState("#292524");
    const [fontFamily, setFontFamily] = useState('"Lora", serif');
    const [theme, setTheme] = useState<LetterThemeId>("hearts");
    const [themeSeed, setThemeSeed] = useState<number | null>(null);
    const [fontMenuOpen, setFontMenuOpen] = useState(false);
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [characterCount, setCharacterCount] = useState(0);
    const [activeFormats, setActiveFormats] = useState({
        bold: false,
        italic: false,
        underline: false,
        unorderedList: false,
    });
    const [isGenerating, setIsGenerating] = useState(false);
    const [generated, setGenerated] = useState(false);
    const [shareUrl, setShareUrl] = useState("");
    const [copied, setCopied] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        setThemeSeed(createLetterThemeSeed());
    }, []);

    useEffect(() => {
        const media = window.matchMedia("(min-width: 1024px)");
        const update = () => setIsDesktop(media.matches);
        update();
        media.addEventListener("change", update);
        return () => media.removeEventListener("change", update);
    }, []);

    useEffect(() => {
        if (!fontMenuOpen) return;

        const pointer = (event: PointerEvent) => {
            if (
                fontDropdownRef.current &&
                !fontDropdownRef.current.contains(event.target as Node)
            ) {
                setFontMenuOpen(false);
            }
        };

        const key = (event: KeyboardEvent) => {
            if (event.key === "Escape") setFontMenuOpen(false);
        };

        document.addEventListener("pointerdown", pointer);
        document.addEventListener("keydown", key);

        return () => {
            document.removeEventListener("pointerdown", pointer);
            document.removeEventListener("keydown", key);
        };
    }, [fontMenuOpen]);

    useEffect(() => {
        let cancelled = false;
        let context: AudioContext | null = null;

        const load = async () => {
            try {
                context = new AudioContext();
                audioContextRef.current = context;

                const response = await fetch("/sounds/sound.ogg");
                if (!response.ok) throw new Error("Unable to load typing sounds");

                const data = await response.arrayBuffer();
                if (cancelled) return;

                const decoded = await context.decodeAudioData(data);
                if (!cancelled) audioBufferRef.current = decoded;
            } catch (err) {
                console.error("Typing sound initialization failed:", err);
            }
        };

        void load();

        return () => {
            cancelled = true;
            audioBufferRef.current = null;
            audioContextRef.current = null;
            if (context && context.state !== "closed") {
                void context.close().catch(() => { });
            }
        };
    }, []);

    const playTypingSound = useCallback((keyCode: string) => {
        const context = audioContextRef.current;
        const buffer = audioBufferRef.current;
        const sprite = KEY_SOUND_SPRITES[keyCode];

        if (!context || !buffer || !sprite) return;

        const [start, duration] = sprite;

        const play = () => {
            const source = context.createBufferSource();
            source.buffer = buffer;
            source.connect(context.destination);
            source.start(0, start / 1000, duration / 1000);
        };

        if (context.state === "suspended") {
            void context.resume().then(play).catch(() => { });
        } else {
            play();
        }
    }, []);

    useEffect(() => {
        if (!soundEnabled) return;

        const handler = (event: KeyboardEvent) => {
            if (event.repeat) return;
            const target = event.target;
            if (!(target instanceof HTMLElement)) return;
            if (!target.closest('[contenteditable="true"]')) return;
            playTypingSound(event.code);
        };

        document.addEventListener("keydown", handler);
        return () => document.removeEventListener("keydown", handler);
    }, [soundEnabled, playTypingSound]);

    const getEditorText = () => {
        return (editorRef.current?.innerText || "")
            .replace(/\r\n/g, "\n")
            .replace(/\n$/, "");
    };

    const updateActiveFormats = useCallback(() => {
        const editor = editorRef.current;
        const selection = document.getSelection();

        if (!editor || !selection?.anchorNode || !editor.contains(selection.anchorNode)) {
            setActiveFormats({
                bold: false,
                italic: false,
                underline: false,
                unorderedList: false,
            });
            return;
        }

        setActiveFormats({
            bold: document.queryCommandState("bold"),
            italic: document.queryCommandState("italic"),
            underline: document.queryCommandState("underline"),
            unorderedList: document.queryCommandState("insertUnorderedList"),
        });
    }, []);

    useEffect(() => {
        document.addEventListener("selectionchange", updateActiveFormats);
        return () => document.removeEventListener("selectionchange", updateActiveFormats);
    }, [updateActiveFormats]);

    const updateEditor = useCallback(() => {
        setCharacterCount(getEditorText().length);
        updateActiveFormats();
    }, [updateActiveFormats]);

    const formatText = (command: string) => {
        editorRef.current?.focus();
        document.execCommand(command, false);
        updateEditor();
    };

    const changeTextColor = (color: string) => {
        setTextColor(color);
        editorRef.current?.focus();
        document.execCommand("foreColor", false, color);
        updateEditor();
    };

    const handlePaste = (event: React.ClipboardEvent<HTMLDivElement>) => {
        event.preventDefault();

        const editor = editorRef.current;
        if (!editor) return;

        const pasted = event.clipboardData.getData("text/plain");
        const remaining = MAX_CHARACTERS - getEditorText().length;

        if (remaining <= 0) return;

        document.execCommand("insertText", false, pasted.slice(0, remaining));
        updateEditor();
    };

    const generateLetter = async () => {
        const editor = editorRef.current;
        if (!editor) return;

        const snapshot = trimEdgeBlankLines(editor);

        if (!snapshot.text.trim()) {
            setError("Write something before generating your letter.");
            return;
        }

        if (getEditorText().length > MAX_CHARACTERS) {
            setError("Your letter cannot exceed 500 characters.");
            return;
        }

        setError("");
        setIsGenerating(true);

        try {
            const expiresAt = Date.now() + 24 * 60 * 60 * 1000;

            const encrypted = await encryptLetter({
                html: snapshot.html,
                text: snapshot.text,
                pageColor,
                textColor,
                fontFamily,
                theme,
                themeSeed: themeSeed ?? 1,
                fontSize: Number.parseInt(getFontSize(snapshot.text.length), 10),
                createdAt: Date.now(),
                expiresAt,
            });

            const response = await fetch("/api/love-letter", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ciphertext: encrypted.ciphertext,
                    iv: encrypted.iv,
                    expiresAt,
                }),
            });

            if (!response.ok) {
                throw new Error("Unable to save your letter. Please try again.");
            }

            const result = await response.json();
            if (!result.id) throw new Error("The server did not return a letter ID.");

            const url = new URL(
                `/activity/love-letter/${encodeURIComponent(result.id)}`,
                window.location.origin,
            );

            url.hash = encrypted.key;
            setShareUrl(url.toString());

            await new Promise((resolve) => setTimeout(resolve, 500));
            setIsGenerating(false);
            setGenerated(true);
        } catch (err) {
            setIsGenerating(false);
            setError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong. Please try again.",
            );
        }
    };

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(shareUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            setError("Unable to copy the link. Please copy it manually.");
        }
    };

    const resetLetter = () => {
        setGenerated(false);
        setShareUrl("");
        setCopied(false);
    };

    if (!isDesktop) {
        return (
            <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#11110f] px-6 text-white">
                <div className="pointer-events-none absolute inset-0">
                    <div className="absolute left-1/2 top-1/2 h-[400px] w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-pink-500/10 blur-[120px]" />
                    <div className="absolute bottom-0 right-0 h-64 w-64 rounded-full bg-purple-500/10 blur-[100px]" />
                </div>
                <Link href="/activity" className="absolute left-6 top-7 flex items-center gap-2 text-sm text-white/55 transition hover:text-white">
                    <FiArrowLeft /> All activities
                </Link>
                <motion.div
                    initial={{ opacity: 0, y: 25, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    className="relative z-10 mx-auto max-w-sm text-center"
                >
                    <h1 className="text-3xl font-medium tracking-tight">
                        Love letters deserve<br />a bigger canvas.
                    </h1>
                    <p className="mx-auto mt-5 max-w-[300px] text-sm leading-7 text-white/45">
                        Please open this experience on a laptop or a larger screen.
                        Your keyboard and writing space are waiting there.
                    </p>
                    <div className="mx-auto mt-9 flex w-fit items-center gap-3 rounded-full border border-white/10 bg-white/[0.05] px-5 py-3 text-xs text-white/55">
                        <span className="h-1.5 w-1.5 rounded-full bg-pink-300" />
                        Desktop experience required
                    </div>
                </motion.div>
            </main>
        );
    }

    return (
        <main className="relative min-h-screen overflow-hidden bg-[#11110f] text-white">
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
            <link
                href="https://fonts.googleapis.com/css2?family=Caveat:wght@400;500;600&family=Cormorant+Garamond:wght@400;500;600;700&family=Great+Vibes&family=Lora:wght@400;500;600;700&family=Merriweather:wght@400;700&family=Playfair+Display:wght@400;500;600;700&family=Poppins:wght@400;500;600&display=swap"
                rel="stylesheet"
            />

            <div className="pointer-events-none absolute inset-0">
                <div className="absolute -left-40 top-40 h-[500px] w-[500px] rounded-full bg-pink-500/[0.045] blur-[140px]" />
                <div className="absolute -right-40 bottom-0 h-[500px] w-[500px] rounded-full bg-purple-500/[0.04] blur-[140px]" />
            </div>

            <div className="relative z-10 mx-auto max-w-[1600px] px-7 py-7 xl:px-12">
                <header className="flex items-center justify-between border-b border-white/[0.08] pb-6">
                    <Link
                        href="/activity"
                        className="font-Red-Hat-Display text-xs tracking-[0.18em] text-white/55 transition hover:text-white"
                    >
                        ← ALL ACTIVITIES
                    </Link>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.3em] text-white/35">
                        Love Letter Studio
                    </div>
                    <div />
                </header>

                <div className="mb-8 mt-9">
                    <h1 className="text-3xl font-medium tracking-tight text-white">
                        Write a love letter<span className="text-pink-300">.</span>
                    </h1>
                </div>

                <div className="grid grid-cols-1 items-start gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(390px,0.85fr)] 2xl:gap-16">
                    <section className="min-w-0">
                        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                            <p className="text-[10px] text-white/35">Start typing on your physical keyboard</p>
                            <button
                                type="button"
                                onClick={() => setSoundEnabled((value) => !value)}
                                className={`flex items-center gap-2 rounded-full border px-3.5 py-2 text-[11px] transition ${soundEnabled
                                        ? "border-pink-300/20 bg-pink-300/[0.08] text-pink-200"
                                        : "border-white/10 bg-white/[0.04] text-white/40"
                                    }`}
                            >
                                {soundEnabled ? <FiVolume2 /> : <FiVolumeX />}
                                Typing sounds {soundEnabled ? "on" : "off"}
                            </button>
                        </div>

                        <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5">
                            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                                <div>
                                    <p className="mb-3 text-xs text-white/65">Paper color</p>
                                    <div className="flex flex-wrap items-center gap-2.5">
                                        {PAGE_COLORS.map((color) => (
                                            <button
                                                key={color}
                                                type="button"
                                                onClick={() => setPageColor(color)}
                                                aria-label={`Paper color ${color}`}
                                                className={`flex h-8 w-8 items-center justify-center rounded-full border transition ${pageColor === color ? "border-pink-300 scale-110" : "border-white/15 hover:scale-110"
                                                    }`}
                                                style={{ backgroundColor: color }}
                                            >
                                                {pageColor === color && <FiCheck className="text-xs text-black/60" />}
                                            </button>
                                        ))}
                                        <label className="relative h-8 w-8 cursor-pointer overflow-hidden rounded-full border border-white/20" title="Custom paper color">
                                            <input type="color" value={pageColor} onChange={(event) => setPageColor(event.target.value)} className="absolute -left-2 -top-2 h-12 w-12 cursor-pointer" />
                                        </label>
                                    </div>
                                </div>

                                <div>
                                    <p className="mb-3 text-xs text-white/65">Text color</p>
                                    <div className="flex flex-wrap items-center gap-2.5">
                                        {TEXT_COLORS.map((color) => (
                                            <button
                                                key={color}
                                                type="button"
                                                onClick={() => changeTextColor(color)}
                                                aria-label={`Text color ${color}`}
                                                className={`flex h-8 w-8 items-center justify-center rounded-full border transition ${textColor === color ? "border-pink-300 scale-110" : "border-white/15 hover:scale-110"
                                                    }`}
                                                style={{ backgroundColor: color }}
                                            >
                                                {textColor === color && <FiCheck className="text-xs text-white" />}
                                            </button>
                                        ))}
                                        <label className="relative h-8 w-8 cursor-pointer overflow-hidden rounded-full border border-white/20" title="Custom text color">
                                            <input type="color" value={textColor} onChange={(event) => changeTextColor(event.target.value)} className="absolute -left-2 -top-2 h-12 w-12 cursor-pointer" />
                                        </label>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-6 border-t border-white/[0.07] pt-5">
                                <p className="mb-3 text-xs text-white/65">Font style</p>
                                <div ref={fontDropdownRef} className="relative w-full max-w-sm">
                                    <motion.button
                                        type="button"
                                        aria-haspopup="listbox"
                                        aria-expanded={fontMenuOpen}
                                        onClick={() => setFontMenuOpen((open) => !open)}
                                        whileTap={{ scale: 0.99 }}
                                        className={`flex w-full items-center justify-between rounded-xl border px-4 py-3.5 text-left transition duration-300 ${fontMenuOpen
                                                ? "border-pink-300/40 bg-[#25201f] shadow-[0_0_0_3px_rgba(249,168,190,0.06)]"
                                                : "border-white/10 bg-[#1b1a18] hover:border-white/20 hover:bg-[#211f1d]"
                                            }`}
                                    >
                                        <span className="flex min-w-0 flex-col">
                                            <span className="text-[9px] uppercase tracking-[0.18em] text-white/35">Selected typeface</span>
                                            <span className="mt-1 truncate text-[17px] text-white/90" style={{ fontFamily }}>
                                                {FONT_OPTIONS.find((font) => font.value === fontFamily)?.label ?? "Lora"}
                                            </span>
                                        </span>
                                        <motion.span
                                            animate={{ rotate: fontMenuOpen ? 180 : 0 }}
                                            transition={{ duration: 0.25, ease: "easeInOut" }}
                                            className="ml-4 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/55"
                                        >
                                            <FiChevronDown className="text-sm" />
                                        </motion.span>
                                    </motion.button>

                                    <AnimatePresence>
                                        {fontMenuOpen && (
                                            <motion.div
                                                initial={{ opacity: 0, y: -8, scale: 0.98 }}
                                                animate={{ opacity: 1, y: 8, scale: 1 }}
                                                exit={{ opacity: 0, y: -5, scale: 0.98 }}
                                                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                                                role="listbox"
                                                aria-label="Choose a letter font"
                                                className="absolute left-0 right-0 top-full z-40 overflow-hidden rounded-2xl border border-white/10 bg-[#201d1b]/[0.98] p-2 shadow-[0_22px_65px_rgba(0,0,0,0.55)] backdrop-blur-2xl"
                                            >
                                                <div className="mb-1 flex items-center justify-between px-3 py-2">
                                                    <span className="text-[9px] font-medium uppercase tracking-[0.2em] text-white/35">Choose your mood</span>
                                                    <span className="text-[9px] text-pink-200/50">7 typefaces</span>
                                                </div>
                                                <div className="max-h-[280px] overflow-y-auto pr-1">
                                                    {FONT_OPTIONS.map((font, index) => {
                                                        const selected = fontFamily === font.value;
                                                        const descriptions = [
                                                            "Warm & classic", "Soft & poetic", "Elegant & expressive",
                                                            "Refined & timeless", "Handwritten & playful",
                                                            "Romantic script", "Clean & modern",
                                                        ];
                                                        return (
                                                            <motion.button
                                                                key={font.value}
                                                                type="button"
                                                                role="option"
                                                                aria-selected={selected}
                                                                initial={{ opacity: 0, x: -6 }}
                                                                animate={{ opacity: 1, x: 0 }}
                                                                transition={{ delay: index * 0.025, duration: 0.18 }}
                                                                onClick={() => {
                                                                    setFontFamily(font.value);
                                                                    setFontMenuOpen(false);
                                                                }}
                                                                className={`group flex w-full items-center justify-between rounded-xl px-3 py-3 text-left transition ${selected ? "bg-pink-200/[0.11] text-pink-100" : "text-white/65 hover:bg-white/[0.055] hover:text-white"
                                                                    }`}
                                                            >
                                                                <span className="flex min-w-0 flex-col">
                                                                    <span className="text-[17px] leading-tight" style={{ fontFamily: font.value }}>{font.label}</span>
                                                                    <span className="mt-1 text-[9px] tracking-wide text-white/30">{descriptions[index]}</span>
                                                                </span>
                                                                <span className={`ml-3 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition ${selected ? "border-pink-200/40 bg-pink-200/15 text-pink-100" : "border-white/10 text-transparent group-hover:border-white/20"
                                                                    }`}>
                                                                    <FiCheck className="text-[11px]" />
                                                                </span>
                                                            </motion.button>
                                                        );
                                                    })}
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            </div>

                            <div className="mt-6 border-t border-white/[0.07] pt-5">
                                <p className="mb-3 text-xs text-white/65">Page theme</p>
                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                    {LETTER_THEMES.map(({ id, label, Icon }) => {
                                        const selected = theme === id;

                                        return (
                                            <button
                                                key={id}
                                                type="button"
                                                aria-pressed={selected}
                                                onClick={() => {
                                                    setTheme(id);
                                                    setThemeSeed(createLetterThemeSeed());
                                                }}
                                                className={`flex items-center gap-2 rounded-xl border px-3 py-3 text-left text-[11px] transition ${
                                                    selected
                                                        ? "border-pink-300/40 bg-pink-300/[0.12] text-pink-100"
                                                        : "border-white/10 bg-white/[0.035] text-white/55 hover:border-pink-300/25 hover:bg-pink-300/[0.06] hover:text-white"
                                                }`}
                                            >
                                                <Icon className="shrink-0 text-base" />
                                                <span>{label}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="mt-6 border-t border-white/[0.07] pt-5">
                                <p className="mb-3 text-xs text-white/65">Text formatting</p>
                                <div className="flex flex-wrap gap-2">
                                    {[
                                        { label: "Bold", icon: <FiBold />, command: "bold", active: activeFormats.bold },
                                        { label: "Italic", icon: <FiItalic />, command: "italic", active: activeFormats.italic },
                                        { label: "Underline", icon: <FiUnderline />, command: "underline", active: activeFormats.underline },
                                        { label: "Bullet list", icon: <FiList />, command: "insertUnorderedList", active: activeFormats.unorderedList },
                                    ].map((item) => (
                                        <button
                                            key={item.command}
                                            type="button"
                                            aria-pressed={item.active}
                                            onMouseDown={(event) => event.preventDefault()}
                                            onClick={() => formatText(item.command)}
                                            className={`flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-[11px] transition ${item.active
                                                    ? "border-pink-300/40 bg-pink-300/[0.15] text-pink-100"
                                                    : "border-white/10 bg-white/[0.035] text-white/60 hover:border-pink-300/30 hover:bg-pink-300/[0.07] hover:text-white"
                                                }`}
                                        >
                                            {item.icon}{item.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="mb-7 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5">
                            <Keyboard enableSound={false} className="mx-auto" />
                        </div>
                    </section>

                    <section className="flex min-w-0 flex-col items-center">
                        <div className="mb-5 flex w-full items-center justify-between">
                            <div />
                            <span className="rounded-full border border-white/10 px-3 py-1.5 text-[9px] uppercase tracking-wider text-white/35">A4 · Portrait</span>
                        </div>

                        <motion.div
                            layout
                            className="relative w-full max-w-[540px] overflow-hidden rounded-[3px] shadow-[0_25px_80px_rgba(0,0,0,.35)]"
                            style={{ backgroundColor: pageColor, color: textColor, aspectRatio: "210 / 297" }}
                        >
                            <div className="pointer-events-none absolute inset-0 opacity-[0.025]">
                                <div
                                    className="h-full w-full"
                                    style={{
                                        backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.3'/%3E%3C/svg%3E\")",
                                    }}
                                />
                            </div>
                            <LetterThemeDecoration
                                theme={theme}
                                seed={themeSeed ?? undefined}
                                color={textColor}
                                className="z-0"
                            />
                            <div className="relative z-10 flex h-full flex-col px-[9%] py-[10%] sm:px-[11%]">
                                <div
                                    ref={editorRef}
                                    id="love-letter-editor"
                                    contentEditable
                                    suppressContentEditableWarning
                                    spellCheck
                                    role="textbox"
                                    aria-label="Write your love letter"
                                    aria-multiline="true"
                                    onInput={updateEditor}
                                    onKeyUp={updateActiveFormats}
                                    onMouseUp={updateActiveFormats}
                                    onFocus={updateActiveFormats}
                                    onPaste={handlePaste}
                                    onKeyDown={(event) => {
                                        const currentLength = getEditorText().length;
                                        const allowedKeys = [
                                            "Backspace", "Delete", "ArrowLeft", "ArrowRight",
                                            "ArrowUp", "ArrowDown", "Home", "End", "Tab",
                                        ];

                                        if (
                                            currentLength >= MAX_CHARACTERS &&
                                            !event.ctrlKey &&
                                            !event.metaKey &&
                                            !allowedKeys.includes(event.key) &&
                                            event.key.length === 1
                                        ) {
                                            event.preventDefault();
                                        }
                                    }}
                                    className="min-h-0 flex-1 overflow-y-auto whitespace-pre-wrap break-words text-left font-serif leading-[1.85] outline-none"
                                    style={{ fontSize: getFontSize(characterCount), color: textColor, fontFamily }}
                                />
                            </div>
                        </motion.div>

                        <div className="mt-5 flex w-full max-w-[540px] items-center justify-between text-[10px] text-white/35">
                            <span className={characterCount >= MAX_CHARACTERS ? "text-pink-300" : ""}>
                                {characterCount}/{MAX_CHARACTERS}
                            </span>
                        </div>

                        {error && <p className="mt-4 w-full max-w-[540px] text-xs text-red-400">{error}</p>}

                        <button
                            type="button"
                            disabled={isGenerating || characterCount === 0}
                            onClick={generateLetter}
                            className="group mt-7 flex cursor-pointer w-full max-w-[540px] items-center justify-center gap-3 rounded-xl bg-[#e9a9bb] px-6 py-4 text-sm font-semibold text-[#321d25] shadow-[0_8px_30px_rgba(233,169,187,.12)] transition hover:-translate-y-0.5 hover:bg-[#f2b9ca] hover:shadow-[0_12px_35px_rgba(233,169,187,.2)] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
                        >
                            {isGenerating ? <><FiLoader className="animate-spin" />Preparing your letter...</> : <>Generate your letter<FiHeart className="transition-transform group-hover:scale-125" /></>}
                        </button>

                        <p className="mt-4 text-center text-[10px] leading-5 text-white/30">
                            Your letter will be encrypted and its sharing link will expire after 24 hours.
                        </p>
                    </section>
                </div>
            </div>

            <style jsx global>{`
        #love-letter-editor ul {
          list-style-type: disc !important;
          list-style-position: inside;
          margin: 0.25em 0;
          padding-left: 1.5em;
        }

        #love-letter-editor li {
          display: list-item;
        }

        #love-letter-editor li::marker {
          color: currentColor;
        }
      `}</style>

            <AnimatePresence>
                {isGenerating && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xl">
                        <motion.div initial={{ opacity: 0, y: 30, scale: 0.85 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} className="flex flex-col items-center">
                            <div className="relative mb-10 h-40 w-56">
                                <motion.div initial={{ rotateX: 0, y: 0 }} animate={{ rotateX: 75, y: -18 }} transition={{ duration: 0.8, delay: 0.3 }} className="absolute bottom-0 h-28 w-56 origin-bottom rounded-lg border border-pink-200/50 bg-[#f3c6d3]" style={{ transformStyle: "preserve-3d" }} />
                                <motion.div initial={{ y: -25, opacity: 0, rotate: -4 }} animate={{ y: 25, opacity: 1, rotate: 0, scale: 0.78 }} transition={{ duration: 0.9, delay: 0.7 }} className="absolute left-7 top-0 h-32 w-40 rounded-sm bg-[#fff8f0] shadow-xl">
                                    <div className="p-4 text-center font-serif text-xs leading-5 text-[#704b58]">With love,<br />always.</div>
                                </motion.div>
                                <motion.div initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.2 }} className="absolute bottom-0 left-0 z-10 h-28 w-56 overflow-hidden rounded-lg border border-pink-200/40">
                                    <div className="absolute inset-0 bg-[#e9a9bb]" />
                                    <div className="absolute inset-2 rounded-md border border-dashed border-white/70" />
                                    <div className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#f9dce5] text-pink-600"><FiHeart /></div>
                                </motion.div>
                            </div>
                            <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1 }} className="text-sm tracking-wide text-white/80">Folding your words with love...</motion.p>
                            <p className="mt-3 text-[10px] tracking-[0.2em] text-white/35">PLEASE WAIT A MOMENT</p>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {generated && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/80 p-5 backdrop-blur-xl">
                        <motion.div initial={{ opacity: 0, y: 35, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.96 }} transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }} className="relative w-full max-w-[460px] rounded-3xl border border-white/10 bg-[#191715] p-8 text-center shadow-2xl sm:p-10">
                            <button type="button" onClick={resetLetter} className="absolute right-5 top-5 rounded-full p-2 text-white/35 transition hover:bg-white/10 hover:text-white" aria-label="Close"><FiX /></button>
                            <motion.div initial={{ rotate: -8, scale: 0.7 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: "spring", stiffness: 150, damping: 12, delay: 0.2 }} className="mx-auto mb-7 flex h-24 w-32 items-center justify-center rounded-xl border border-pink-200/40 bg-[#e9a9bb] shadow-[0_15px_45px_rgba(233,169,187,.15)]">
                                <div className="flex h-[78%] w-[86%] items-center justify-center rounded-lg border border-dashed border-white/80"><FiHeart className="text-3xl text-white" /></div>
                            </motion.div>
                            <h2 className="text-2xl font-medium tracking-tight text-white">Your letter is ready.</h2>
                            <p className="mx-auto mt-3 max-w-[320px] text-xs leading-6 text-white/45">A little piece of your heart is ready to travel. Share this link with someone special.</p>
                            <div className="mt-7 rounded-xl border border-white/10 bg-white/[0.04] p-3">
                                <div className="flex items-center gap-3">
                                    <FiLink className="shrink-0 text-pink-300" />
                                    <input readOnly value={shareUrl} className="min-w-0 flex-1 bg-transparent text-left text-[11px] text-white/65 outline-none" onFocus={(event) => event.target.select()} />
                                </div>
                            </div>
                            <button type="button" onClick={copyLink} className="mt-4 cursor-pointer flex w-full items-center justify-center gap-2 rounded-xl bg-[#e9a9bb] px-5 py-3.5 text-sm font-semibold text-[#321d25] transition hover:bg-[#f2b9ca]">
                                {copied ? <FiCheck /> : <FiCopy />}{copied ? "Link copied" : "Copy sharing link"}
                            </button>
                            <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-300/10 bg-amber-300/[0.045] p-4 text-left">
                                <span className="mt-0.5 text-amber-300"><FiRefreshCw /></span>
                                <div>
                                    <p className="text-xs font-medium text-amber-100/80">This link expires in 24 hours</p>
                                    <p className="mt-1 text-[10px] leading-5 text-white/40">The letter will become inaccessible after its expiration time and will be automatically removed from temporary storage.</p>
                                </div>
                            </div>
                            <p className="mt-6 text-[10px] text-white/25">Your letter is encrypted before it leaves your browser.</p>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </main>
    );
}
