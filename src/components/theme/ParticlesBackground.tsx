"use client";

import { useEffect, useRef } from "react";

/*
 * Fondo de partículas NFC (CLAUDE.md §5.3).
 *
 *  - Nodos que se mueven y se conectan por cercanía.
 *  - El cursor (o el dedo) se "conecta" a los nodos cercanos, como acercar un celular al chip.
 *  - Clic o toque: onda NFC que se expande. Además, una onda automática desde el centro.
 *  - Lee los colores --pc1 y --pc2 del tema y los actualiza al instante si cambia.
 *  - Se apaga con el interruptor "Partículas" (data-fx="off" en <html>).
 *  - Con "reducir movimiento" dibuja un solo cuadro estático.
 *  - Se pausa con la pestaña oculta y limpia todo al desmontarse.
 */

const LINK_DISTANCE = 110;
const POINTER_DISTANCE = 140;
const SPEED = 0.45;
const AUTO_WAVE_MS = 3200;

type Node = { x: number; y: number; vx: number; vy: number; r: number; alt: boolean };
type Wave = { x: number; y: number; r: number; max: number };

export function ParticlesBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const root = document.documentElement;
    const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");

    let width = 0;
    let height = 0;
    let nodes: Node[] = [];
    let waves: Wave[] = [];
    let raf = 0;
    let c1 = "10,10,10";
    let c2 = "16,185,140";
    const pointer = { x: -1, y: -1, active: false };

    const enabled = () => root.dataset.fx !== "off";
    const animated = () => enabled() && !reducedMq.matches;
    const running = () => animated() && !document.hidden;

    function readColors() {
      const s = getComputedStyle(root);
      c1 = s.getPropertyValue("--pc1").trim() || c1;
      c2 = s.getPropertyValue("--pc2").trim() || c2;
    }

    function sizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function setup() {
      sizeCanvas();

      const count = Math.min(Math.floor((width * height) / 18000), 65);
      nodes = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * SPEED,
        vy: (Math.random() - 0.5) * SPEED,
        r: Math.random() * 2 + 1.5, // 1,5 a 3,5 px
        alt: i % 3 === 0, // un tercio usa --pc2
      }));
      waves = [];
    }

    function draw(move: boolean) {
      ctx!.clearRect(0, 0, width, height);

      for (let i = waves.length - 1; i >= 0; i--) {
        const w = waves[i];
        if (move) w.r += 1.6;
        const alpha = 0.5 * (1 - w.r / w.max);
        if (alpha <= 0) {
          waves.splice(i, 1);
          continue;
        }
        ctx!.beginPath();
        ctx!.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        ctx!.strokeStyle = `rgba(${c2},${alpha})`;
        ctx!.lineWidth = 1.8;
        ctx!.stroke();
      }

      for (let a = 0; a < nodes.length; a++) {
        const p = nodes[a];
        if (move) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0 || p.x > width) p.vx *= -1;
          if (p.y < 0 || p.y > height) p.vy *= -1;
        }
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx!.fillStyle = p.alt ? `rgba(${c2},0.8)` : `rgba(${c1},0.55)`;
        ctx!.fill();

        for (let b = a + 1; b < nodes.length; b++) {
          const q = nodes[b];
          const d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < LINK_DISTANCE) {
            ctx!.beginPath();
            ctx!.moveTo(p.x, p.y);
            ctx!.lineTo(q.x, q.y);
            ctx!.strokeStyle = `rgba(${c1},${(1 - d / LINK_DISTANCE) * 0.3})`;
            ctx!.lineWidth = 1;
            ctx!.stroke();
          }
        }

        if (pointer.active) {
          const e = Math.hypot(p.x - pointer.x, p.y - pointer.y);
          if (e < POINTER_DISTANCE) {
            ctx!.beginPath();
            ctx!.moveTo(p.x, p.y);
            ctx!.lineTo(pointer.x, pointer.y);
            ctx!.strokeStyle = `rgba(${c2},${(1 - e / POINTER_DISTANCE) * 0.7})`;
            ctx!.lineWidth = 1.4;
            ctx!.stroke();
          }
        }
      }
    }

    function loop() {
      draw(true);
      raf = requestAnimationFrame(loop);
    }

    /** Arranca, detiene o dibuja el cuadro estático según el estado actual. */
    function refresh() {
      cancelAnimationFrame(raf);
      raf = 0;
      canvas!.style.visibility = enabled() ? "visible" : "hidden";
      if (!enabled()) {
        ctx!.clearRect(0, 0, width, height);
        return;
      }
      if (running()) loop();
      else draw(false); // movimiento reducido o pestaña oculta: cuadro quieto
    }

    function addWave(x: number, y: number, max: number) {
      if (animated()) waves.push({ x, y, r: 10, max });
    }

    const onMouseMove = (e: MouseEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const onLeave = () => {
      pointer.active = false;
    };
    const onClick = (e: MouseEvent) => addWave(e.clientX, e.clientY, 240);
    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      pointer.x = t.clientX;
      pointer.y = t.clientY;
      pointer.active = true;
      addWave(t.clientX, t.clientY, 200);
    };
    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        // En celular, la barra del navegador cambia solo el alto al hacer scroll:
        // ahí se ajusta el lienzo sin regenerar los nodos (evita saltos).
        if (window.innerWidth !== width) setup();
        else sizeCanvas();
        refresh();
      }, 150);
    };
    const onVisibility = () => refresh();

    const autoWave = window.setInterval(() => {
      if (running()) addWave(width / 2, height / 2, Math.min(width, height) * 0.42);
    }, AUTO_WAVE_MS);

    // Cambios de tema (paleta, fondo o interruptor): colores nuevos al instante.
    const observer = new MutationObserver(() => {
      readColors();
      refresh();
    });
    observer.observe(root, { attributes: true, attributeFilter: ["data-pal", "data-mode", "data-fx"] });

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    root.addEventListener("mouseleave", onLeave);
    window.addEventListener("click", onClick);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onLeave, { passive: true });
    window.addEventListener("touchcancel", onLeave, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);
    reducedMq.addEventListener("change", refresh);

    readColors();
    setup();
    refresh();

    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(autoWave);
      window.clearTimeout(resizeTimer);
      observer.disconnect();
      window.removeEventListener("mousemove", onMouseMove);
      root.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("click", onClick);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onLeave);
      window.removeEventListener("touchcancel", onLeave);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      reducedMq.removeEventListener("change", refresh);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
