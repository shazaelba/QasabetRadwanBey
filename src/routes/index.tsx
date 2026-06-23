import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Tap a Number" },
      { name: "description", content: "Tap a number to view its image gallery." },
    ],
  }),
  component: Index,
});

// Auto-load every image dropped into src/assets/galleries/<n>/
// Add JPG, PNG, or WEBP files to those folders and they will appear in order by filename.
const imageModules = import.meta.glob<string>(
  "/src/assets/galleries/*/*.{jpg,jpeg,png,webp,gif,avif,JPG,JPEG,PNG,WEBP,GIF,AVIF}",
  { eager: true, query: "?url", import: "default" },
);

function buildGalleries(): string[][] {
  const galleries: string[][] = [[], [], [], [], [], []];
  const entries = Object.entries(imageModules).sort(([a], [b]) => a.localeCompare(b));
  for (const [path, url] of entries) {
    const match = path.match(/\/galleries\/(\d)\//);
    if (!match) continue;
    const idx = Number(match[1]);
    if (idx >= 0 && idx < 6) galleries[idx].push(url);
  }
  return galleries;
}

const GALLERIES = buildGalleries();

function Index() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-white px-6 py-12">
      <header className="mb-12 text-center">
        <p className="text-xs font-medium uppercase tracking-[0.3em] text-neutral-500">
          QASABET RADWAN BEY
        </p>
        <h1 className="mt-2 text-2xl font-light tracking-tight text-black">
          Tap a number
        </h1>
      </header>

      <div className="grid w-full max-w-md grid-cols-3 gap-6 sm:gap-8">
        {Array.from({ length: 6 }, (_, i) => (
          <button
            key={i}
            onClick={() => setOpenIndex(i)}
            aria-label={`Open gallery ${i}`}
            className="group relative mx-auto flex aspect-square w-full max-w-[110px] items-center justify-center rounded-full bg-black text-white shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:scale-90 active:shadow-none"
          >
            <span className="text-4xl font-light transition-transform duration-200 group-active:scale-95">{i}</span>
          </button>
        ))}
      </div>

      <footer className="mt-12 text-center text-xs text-neutral-400">
        <p>Swipe images. Tap × to close.</p>
        <p className="mt-2 text-[9px] tracking-wide text-neutral-400/80">All rights reserved to <strong className="font-semibold text-neutral-600">Shaza Elba</strong></p>
      </footer>

      {openIndex !== null && (
        <Lightbox
          images={GALLERIES[openIndex]}
          label={`Gallery ${openIndex}`}
          onClose={() => setOpenIndex(null)}
        />
      )}
    </main>
  );
}

function Lightbox({
  images,
  label,
  onClose,
}: {
  images: string[];
  label: string;
  onClose: () => void;
}) {
  const [current, setCurrent] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const scrollTimeout = useRef<number | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const go = (delta: number) => {
    const track = trackRef.current;
    if (!track) return;
    const next = Math.max(0, Math.min(images.length - 1, current + delta));
    track.scrollTo({ left: next * track.clientWidth, behavior: "smooth" });
    setCurrent(next);
  };

  const onScroll = () => {
    if (scrollTimeout.current) window.clearTimeout(scrollTimeout.current);
    scrollTimeout.current = window.setTimeout(() => {
      const track = trackRef.current;
      if (!track) return;
      const idx = Math.round(track.scrollLeft / track.clientWidth);
      setCurrent(idx);
    }, 60);
  };

  const empty = images.length === 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className="fixed inset-0 z-50 flex flex-col bg-white"
    >
      <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
        <span className="text-sm font-medium tracking-wide text-black">
          {label}
          {!empty && (
            <span className="ml-2 text-neutral-400">
              {current + 1} / {images.length}
            </span>
          )}
        </span>
        <button
          onClick={onClose}
          aria-label="Close gallery"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-black text-white text-lg leading-none active:scale-95 transition-transform"
        >
          ×
        </button>
      </div>

      {empty ? (
        <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
          <p className="text-base text-black">No images yet.</p>
          <p className="mt-2 max-w-xs text-sm text-neutral-500">
            Add images to <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs">src/assets/galleries/{label.split(" ")[1]}/</code> and they will appear here.
          </p>
        </div>
      ) : (
        <div className="relative flex flex-1 overflow-hidden">
          <div
            ref={trackRef}
            onScroll={onScroll}
            className="flex flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden"
            style={{ scrollbarWidth: "none" }}
          >
            {images.map((src, i) => (
              <div
                key={src}
                className="flex h-full w-full flex-shrink-0 snap-center items-center justify-center bg-white p-4"
              >
                <img
                  src={src}
                  alt={`${label} image ${i + 1}`}
                  draggable={false}
                  className="max-h-full max-w-full select-none object-contain"
                />
              </div>
            ))}
          </div>

          {images.length > 1 && current < images.length - 1 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 animate-pulse text-neutral-400"
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 6l6 6-6 6" />
              </svg>
            </div>
          )}
        </div>
      )}

      {!empty && images.length > 1 && (
        <div className="flex items-center justify-center gap-2 border-t border-neutral-200 py-4">
          {images.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all ${
                i === current ? "w-6 bg-black" : "w-1.5 bg-neutral-300"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
