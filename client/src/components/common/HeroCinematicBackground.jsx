import { useState, useEffect, useRef } from "react";
import portadaHero from "../../../images/portada-hero.jpg";
import administracionHero from "../../../images/administracion_publica-hero.jpg";
import "./HeroCinematicBackground.css";

const SLIDES = [
  {
    id: "portada",
    src: portadaHero,
    width: 1600,
    height: 986,
    objectPosition: "center 36%",
  },
  {
    id: "administracion-publica",
    src: administracionHero,
    width: 681,
    height: 453,
    objectPosition: "center",
  },
];

const SLIDE_DURATION = 7500; // 7,5 segundos por diapositiva

export default function HeroCinematicBackground() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isReducedMotion, setIsReducedMotion] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  const timerRef = useRef(null);
  const containerRef = useRef(null);
  const [isPaused, setIsPaused] = useState(false);

  // Pausar el Ken Burns y la rotación cuando el hero no está a la vista.
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setIsPaused(!entry.isIntersecting),
      { rootMargin: "80px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Detección de cambios en prefers-reduced-motion
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const handleChange = (e) => {
      setIsReducedMotion(e.matches);
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  // Rotación suave entre diapositivas si no hay reduced-motion
  useEffect(() => {
    if (isReducedMotion || isPaused) return;

    timerRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % SLIDES.length);
    }, SLIDE_DURATION);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isReducedMotion, isPaused]);

  return (
    <div
      ref={containerRef}
      className={`hero-cinematic-bg${isPaused ? " is-paused" : ""}`}
      aria-hidden="true"
    >
      {/* ── Layer 1: Visuales con Ken Burns y Crossfade ── */}
      <div className="hero-cinematic-bg__media-stack">
        {SLIDES.map((slide, index) => {
          const isActive = isReducedMotion ? index === 0 : index === currentIndex;
          return (
            <div
              key={slide.id}
              className={`hero-cinematic-bg__slide ${isActive ? "is-active" : ""}`}
            >
              <img
                src={slide.src}
                alt=""
                width={slide.width}
                height={slide.height}
                style={{ objectPosition: slide.objectPosition }}
                className="hero-cinematic-bg__image"
                loading={index === 0 ? "eager" : "lazy"}
                fetchPriority={index === 0 ? "high" : undefined}
                decoding="async"
                draggable={false}
              />
            </div>
          );
        })}
      </div>

      {/* ── Layer 2: Composición Profesional de Overlays ── */}
      {/* Tinte base armónico con la paleta ChatAP */}
      <div className="hero-cinematic-bg__tint" />

      {/* Gradiente focal para máximo contraste del texto central */}
      <div className="hero-cinematic-bg__focal" />

      {/* Vignette periférico sutil */}
      <div className="hero-cinematic-bg__vignette" />

      {/* Gradiente vertical inferior: funde suavemente el Hero con la siguiente sección */}
      <div className="hero-cinematic-bg__bottom-fade" />

      {/* ── Layer 5: Iluminación ambiental sutil superior (Azul de Estado) ── */}
      <div className="hero-cinematic-bg__ambient-glow" />
    </div>
  );
}
