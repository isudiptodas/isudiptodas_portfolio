'use client'

import { AnimatePresence, motion } from "framer-motion";
import { videoLinks } from "@/data/video";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
    FaArrowLeft,
    FaArrowRight,
    FaChevronDown,
    FaCompress,
    FaExpand,
    FaPause,
    FaPlay,
    FaTimes,
    FaVolumeMute,
    FaVolumeUp,
} from "react-icons/fa";

type Video = (typeof videoLinks)[number];

function formatTime(seconds: number) {
    if (!Number.isFinite(seconds)) return "0:00";

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60).toString().padStart(2, "0");
    return `${minutes}:${remainingSeconds}`;
}

function OrientationIcon({ orientation }: { orientation: Video["orientation"] }) {
    const [width, height] = orientation.split(":").map(Number);
    const shape = width === height ? "h-4 w-4" : width > height ? "h-3 w-5" : "h-5 w-3";

    return (
        <span
            aria-hidden="true"
            className={`inline-block shrink-0 rounded-[2px] border border-current ${shape}`}
        />
    );
}

function Page() {
    const orientations = [...new Set(videoLinks.map((video) => video.orientation))];
    const categories = useMemo(
        () => [...new Set(videoLinks.map((video) => video.category))]
            .sort((first, second) => {
                if (first === "Cinematic Storytelling") return -1;
                if (second === "Cinematic Storytelling") return 1;
                return first.localeCompare(second);
            }),
        [],
    );
    const carouselRefs = useRef<Record<string, HTMLDivElement | null>>({});
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const videoContainerRef = useRef<HTMLDivElement | null>(null);
    const controlsHideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [activeIndexes, setActiveIndexes] = useState<Record<string, number>>({});
    const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
    const [videoHasStarted, setVideoHasStarted] = useState(false);
    const [videoIsPlaying, setVideoIsPlaying] = useState(false);
    const [videoControlsAreVisible, setVideoControlsAreVisible] = useState(true);
    const [videoCurrentTime, setVideoCurrentTime] = useState(0);
    const [videoDuration, setVideoDuration] = useState(0);
    const [videoVolume, setVideoVolume] = useState(1);
    const [videoIsMuted, setVideoIsMuted] = useState(false);
    const [videoIsFullscreen, setVideoIsFullscreen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedOrientation, setSelectedOrientation] = useState<string>(orientations[0] ?? "16:9");
    const [orientationMenuIsOpen, setOrientationMenuIsOpen] = useState(false);

    const filteredVideos = useMemo(() => {
        const normalizedQuery = searchQuery.trim().toLocaleLowerCase();

        return videoLinks.filter((video) => {
            const matchesTitle = video.title.toLocaleLowerCase().includes(normalizedQuery);
            const matchesOrientation = video.orientation === selectedOrientation;

            return matchesTitle && matchesOrientation;
        });
    }, [searchQuery, selectedOrientation]);

    useEffect(() => {
        const visibleCategories = categories.filter((category) =>
            filteredVideos.some((video) => video.category === category),
        );

        visibleCategories.forEach((category) => {
            const carousel = carouselRefs.current[category];
            const categoryVideos = filteredVideos.filter((video) => video.category === category);
            if (!carousel) return;

            carousel.scrollLeft = 0;
            setActiveIndexes((current) => ({ ...current, [category]: 0 }));
        });
    }, [categories, filteredVideos]);

    useEffect(() => {
        if (!selectedVideo) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                if (document.fullscreenElement || videoIsFullscreen) {
                    if (document.fullscreenElement) void document.exitFullscreen();
                    return;
                }
                if (controlsHideTimeoutRef.current) {
                    clearTimeout(controlsHideTimeoutRef.current);
                    controlsHideTimeoutRef.current = null;
                }
                setSelectedVideo(null);
                setVideoIsPlaying(false);
                setVideoControlsAreVisible(true);
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [selectedVideo, videoIsFullscreen]);

    useEffect(() => {
        const handleFullscreenChange = () => {
            setVideoIsFullscreen(document.fullscreenElement === videoContainerRef.current);
        };

        document.addEventListener("fullscreenchange", handleFullscreenChange);
        return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
    }, []);

    useEffect(() => () => {
        if (controlsHideTimeoutRef.current) clearTimeout(controlsHideTimeoutRef.current);
    }, []);

    const scrollToVideo = (category: string, index: number) => {
        const carousel = carouselRefs.current[category];
        const card = carousel?.querySelector<HTMLElement>(`[data-video-index="${index}"]`);
        if (!carousel || !card) return;

        carousel.scrollTo({
            left: carousel.scrollLeft
                + card.getBoundingClientRect().left
                - carousel.getBoundingClientRect().left,
            behavior: "smooth",
        });
    };

    const updateActiveIndex = (category: string) => {
        const carousel = carouselRefs.current[category];
        if (!carousel) return;

        const carouselStart = carousel.getBoundingClientRect().left;
        const cards = Array.from(carousel.querySelectorAll<HTMLElement>("[data-video-index]"));
        if (cards.length === 0) return;
        const closestCard = cards.reduce((closest, card) => {
            const cardStart = card.getBoundingClientRect().left;
            const closestStart = closest.getBoundingClientRect().left;
            return Math.abs(cardStart - carouselStart) < Math.abs(closestStart - carouselStart)
                ? card
                : closest;
        });

        setActiveIndexes((current) => ({
            ...current,
            [category]: Number(closestCard.dataset.videoIndex),
        }));
    };

    const openVideo = (video: Video) => {
        if (controlsHideTimeoutRef.current) {
            clearTimeout(controlsHideTimeoutRef.current);
            controlsHideTimeoutRef.current = null;
        }
        setVideoHasStarted(false);
        setVideoIsPlaying(false);
        setVideoControlsAreVisible(true);
        setVideoCurrentTime(0);
        setVideoDuration(0);
        setVideoVolume(1);
        setVideoIsMuted(false);
        setSelectedVideo(video);
    };

    const closeVideo = () => {
        if (controlsHideTimeoutRef.current) {
            clearTimeout(controlsHideTimeoutRef.current);
            controlsHideTimeoutRef.current = null;
        }
        setSelectedVideo(null);
        setVideoHasStarted(false);
        setVideoIsPlaying(false);
        setVideoControlsAreVisible(true);
        setVideoCurrentTime(0);
    };

    const clearControlsHideTimeout = () => {
        if (!controlsHideTimeoutRef.current) return;
        clearTimeout(controlsHideTimeoutRef.current);
        controlsHideTimeoutRef.current = null;
    };

    const revealVideoControls = (autoHide = videoIsPlaying) => {
        clearControlsHideTimeout();
        setVideoControlsAreVisible(true);
        if (autoHide) {
            controlsHideTimeoutRef.current = setTimeout(() => {
                setVideoControlsAreVisible(false);
                controlsHideTimeoutRef.current = null;
            }, 1000);
        }
    };

    const toggleVideoControls = () => {
        if (videoControlsAreVisible) {
            clearControlsHideTimeout();
            setVideoControlsAreVisible(false);
        } else {
            revealVideoControls();
        }
    };

    const toggleVideoFullscreen = async () => {
        const player = videoContainerRef.current;
        if (!player) return;

        try {
            if (document.fullscreenElement === player) {
                await document.exitFullscreen();
            } else {
                await player.requestFullscreen();
            }
        } catch (error) {
            console.error("Unable to toggle video fullscreen.", error);
        }
    };

    return (
        <main className="relative min-h-screen overflow-hidden bg-[#0b0b0b] pb-28 text-white">
            <p className="absolute left-1/2 top-7 -translate-x-1/2 select-none font-Red-Hat-Display text-[10px] tracking-[0.3rem] text-white md:text-sm">
                ISUDIPTODAS
            </p>

            <header className="mx-auto mt-24 w-[90%] max-w-6xl">
                <div className={`w-full flex justify-center items-center mb-4`}>
                    <p className="mb-4 inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 font-Red-Hat-Display text-[9px] uppercase tracking-[0.22em] text-white/55 md:text-[10px]">
                        <span className="h-1.5 w-1.5 rounded-full bg-white/70" />
                        Film &amp; video
                    </p>
                </div>
                <p className={`w-full select-none mt-2 text-center text-white font-Red-Hat-Display font-semibold text-xl md:text-4xl xl:text-5xl`}>Stories in motion.</p>
            </header>

            <div className="mx-auto mb-10 mt-8 flex w-[90%] max-w-6xl items-center justify-start">
                <div className="relative z-50 flex w-full flex-col items-start justify-start gap-3 md:flex-row">
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(event) => setSearchQuery(event.target.value)}
                        className="w-full rounded-full bg-zinc-800 px-4 py-3 outline-none md:min-w-0 md:flex-1"
                        placeholder="Search video"
                        aria-label="Search videos by title"
                    />
                    <div className="relative w-full md:w-56 md:shrink-0">
                        <button
                            type="button"
                            onClick={() => setOrientationMenuIsOpen((isOpen) => !isOpen)}
                            className="flex w-full items-center justify-between rounded-full border border-white/10 bg-zinc-900 px-4 py-3 text-left font-Red-Hat-Display text-sm text-white/75 transition-colors hover:bg-zinc-800"
                            aria-haspopup="listbox"
                            aria-expanded={orientationMenuIsOpen}
                            aria-label="Filter videos by orientation"
                        >
                            <span className="flex items-center gap-2">
                                <OrientationIcon orientation={selectedOrientation} />
                                {selectedOrientation}
                            </span>
                            <motion.span
                                animate={{ rotate: orientationMenuIsOpen ? 180 : 0 }}
                                transition={{ duration: 0.2 }}
                            >
                                <FaChevronDown className="text-xs" />
                            </motion.span>
                        </button>
                        <AnimatePresence>
                            {orientationMenuIsOpen && (
                                <motion.div
                                    initial={{ opacity: 0, y: -8, scale: 0.98 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -8, scale: 0.98 }}
                                    transition={{ duration: 0.18 }}
                                    className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-white/10 bg-zinc-900 p-1 shadow-xl"
                                    role="listbox"
                                    aria-label="Video orientations"
                                    onKeyDown={(event) => {
                                        if (event.key === "Escape") setOrientationMenuIsOpen(false);
                                    }}
                                >
                                    {orientations.map((orientation) => (
                                        <button
                                            key={orientation}
                                            type="button"
                                            role="option"
                                            aria-selected={selectedOrientation === orientation}
                                            onClick={() => {
                                                setSelectedOrientation(orientation);
                                                setOrientationMenuIsOpen(false);
                                            }}
                                            className="flex w-full items-center gap-2 rounded-xl px-4 py-3 text-left font-Red-Hat-Display text-sm text-white/75 transition-colors hover:bg-white/10 hover:text-white"
                                        >
                                            <OrientationIcon orientation={orientation} />
                                            {orientation}
                                        </button>
                                    ))}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </div>

            <div className="mx-auto flex min-h-screen w-[90%] max-w-6xl flex-col items-start">
                <div className="w-full space-y-12 py-5 md:space-y-16">
                    {categories.map((category) => {
                        const categoryVideos = filteredVideos.filter((video) => video.category === category);
                        if (categoryVideos.length === 0) return null;

                        const activeIndex = Math.min(
                            activeIndexes[category] ?? Math.floor(categoryVideos.length / 2),
                            categoryVideos.length - 1,
                        );

                        return (
                            <section key={category} className="relative flex w-full flex-col items-start justify-start overflow-x-hidden">
                                <div className="mb-5 flex w-full items-center gap-4 md:mb-7">
                                    <p className="select-none rounded-full border border-white/10 bg-zinc-900 px-4 py-2 text-center font-Red-Hat-Display text-[8px] uppercase tracking-[0.2rem] text-white/60 md:text-[12px]">
                                        {category}
                                    </p>
                                    <div className="h-px flex-1 bg-gradient-to-r from-white/25 to-transparent" />
                                </div>

                                <div
                                    ref={(element) => { carouselRefs.current[category] = element; }}
                                    onScroll={() => updateActiveIndex(category)}
                                    className="relative flex w-full snap-x snap-mandatory items-start gap-3 overflow-x-auto overscroll-x-contain py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:gap-5"
                                >
                                    {categoryVideos.map((video, index) => (
                                        <motion.article
                                            key={video.id}
                                            data-video-index={index}
                                            initial={false}
                                            animate={{
                                                scale: 1,
                                                opacity: 1,
                                            }}
                                            transition={{ type: "spring", stiffness: 260, damping: 28 }}
                                            className={`group relative shrink-0 snap-start overflow-hidden rounded-2xl border border-white/10 bg-[#151515] p-2 shadow-lg shadow-black/20 transition-colors hover:border-white/25 ${selectedOrientation === "9:16"
                                                    ? "w-[40vw] md:w-[25vw] lg:w-[20vw]"
                                                    : "w-[65vw] md:w-[42vw] lg:w-[34vw]"
                                                }`}
                                        >
                                            <button
                                                type="button"
                                                onClick={() => openVideo(video)}
                                                className={`relative block w-full overflow-hidden rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${selectedOrientation === "9:16" ? "aspect-[9/16]" : "aspect-video"
                                                    }`}
                                                aria-label={`Play ${video.title}`}
                                            >
                                                <img
                                                    src={video.thumbnail}
                                                    alt=""
                                                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                                />
                                                <span className="absolute inset-0 flex items-center justify-center bg-black/10 transition-colors duration-300 group-hover:bg-black/30">
                                                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-black shadow-lg transition-transform duration-300 group-hover:scale-110 md:h-14 md:w-14">
                                                        <FaPlay className="ml-1 text-sm md:text-base" />
                                                    </span>
                                                </span>
                                            </button>
                                            <div className="flex items-center justify-between gap-3 px-2 pb-2 pt-3">
                                                <p className="min-w-0 flex-1 truncate font-Red-Hat-Display text-sm font-semibold text-white md:text-base">
                                                    {video.title}
                                                </p>
                                                <span className="shrink-0 font-Red-Hat-Display text-[10px] text-white/45 md:text-xs">
                                                    {video.date}
                                                </span>
                                            </div>
                                        </motion.article>
                                    ))}
                                </div>

                                <div className="mt-5 flex items-center justify-start gap-5">
                                    <motion.button
                                        type="button"
                                        whileTap={{ scale: 0.9 }}
                                        disabled={activeIndex === 0}
                                        onClick={() => scrollToVideo(category, activeIndex - 1)}
                                        className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-white transition-colors hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-white"
                                        aria-label={`Previous ${category} video`}
                                    >
                                        <FaArrowLeft />
                                    </motion.button>
                                    <span className="min-w-12 text-center font-Red-Hat-Display text-xs tracking-widest text-white/55">
                                        {String(activeIndex + 1).padStart(2, "0")} / {String(categoryVideos.length).padStart(2, "0")}
                                    </span>
                                    <motion.button
                                        type="button"
                                        whileTap={{ scale: 0.9 }}
                                        disabled={activeIndex === categoryVideos.length - 1}
                                        onClick={() => scrollToVideo(category, activeIndex + 1)}
                                        className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-white transition-colors hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-white"
                                        aria-label={`Next ${category} video`}
                                    >
                                        <FaArrowRight />
                                    </motion.button>
                                </div>
                            </section>
                        );
                    })}
                </div>
            </div>

            <div className="fixed bottom-7 left-0 z-30 flex w-full justify-center px-5">
                <Link
                    href="/"
                    className="rounded-full bg-white/20 px-5 py-3 font-Red-Hat-Display text-xs text-white backdrop-blur-3xl transition-colors hover:bg-white/30 md:text-sm"
                >
                    Exit Section
                </Link>
            </div>

            <AnimatePresence>
                {selectedVideo && (
                    <motion.div
                        key="video-detail"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto overscroll-contain bg-black/95 p-4 pt-10 backdrop-blur-sm lg:items-center lg:overflow-hidden lg:p-8"
                        role="dialog"
                        aria-modal="true"
                        aria-label={selectedVideo.title}
                        onClick={(event) => {
                            if (event.target === event.currentTarget) closeVideo();
                        }}
                    >
                        <motion.div
                            initial={{ opacity: 0, y: 20, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 12, scale: 0.98 }}
                            transition={{ duration: 0.3, ease: "easeOut" }}
                            className="grid w-full max-w-6xl grid-rows-[auto_auto] gap-6 overflow-visible md:gap-8 lg:h-full lg:max-h-full lg:min-h-0 lg:grid-cols-2 lg:grid-rows-1 lg:overflow-hidden lg:items-stretch"
                        >
                            <div className="flex min-h-0 min-w-0 flex-col justify-start">
                                <div
                                    ref={videoContainerRef}
                                    className={`group relative mx-auto overflow-hidden rounded-[1.5rem] bg-neutral-900 md:rounded-[2rem] ${videoIsFullscreen
                                        ? "aspect-auto h-screen w-screen max-w-none rounded-none"
                                        : selectedVideo.orientation === "9:16"
                                            ? "aspect-[9/16] h-[55vh] w-auto max-w-full md:h-[65vh]"
                                            : "aspect-video w-full"
                                        }`}
                                    onMouseEnter={() => revealVideoControls()}
                                    onMouseMove={() => revealVideoControls()}
                                    onClick={() => {
                                        if (videoHasStarted) toggleVideoControls();
                                    }}
                                >
                                    {videoHasStarted ? (
                                        <video
                                            ref={videoRef}
                                            src={selectedVideo.link}
                                            className="h-full w-full object-contain"
                                            autoPlay
                                            playsInline
                                            onPlay={() => {
                                                setVideoIsPlaying(true);
                                                revealVideoControls(true);
                                            }}
                                            onPause={() => {
                                                setVideoIsPlaying(false);
                                                clearControlsHideTimeout();
                                                setVideoControlsAreVisible(true);
                                            }}
                                            onTimeUpdate={(event) => setVideoCurrentTime(event.currentTarget.currentTime)}
                                            onLoadedMetadata={(event) => setVideoDuration(event.currentTarget.duration)}
                                            onDurationChange={(event) => setVideoDuration(event.currentTarget.duration)}
                                            onVolumeChange={(event) => {
                                                setVideoVolume(event.currentTarget.volume);
                                                setVideoIsMuted(event.currentTarget.muted);
                                            }}
                                        />
                                    ) : (
                                        <>
                                            <img
                                                src={selectedVideo.thumbnail}
                                                alt={selectedVideo.title}
                                                className="h-full w-full object-cover"
                                            />
                                            <button
                                                type="button"
                                                onClick={(event) => {
                                                    event.stopPropagation();
                                                    setVideoHasStarted(true);
                                                    setVideoControlsAreVisible(true);
                                                }}
                                                className="absolute inset-0 flex items-center justify-center bg-black/10 transition-colors hover:bg-black/25 focus-visible:outline-2 focus-visible:outline-white"
                                                aria-label={`Play ${selectedVideo.title}`}
                                            >
                                                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-black shadow-xl transition-transform duration-300 hover:scale-110 md:h-20 md:w-20">
                                                    <FaPlay className="ml-1 text-xl md:text-2xl" />
                                                </span>
                                            </button>
                                        </>
                                    )}
                                    {videoHasStarted && (
                                        <motion.div
                                            animate={{
                                                opacity: videoControlsAreVisible ? 1 : 0,
                                                y: videoControlsAreVisible ? 0 : 24,
                                            }}
                                            transition={{ duration: 0.25, ease: "easeOut" }}
                                            aria-hidden={!videoControlsAreVisible}
                                            inert={!videoControlsAreVisible}
                                            onClick={(event) => event.stopPropagation()}
                                            className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-4 pb-4 pt-12 text-white md:px-6 md:pb-5"
                                            style={{ pointerEvents: videoControlsAreVisible ? "auto" : "none" }}
                                        >
                                            <input
                                                type="range"
                                                min="0"
                                                max={videoDuration || 0}
                                                step="0.1"
                                                value={Math.min(videoCurrentTime, videoDuration || 0)}
                                                onChange={(event) => {
                                                    const nextTime = Number(event.currentTarget.value);
                                                    if (videoRef.current) videoRef.current.currentTime = nextTime;
                                                    setVideoCurrentTime(nextTime);
                                                }}
                                                className="mb-3 h-1.5 w-full cursor-pointer accent-white"
                                                aria-label="Video position"
                                            />
                                            <div className="flex items-center gap-1 md:gap-4">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const videoElement = videoRef.current;
                                                        if (!videoElement) return;
                                                        if (videoElement.paused) {
                                                            void videoElement.play();
                                                        } else {
                                                            videoElement.pause();
                                                        }
                                                    }}
                                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
                                                    aria-label={videoIsPlaying ? "Pause video" : "Play video"}
                                                >
                                                    {videoIsPlaying ? <FaPause /> : <FaPlay className="ml-0.5" />}
                                                </button>
                                                <span className="shrink-0 font-Red-Hat-Display text-xs tabular-nums text-white/85">
                                                    {formatTime(videoCurrentTime)} <span className="text-white/45">/</span> {formatTime(videoDuration)}
                                                </span>
                                                <div className="ml-auto flex items-center gap-1 md:gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const videoElement = videoRef.current;
                                                            if (!videoElement) return;
                                                            videoElement.muted = !videoElement.muted;
                                                        }}
                                                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
                                                        aria-label={videoIsMuted ? "Unmute video" : "Mute video"}
                                                    >
                                                        {videoIsMuted || videoVolume === 0 ? <FaVolumeMute /> : <FaVolumeUp />}
                                                    </button>
                                                    <input
                                                        type="range"
                                                        min="0"
                                                        max="1"
                                                        step="0.05"
                                                        value={videoIsMuted ? 0 : videoVolume}
                                                        onChange={(event) => {
                                                            const nextVolume = Number(event.currentTarget.value);
                                                            const videoElement = videoRef.current;
                                                            if (!videoElement) return;
                                                            videoElement.volume = nextVolume;
                                                            videoElement.muted = nextVolume === 0;
                                                        }}
                                                        className="h-1 w-8 cursor-pointer accent-white md:w-20"
                                                        aria-label="Video volume"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => void toggleVideoFullscreen()}
                                                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
                                                        aria-label={videoIsFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                                                    >
                                                        {videoIsFullscreen ? <FaCompress /> : <FaExpand />}
                                                    </button>
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}
                                </div>
                                <h2 className="my-5 px-5 text-center font-Red-Hat-Display text-2xl font-bold leading-tight md:text-3xl">
                                    {selectedVideo.title}
                                </h2>
                                <p className="-mt-3 mb-5 px-5 text-center font-Red-Hat-Display text-sm text-white/55">
                                    Uploaded on: {selectedVideo.date}
                                </p>
                            </div>

                            <div className="flex min-h-0 flex-col rounded-[1.5rem] bg-[#171717] px-5 pb-6 pt-5 md:rounded-[2rem] md:p-8 lg:p-10">
                                <div className="mb-5 flex items-center justify-between">
                                    <span className="font-Red-Hat-Display text-xs uppercase tracking-[0.2em] text-white/45">
                                        {selectedVideo.category}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={closeVideo}
                                        className="flex h-9 w-9 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white md:hidden"
                                        aria-label="Close video details"
                                    >
                                        <FaTimes />
                                    </button>
                                </div>
                                <div className="max-h-[40vh] overflow-y-auto overscroll-contain pr-2 font-Red-Hat-Display text-sm leading-6 text-white/75 md:text-[15px] md:leading-7 lg:max-h-none lg:min-h-0 lg:flex-1">
                                    <p className="whitespace-pre-line">{selectedVideo.description}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={closeVideo}
                                    className="mt-5 flex min-h-12 w-full items-center justify-center rounded-full bg-[#343434] font-Red-Hat-Display text-sm font-semibold text-white transition-colors hover:bg-[#454545] md:mt-8"
                                >
                                    Close
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </main>
    );
}

export default Page;
