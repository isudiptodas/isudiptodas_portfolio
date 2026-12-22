"use client";

import { activities } from "@/data/activity";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

export default function ActivityPage() {
  const [query, setQuery] = useState("");
  const visibleActivities = activities.filter((activity) =>
    `${activity.name} ${activity.description}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <main className="min-h-screen relative bg-[#080808] px-5 py-10 text-[#f4f1e8] sm:px-8 sm:py-14">
      <div className={`w-full h-auto z-50 flex justify-center items-center px-5 fixed bottom-8`}>
        <Link href='/' className={`w-auto px-5 py-3 rounded-full text-white font-Red-Hat-Display text-[10px] md:text-sm backdrop-blur-3xl bg-white/25`}>Exit Section</Link>
      </div>
      <div className="mx-auto z-30 w-full max-w-[1500px]">
        <header className="mb-9">
          <h1 className="font-Hatton-Medium text-5xl sm:text-6xl">Activities</h1>
        </header>

        <label className="mb-8 flex h-12 max-w-xl items-center gap-3 rounded-xl border border-white/15 bg-white/[0.04] px-4 transition focus-within:border-[#b9c9a7]/70">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            className="h-4 w-4 shrink-0 text-white/45"
          >
            <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.6" />
            <path d="m16 16 4.2 4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search activities"
            aria-label="Search activities"
            className="h-full w-full bg-transparent font-Red-Hat-Display text-sm text-white outline-none placeholder:text-white/35"
          />
        </label>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 pb-20">
          {visibleActivities.map((activity, index) => (
            <Link
              key={`${activity.href}-${index}`}
              href={activity.href}
              className="group flex min-h-[260px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#eae5d8] hover:opacity-80 ease-in-out text-[#292e27] transition duration-300 hover:border-[#b9c9a7]/70"
            >
              <div className="relative aspect-[4/3] shrink-0 overflow-hidden bg-[#dce4d1]">
                {activity.image && (
                  <Image
                    src={activity.image}
                    alt=""
                    fill
                    sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover"
                  />
                )}
              </div>
              <div className="flex flex-1 items-center justify-between gap-3 px-5 py-4">
                <div>
                  <h2 className="font-Hatton-Medium text-2xl sm:text-3xl">{activity.name}</h2>
                  <p className="mt-2 font-Red-Hat-Display text-xs text-[#687064] sm:text-sm">
                    {activity.description}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#000000] font-Red-Hat-Display text-lg text-[#f5f0e7] transition-transform duration-300 group-hover:rotate-45 group-hover:scale-110"
                >
                  ↗
                </span>
              </div>
            </Link>
          ))}
          {visibleActivities.length === 0 && (
            <p className="max-w-xl py-6 font-Red-Hat-Display text-sm text-white/50">
              No activities found.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
