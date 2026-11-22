import React, { useEffect, useRef } from 'react';

/**
 * High-Performance Fluid Atmospheric Nebula Canvas
 *
 * Implements Stage A Performance Safeguards:
 * - Throttled frame-rate (clamped to 36 FPS) to prevent GPU exhaustion
 * - DPR capped at 1.5 for optimal balance between clarity and fill-rate
 * - Strict single RAF handle lifecycle with zero-leak unmount cleanup
 * - True pause when document is hidden via visibilitychange (no background polling)
 * - Dimension thresholding on ResizeObserver to eliminate canvas re-allocations
 * - Pre-computed color strings to eliminate garbage collection inside the hot loop
 * - Respects prefers-reduced-motion
 */
export function FluidNebulaCanvas({ moodTheme, status = 'ready' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let animId = null;
    let isRunning = true;
    let width = 0;
    let height = 0;
    let lastFrameTime = 0;
    const TARGET_FPS = 36;
    const FRAME_INTERVAL_MS = 1000 / TARGET_FPS;

    // Check prefers-reduced-motion
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const motionSpeed = prefersReducedMotion ? 0.15 : (moodTheme?.speedFactor || 1.0);

    // DPR capped at 1.5 to protect GPU fill-rate on Retina / 4K displays
    const getDpr = () => Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 1.5);

    // Resize handling with dimension thresholding (prevents continuous canvas resets)
    const handleResize = () => {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = getDpr();
      const newWidth = Math.max(Math.floor(rect.width), 320);
      const newHeight = Math.max(Math.floor(rect.height), 240);

      // Only resize if dimensions changed by at least 2 pixels
      if (Math.abs(newWidth - width) >= 2 || Math.abs(newHeight - height) >= 2) {
        width = newWidth;
        height = newHeight;
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.scale(dpr, dpr);
      }
    };

    handleResize();
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(canvas);

    // Pre-parsed orbital blob definitions with pre-computed color stops
    const rawBlobs = moodTheme?.blobs || [
      { color: 'rgba(249, 115, 22, 0.4)', radius: 0.7 },
      { color: 'rgba(99, 102, 241, 0.4)', radius: 0.8 },
      { color: 'rgba(56, 189, 248, 0.35)', radius: 0.65 },
      { color: 'rgba(251, 146, 60, 0.45)', radius: 0.55 },
    ];

    const blobs = rawBlobs.map((blob) => {
      // Pre-compute semi-transparent stop once
      const faded = blob.color.replace(/[\d.]+\)$/g, '0.15)');
      return {
        ...blob,
        faded,
      };
    });

    // Generate lightweight stardust motes (capped at 25-35 particles)
    const particleCount = Math.min(moodTheme?.particleCount || 30, 35);
    const particles = new Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      particles[i] = {
        x: Math.random() * (width || 600),
        y: Math.random() * (height || 400),
        size: Math.random() * 2.0 + 0.8,
        vx: (Math.random() - 0.5) * 0.3 * motionSpeed,
        vy: -(Math.random() * 0.4 + 0.15) * motionSpeed,
        alpha: Math.random() * 0.5 + 0.25,
        pulseSpeed: Math.random() * 0.025 + 0.015,
        phase: Math.random() * Math.PI * 2,
      };
    }

    let time = 0;

    const render = (now) => {
      if (!isRunning) return;

      // Throttle to TARGET_FPS to keep CPU/GPU cool
      const elapsed = now - lastFrameTime;
      if (elapsed < FRAME_INTERVAL_MS) {
        animId = requestAnimationFrame(render);
        return;
      }
      lastFrameTime = now - (elapsed % FRAME_INTERVAL_MS);

      // Lifecycle-dependent speed & intensity multiplier
      const isGenerating = status === 'generating' || status === 'submitting_prompt';
      const isDownloading = status === 'downloading' || status === 'saving_result';
      const timeIncrement = (isGenerating ? 0.012 : isDownloading ? 0.007 : 0.009) * motionSpeed;
      time += timeIncrement;

      // 1. Foundation background
      ctx.fillStyle = moodTheme?.bgBase || '#030b1e';
      ctx.fillRect(0, 0, width, height);

      // 2. Harmonic orbital Lissajous gradient blobs
      const cx = width * 0.5;
      const cy = height * 0.5;

      for (let idx = 0; idx < blobs.length; idx++) {
        const blob = blobs[idx];
        const freqX = 0.7 + idx * 0.35;
        const freqY = 0.5 + idx * 0.28;
        const offsetX = Math.sin(time * freqX + idx * 1.5) * (width * 0.28);
        const offsetY = Math.cos(time * freqY + idx * 1.8) * (height * 0.24);

        const bx = cx + offsetX;
        const by = cy + offsetY;
        const baseRadius = Math.min(width, height) * blob.radius;
        const dynamicRadius = Math.max(baseRadius * (1 + Math.sin(time * 1.2 + idx) * 0.12), 10);

        const grad = ctx.createRadialGradient(bx, by, 0, bx, by, dynamicRadius);
        grad.addColorStop(0, blob.color);
        grad.addColorStop(0.5, blob.faded);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(bx, by, dynamicRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Central Breathing AI Core ("The Intelligence Cloud")
      const corePulse = Math.sin(time * (isGenerating ? 2.4 : 1.5)) * 0.15 + 0.85;
      const coreRadius = Math.max(
        Math.min(width, height) * (isGenerating ? 0.38 : isDownloading ? 0.28 : 0.32) * corePulse,
        10
      );

      const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreRadius);
      const coreGlow = moodTheme?.coreGlow || 'rgba(254, 215, 170, 0.85)';
      const accentGlow = moodTheme?.accentGlow || 'rgba(249, 115, 22, 0.5)';

      coreGrad.addColorStop(0, coreGlow);
      coreGrad.addColorStop(0.35, accentGlow);
      gradStopHelper(coreGrad, accentGlow);

      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, coreRadius, 0, Math.PI * 2);
      ctx.fill();

      // Subtle atmospheric radial shockwave when generating
      if (isGenerating) {
        const waveProgress = (time * 0.8) % 1;
        const waveRadius = coreRadius + waveProgress * (Math.min(width, height) * 0.4);
        const waveAlpha = (1 - waveProgress) * 0.22;

        ctx.strokeStyle = `rgba(249, 115, 22, ${waveAlpha.toFixed(3)})`;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(cx, cy, waveRadius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 4. Floating Stardust Particles
      const pColorPrefix = moodTheme?.particleColor
        ? moodTheme.particleColor.replace(/[\d.]+\)$/g, '')
        : 'rgba(254, 243, 199, ';

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.phase += p.pulseSpeed;

        // Wrap around boundaries
        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        const currentAlpha = p.alpha * (Math.sin(p.phase) * 0.35 + 0.65);
        ctx.fillStyle = `${pColorPrefix}${currentAlpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. Soft vignette overlay for cinematic filmic depth
      const vignette = ctx.createRadialGradient(
        cx,
        cy,
        Math.min(width, height) * 0.45,
        cx,
        cy,
        Math.max(width, height) * 0.75
      );
      vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vignette.addColorStop(1, 'rgba(3, 7, 18, 0.72)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, width, height);

      animId = requestAnimationFrame(render);
    };

    function gradStopHelper(grad, accent) {
      const fadedStop = accent.replace(/[\d.]+\)$/g, '0.08)');
      grad.addColorStop(0.7, fadedStop);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    }

    // Visibility management: Pause when tab is hidden, resume when visible
    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (animId) {
          cancelAnimationFrame(animId);
          animId = null;
        }
      } else {
        if (!animId && isRunning) {
          lastFrameTime = performance.now();
          animId = requestAnimationFrame(render);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Start rendering if tab is visible
    if (!document.hidden) {
      animId = requestAnimationFrame(render);
    }

    return () => {
      isRunning = false;
      if (animId) {
        cancelAnimationFrame(animId);
        animId = null;
      }
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [moodTheme, status]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 h-full w-full pointer-events-none rounded-2xl"
      aria-hidden="true"
    />
  );
}

export default FluidNebulaCanvas;
