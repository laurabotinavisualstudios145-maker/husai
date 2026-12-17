import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import type { BibleVerse } from '../types';

interface VerseSliderProps {
  verses: BibleVerse[];
}

const GRADIENT_CLASS: Record<string, string> = {
  'midnight-purple': 'gradient-midnight-purple',
  'royal-indigo': 'gradient-royal-indigo',
  'velvet-gold': 'gradient-velvet-gold',
  'deep-cosmos': 'gradient-deep-cosmos',
};

/**
 * Accessible scroll-snap Bible verse hero slider.
 * Supports automatic transitions (paused on hover/focus/user toggle), native swipe,
 * keyboard controls, polite screen reader status announcements, and high-contrast overlay.
 */
export const VerseSlider: React.FC<VerseSliderProps> = ({ verses }) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [statusAnnouncement, setStatusAnnouncement] = useState('');
  const interactingRef = useRef(false);

  const count = verses.length;

  const scrollToSlide = useCallback(
    (index: number, announce = true) => {
      const track = trackRef.current;
      if (!track || count === 0) return;
      const wrapped = ((index % count) + count) % count;
      const target = track.children[wrapped] as HTMLElement | undefined;
      if (!target) return;

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      track.scrollTo({
        left: target.offsetLeft,
        behavior: prefersReduced ? 'auto' : 'smooth',
      });
      setActiveIndex(wrapped);
      if (announce) {
        setStatusAnnouncement(`Versículo ${wrapped + 1} de ${count}: ${verses[wrapped].reference}`);
      }
    },
    [count, verses]
  );

  // Sync active index on manual horizontal scroll/swipe
  useEffect(() => {
    const track = trackRef.current;
    if (!track || count <= 1) return;

    let rafId = 0;
    const handleScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const width = track.clientWidth || 1;
        const idx = Math.round(track.scrollLeft / width);
        const clamped = Math.max(0, Math.min(count - 1, idx));
        setActiveIndex((prev) => (prev !== clamped ? clamped : prev));
      });
    };

    track.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      track.removeEventListener('scroll', handleScroll);
    };
  }, [count]);

  // Auto-advance every 6.5 seconds unless paused or hovered/focused
  useEffect(() => {
    if (count <= 1 || paused) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      if (!interactingRef.current) {
        scrollToSlide(activeIndex + 1, false);
      }
    }, 6500);

    return () => window.clearInterval(timer);
  }, [activeIndex, count, paused, scrollToSlide]);

  if (count === 0) {
    return (
      <section className="relative overflow-hidden rounded-3xl bg-husai-hero px-6 py-12 text-center text-white shadow-soft">
        <BookOpen className="mx-auto h-8 w-8 text-gold-400" aria-hidden="true" />
        <p className="mt-3 text-lg font-medium text-white/90">
          Palabra de aliento y propósito para nuestra generación.
        </p>
      </section>
    );
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Versículos bíblicos inspiradores"
      onMouseEnter={() => {
        interactingRef.current = true;
      }}
      onMouseLeave={() => {
        interactingRef.current = false;
      }}
      onFocus={() => {
        interactingRef.current = true;
      }}
      onBlur={() => {
        interactingRef.current = false;
      }}
      className="relative overflow-hidden rounded-3xl shadow-soft ring-1 ring-white/15"
    >
      {/* Previous / Next controls positioned in DOM before track */}
      {count > 1 && (
        <div className="pointer-events-none absolute inset-x-3 top-1/2 z-20 flex -translate-y-1/2 justify-between sm:inset-x-5">
          <button
            type="button"
            onClick={() => scrollToSlide(activeIndex - 1)}
            aria-label="Versículo anterior"
            className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full bg-midnight-950/55 text-white backdrop-blur-md ring-1 ring-white/25 transition hover:bg-midnight-950/80 hover:scale-105"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollToSlide(activeIndex + 1)}
            aria-label="Siguiente versículo"
            className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full bg-midnight-950/55 text-white backdrop-blur-md ring-1 ring-white/25 transition hover:bg-midnight-950/80 hover:scale-105"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Scroll-snap track */}
      <div
        ref={trackRef}
        tabIndex={0}
        role="group"
        aria-label="Diapositivas de versículos bíblicos"
        className="verse-carousel-track"
      >
        {verses.map((verse, idx) => {
          const gradientClass = GRADIENT_CLASS[verse.gradient_preset] || 'gradient-midnight-purple';
          return (
            <div
              key={verse.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${idx + 1} de ${count}`}
              className={`verse-carousel-slide relative min-h-[270px] sm:min-h-[320px] flex items-center justify-center px-12 py-12 sm:px-20 ${
                verse.image_url ? 'bg-midnight-950' : gradientClass
              }`}
            >
              {verse.image_url && (
                <img
                  src={verse.image_url}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full object-cover"
                />
              )}

              {/* Legibility overlay */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-br from-midnight-950/75 via-royal-900/55 to-midnight-950/80"
              />

              {/* Subtle decorative glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 left-1/2 h-52 w-80 -translate-x-1/2 rounded-full bg-gold-400/15 blur-3xl"
              />

              <div className="relative z-10 mx-auto max-w-3xl text-center">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-gold-300 ring-1 ring-gold-400/35 backdrop-blur-sm">
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  Palabra para hoy
                </span>
                <blockquote className="mt-5 font-display text-xl font-semibold leading-snug text-white drop-shadow sm:text-2xl md:text-3xl">
                  “{verse.verse_text}”
                </blockquote>
                <p className="mt-4 text-sm font-bold tracking-wide text-gold-300 sm:text-base">
                  — {verse.reference}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Screen reader polite status region */}
      <p className="visually-hidden" role="status" aria-live="polite">
        {statusAnnouncement}
      </p>

      {/* Bottom markers + pause toggle */}
      {count > 1 && (
        <div className="absolute bottom-4 inset-x-4 z-20 flex items-center justify-center gap-3">
          <nav aria-label="Seleccionar versículo" className="flex items-center gap-1.5">
            {verses.map((v, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => scrollToSlide(idx)}
                  aria-label={`Ir al versículo ${idx + 1}: ${v.reference}`}
                  aria-current={isCurrent ? 'true' : undefined}
                  className="flex h-7 items-center justify-center px-1"
                >
                  <span
                    className={`block rounded-full transition-all ${
                      isCurrent
                        ? 'h-2.5 w-8 bg-gold-400 ring-2 ring-gold-200/70'
                        : 'h-2.5 w-2.5 bg-white/45 hover:bg-white/75'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Reanudar cambio automático' : 'Pausar cambio automático'}
            aria-pressed={paused}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-midnight-950/60 text-white/90 ring-1 ring-white/25 backdrop-blur-md transition hover:bg-midnight-950"
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>
        </div>
      )}
    </section>
  );
};
