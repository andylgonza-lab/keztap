"use client";

import { AnimatePresence, m } from "framer-motion";
import { ArrowUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const SHOW_AFTER_PX = 400;

/**
 * Botón flotante "Volver al inicio" (CLAUDE.md §5.5).
 * Aparece tras bajar ~400 px. El listener de scroll es pasivo y solo
 * actualiza el estado cuando se cruza el umbral (sin renders innecesarios).
 */
export function BackToTop() {
  const [visible, setVisible] = useState(false);
  const visibleRef = useRef(false);

  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      const next = window.scrollY > SHOW_AFTER_PX;
      if (next !== visibleRef.current) {
        visibleRef.current = next;
        setVisible(next);
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  function goTop() {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "instant" : "smooth" });
  }

  return (
    <AnimatePresence initial={false}>
      {visible && (
        <m.button
          key="back-to-top"
          type="button"
          onClick={goTop}
          aria-label="Volver al inicio"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="grid h-12 w-12 place-items-center rounded-full border border-border bg-surface text-text shadow-[0_8px_24px_-10px_rgb(0_0_0/0.35)] backdrop-blur transition-[border-color,box-shadow] duration-200 hover:border-cta hover:shadow-[0_0_0_3px_color-mix(in_oklab,var(--cta)_30%,transparent),0_10px_28px_-8px_var(--cta)]"
        >
          <ArrowUp className="h-5 w-5" aria-hidden="true" />
        </m.button>
      )}
    </AnimatePresence>
  );
}
