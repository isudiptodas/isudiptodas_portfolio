'use client'

import { useEffect, useState } from "react";
import Link from "next/link";

function isImageList(payload: unknown): payload is string[] {
    return Array.isArray(payload) && payload.every((image: unknown) => typeof image === "string");
}

function page() {
    const [imageList, setImageList] = useState<string[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const controller = new AbortController();

        const loadImages = async () => {
            try {
                const response = await fetch("/api/gallery?type=photography", {
                    cache: "no-store",
                    signal: controller.signal
                });

                if (!response.ok) {
                    throw new Error(`Gallery request failed with status ${response.status}`);
                }

                const payload: unknown = await response.json();

                if (!isImageList(payload)) {
                    throw new Error("Gallery API returned an invalid image list");
                }

                setImageList(payload);
            } catch (error) {
                if (error instanceof Error && error.name === "AbortError") {
                    return;
                }

                console.error("Unable to load photography gallery", error);
                setError("Unable to load photography right now.");
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            }
        };

        void loadImages();

        return () => controller.abort();
    }, []);

    return (
        <>
            <div className={`w-full bg-[#080808] relative min-h-screen flex flex-col justify-start items-center overflow-hidden`}>
                <p className={`w-full select-none absolute top-6 text-center text-white font-Red-Hat-Display tracking-[0.3rem] text-[10px] md:text-sm`}>ISUDIPTODAS</p>
                <div className={`w-full h-auto z-50 flex justify-center items-center px-5 fixed bottom-8`}>
                    <Link href='/' className={`w-auto px-5 py-3 rounded-full text-white font-Red-Hat-Display text-[10px] md:text-sm backdrop-blur-3xl bg-white/25`}>Exit Section</Link>
                </div>
                <div
                    className={`w-[95%] h-auto pb-10 pt-16 mt-14 lg:px-3 columns-2 md:columns-3 lg:columns-4 overflow-auto`}
                    aria-busy={isLoading}
                >
                    {(isLoading || imageList.length === 0) && Array.from({ length: 8 }, (_, index) => (
                        <div
                            key={index}
                            aria-hidden="true"
                            className={`${["h-52", "h-72", "h-60", "h-80", "h-64", "h-56", "h-68", "h-48"][index]} animate-pulse my-5 rounded-lg bg-white/10 break-inside-avoid motion-reduce:animate-none`}
                            style={{ animationDelay: `${index * 120}ms` }}
                        />
                    ))}
                    {!isLoading && !error && imageList.map((image) => (
                        <a
                            key={image}
                            href={image}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            <img
                                src={image}
                                alt="Photography by Sudipto Das"
                                className="h-auto cursor-pointer my-5 rounded-lg break-inside-avoid"
                            />
                        </a>
                    ))}
                    {!isLoading && error && (
                        <p role="alert" className="py-8 text-center text-sm text-white/70">
                            {error}
                        </p>
                    )}
                    {!isLoading && !error && imageList.length === 0 && (
                        <p className="py-8 text-center text-sm text-white/70">
                            No photography has been added yet.
                        </p>
                    )}
                </div>
            </div>
        </>
    )
}

export default page
