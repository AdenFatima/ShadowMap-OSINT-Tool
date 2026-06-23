'use client';

import React, { useEffect, useRef } from 'react';

// Detect touch-primary devices — no cursor exists on them
const isTouchDevice = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(pointer: coarse)').matches ||
  (typeof window !== 'undefined' && 'ontouchstart' in window);

export default function StarCursor() {
  const canvasRef = useRef(null);
  const [canRender, setCanRender] = React.useState(false);

  useEffect(() => {
    setCanRender(!isTouchDevice());
  }, []);

  useEffect(() => {
    // Don't run canvas logic on touch devices
    if (!canRender) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let W, H, stars = [], mouse = { x: -999, y: -999 };
    const STAR_COUNT = 35;
    const CONNECT_DIST = 130;
    const MOUSE_RADIUS = 160;
    let animationFrameId;

    function resize() {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
    }

    function Star() {
      this.reset = function () {
        this.x = Math.random() * W;
        this.y = Math.random() * H;
        this.vx = (Math.random() - 0.5) * 0.35;
        this.vy = (Math.random() - 0.5) * 0.35;
        this.r = Math.random() * 1.5 + 0.5;
        this.base = Math.random() * 0.6 + 0.3;
        this.opacity = this.base;
        this.twinkleSpeed = Math.random() * 0.02 + 0.005;
        this.twinkleDir = Math.random() > 0.5 ? 1 : -1;
      };
      this.update = function () {
        this.x += this.vx;
        this.y += this.vy;
        if (this.x < 0) this.x = W;
        if (this.x > W) this.x = 0;
        if (this.y < 0) this.y = H;
        if (this.y > H) this.y = 0;
        this.opacity += this.twinkleSpeed * this.twinkleDir;
        if (this.opacity >= this.base + 0.3 || this.opacity <= this.base - 0.2) this.twinkleDir *= -1;
        this.opacity = Math.max(0.05, Math.min(1, this.opacity));
        const dx = mouse.x - this.x, dy = mouse.y - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < MOUSE_RADIUS) {
          const force = (MOUSE_RADIUS - dist) / MOUSE_RADIUS * 0.018;
          this.vx += dx / dist * force;
          this.vy += dy / dist * force;
        }
        const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
        if (speed > 1.2) { this.vx = (this.vx / speed) * 1.2; this.vy = (this.vy / speed) * 1.2; }
      };
      this.draw = function () {
        const dx = mouse.x - this.x, dy = mouse.y - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const glowBoost = dist < MOUSE_RADIUS ? (1 - dist / MOUSE_RADIUS) : 0;
        const r = this.r + glowBoost * 2;
        const opa = Math.min(1, this.opacity + glowBoost * 0.5);
        if (glowBoost > 0.1) {
          ctx.beginPath();
          ctx.arc(this.x, this.y, r + 4, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(114,47,55,${glowBoost * 0.3})`;
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,200,210,${opa})`;
        ctx.fill();
      };
      this.reset();
    }

    function init() {
      resize();
      stars = Array.from({ length: STAR_COUNT }, () => new Star());
    }

    function drawLines() {
      for (let i = 0; i < stars.length; i++) {
        for (let j = i + 1; j < stars.length; j++) {
          const dx = stars[i].x - stars[j].x;
          const dy = stars[i].y - stars[j].y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < CONNECT_DIST) {
            const alpha = (1 - d / CONNECT_DIST) * 0.35;
            ctx.beginPath();
            ctx.moveTo(stars[i].x, stars[i].y);
            ctx.lineTo(stars[j].x, stars[j].y);
            ctx.strokeStyle = `rgba(180,80,100,${alpha})`;
            ctx.lineWidth = 0.6;
            ctx.stroke();
          }
        }
        const mx = stars[i].x - mouse.x, my = stars[i].y - mouse.y;
        const md = Math.sqrt(mx * mx + my * my);
        if (md < MOUSE_RADIUS) {
          const alpha = (1 - md / MOUSE_RADIUS) * 0.6;
          ctx.beginPath();
          ctx.moveTo(stars[i].x, stars[i].y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.strokeStyle = `rgba(220,100,120,${alpha})`;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }
    }

    function drawMouseDot() {
      if (mouse.x < 0) return;
      const pulse = Date.now() / 600;
      const pulseR = 4 + Math.sin(pulse) * 1.5;
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, pulseR + 8, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(114,47,55,0.15)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, pulseR, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(220,80,100,0.9)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
    }

    function animate() {
      ctx.clearRect(0, 0, W, H);
      drawLines();
      stars.forEach(s => { s.update(); s.draw(); });
      drawMouseDot();
      animationFrameId = requestAnimationFrame(animate);
    }

    const onMouseMove = (e) => { mouse.x = e.clientX; mouse.y = e.clientY; };
    const onMouseLeave = () => { mouse.x = -999; mouse.y = -999; };

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseleave', onMouseLeave);

    init();
    animate();

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseleave', onMouseLeave);
      cancelAnimationFrame(animationFrameId);
    };
  }, [canRender]);

  // Don't render canvas at all on touch devices
  if (!canRender) return null;

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 9999
      }}
    />
  );
}
