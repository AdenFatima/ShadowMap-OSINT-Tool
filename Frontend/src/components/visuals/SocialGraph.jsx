'use client';

import React, { useEffect, useRef } from 'react';

export default function SocialGraph() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const wrap = canvas.parentElement;
    
    let animationFrameId;
    let pulse = 0;
    let hoveredNode = null;

    const platforms = [
      { name: 'Instagram', icon: '📸', color: '#E1306C', angle: 0 },
      { name: 'Twitter/X', icon: '🐦', color: '#1da1f2', angle: 51 },
      { name: 'LinkedIn', icon: '💼', color: '#0077b5', angle: 102 },
      { name: 'Facebook', icon: '👤', color: '#1877f2', angle: 153 },
      { name: 'GitHub', icon: '💻', color: '#a371f7', angle: 205 },
      { name: 'Discord', icon: '🎮', color: '#7289DA', angle: 256 },
      { name: 'TikTok', icon: '🎵', color: '#ff0050', angle: 307 },
    ];

    const resize = () => {
      canvas.width = wrap.clientWidth;
      canvas.height = wrap.clientHeight;
    };

    const draw = () => {
      const ctx = canvas.getContext('2d');
      const W = canvas.width, H = canvas.height;
      const cx = W / 2, cy = H / 2;
      const orbitR = Math.min(W, H) * 0.33;
      const hubR = 28;
      const nodeR = 20;

      ctx.clearRect(0, 0, W, H);

      // Background glow
      const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, orbitR * 1.1);
      bg.addColorStop(0, 'rgba(114,47,55,0.06)');
      bg.addColorStop(1, 'transparent');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      const nodes = platforms.map(p => {
        const rad = (p.angle * Math.PI) / 180;
        return { ...p, x: cx + Math.cos(rad) * orbitR, y: cy + Math.sin(rad) * orbitR };
      });

      // Orbit ring
      ctx.beginPath();
      ctx.arc(cx, cy, orbitR, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(114,47,55,0.18)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Spokes
      nodes.forEach(n => {
        const grd = ctx.createLinearGradient(cx, cy, n.x, n.y);
        grd.addColorStop(0, 'rgba(114,47,55,0.7)');
        grd.addColorStop(1, n.color + '55');
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(n.x, n.y);
        ctx.strokeStyle = grd;
        ctx.lineWidth = hoveredNode === n.name ? 2.5 : 1.2;
        ctx.stroke();

        const t = ((pulse / 60) % 1);
        const px = cx + (n.x - cx) * t;
        const py = cy + (n.y - cy) * t;
        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = n.color;
        ctx.fill();
      });

      // Nodes
      nodes.forEach(n => {
        const isHov = hoveredNode === n.name;
        const r = isHov ? nodeR + 4 : nodeR;

        const glow = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, r + 10);
        glow.addColorStop(0, n.color + '44');
        glow.addColorStop(1, 'transparent');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(n.x, n.y, r + 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
        ctx.fillStyle = '#111114';
        ctx.fill();
        ctx.strokeStyle = n.color;
        ctx.lineWidth = isHov ? 2.5 : 1.5;
        ctx.stroke();

        ctx.font = `${r * 0.85}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(n.icon, n.x, n.y);

        ctx.font = 'bold 10px Inter, sans-serif';
        ctx.fillStyle = isHov ? '#fff' : '#aaa';
        ctx.fillText(n.name, n.x, n.y + r + 14);
      });

      // Hub
      const hubPulse = 1 + Math.sin(pulse * 0.08) * 0.06;
      const hubGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, hubR * 2);
      hubGlow.addColorStop(0, 'rgba(114,47,55,0.5)');
      hubGlow.addColorStop(1, 'transparent');
      ctx.fillStyle = hubGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, hubR * 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, hubR * hubPulse, 0, Math.PI * 2);
      ctx.fillStyle = '#722F37';
      ctx.fill();
      ctx.strokeStyle = '#ff6b7a';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = 'bold 10px Inter, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TARGET', cx, cy - 6);
      ctx.font = '9px Inter, sans-serif';
      ctx.fillStyle = '#ffaabb';
      ctx.fillText('@user', cx, cy + 7);

      pulse++;
      animationFrameId = requestAnimationFrame(draw);
    };

    const handleMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left, my = e.clientY - rect.top;
      const cx = canvas.width / 2, cy = canvas.height / 2;
      const orbitR = Math.min(canvas.width, canvas.height) * 0.33;
      hoveredNode = null;
      platforms.forEach(p => {
        const rad = (p.angle * Math.PI) / 180;
        const nx = cx + Math.cos(rad) * orbitR;
        const ny = cy + Math.sin(rad) * orbitR;
        if (Math.hypot(mx - nx, my - ny) < 26) hoveredNode = p.name;
      });
    };

    window.addEventListener('resize', resize);
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mouseleave', () => { hoveredNode = null; });

    resize();
    draw();

    return () => {
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return <canvas ref={canvasRef} id="networkCanvas" style={{ width: '100%', height: '100%', display: 'block' }} />;
}
