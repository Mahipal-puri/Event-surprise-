import { useEffect, useRef } from 'react';

/**
 * BackgroundTheme — Renders animated themed backgrounds using canvas
 */
export default function BackgroundTheme({ theme = 'romantic' }) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let w, h;
    const resize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    // Create theme-specific particles
    const particles = [];
    const themeConfig = getThemeConfig(theme);

    for (let i = 0; i < themeConfig.count; i++) {
      particles.push(createThemeParticle(w, h, themeConfig));
    }

    function animate() {
      // Draw gradient background
      const grad = ctx.createLinearGradient(0, 0, w * 0.3, h);
      themeConfig.bgStops.forEach(([offset, color]) => {
        grad.addColorStop(offset, color);
      });
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Draw optional moon/stars for romantic
      if (theme === 'romantic') {
        drawMoon(ctx, w * 0.82, h * 0.15, 40);
        drawStars(ctx, w, h);
      }

      if (theme === 'galaxy') {
        drawNebula(ctx, w, h);
      }

      // Animate particles
      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.alpha += p.alphaDir * p.alphaSpeed;
        if (p.alpha > 1) { p.alpha = 1; p.alphaDir = -1; }
        if (p.alpha < 0.1) { p.alpha = 0.1; p.alphaDir = 1; }

        // Wrap
        if (p.x < -20) p.x = w + 20;
        if (p.x > w + 20) p.x = -20;
        if (p.y < -20) p.y = h + 20;
        if (p.y > h + 20) p.y = -20;

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        p.rotation += p.rotSpeed;
        ctx.rotate(p.rotation);

        if (p.type === 'glow') {
          const grd = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size);
          grd.addColorStop(0, p.color);
          grd.addColorStop(1, 'transparent');
          ctx.fillStyle = grd;
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.type === 'butterfly') {
          drawButterfly(ctx, p.size, p.color, p.wingPhase);
          p.wingPhase += 0.08;
        } else if (p.type === 'balloon') {
          drawBalloon(ctx, p.size, p.color);
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      });

      animRef.current = requestAnimationFrame(animate);
    }

    animate();

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [theme]);

  return (
    <div className="bg-theme">
      <canvas ref={canvasRef} />
    </div>
  );
}

function getThemeConfig(theme) {
  switch (theme) {
    case 'romantic':
      return {
        count: 50,
        bgStops: [
          [0, '#0a0618'],
          [0.4, '#15082e'],
          [1, '#1a0a3e'],
        ],
        colors: ['rgba(255,180,100,0.6)', 'rgba(255,220,150,0.4)', 'rgba(180,140,255,0.3)'],
        sizeRange: [2, 6],
        type: 'glow',
      };
    case 'forest':
      return {
        count: 35,
        bgStops: [
          [0, '#041a0e'],
          [0.5, '#0a2f1a'],
          [1, '#061f10'],
        ],
        colors: ['rgba(100,255,180,0.5)', 'rgba(150,255,200,0.4)', 'rgba(200,255,150,0.3)'],
        sizeRange: [3, 8],
        type: 'butterfly',
      };
    case 'galaxy':
      return {
        count: 80,
        bgStops: [
          [0, '#020014'],
          [0.3, '#0a0030'],
          [0.7, '#100040'],
          [1, '#050020'],
        ],
        colors: ['rgba(200,180,255,0.8)', 'rgba(150,200,255,0.6)', 'rgba(255,200,255,0.5)'],
        sizeRange: [1, 3],
        type: 'circle',
      };
    case 'birthday':
      return {
        count: 25,
        bgStops: [
          [0, '#1a0a2e'],
          [0.5, '#2d1050'],
          [1, '#1a0530'],
        ],
        colors: ['#ff6b6b', '#ffd700', '#ff69b4', '#00d4ff', '#7c3aed', '#10b981'],
        sizeRange: [12, 22],
        type: 'balloon',
      };
    case 'palace':
      return {
        count: 40,
        bgStops: [
          [0, '#1a0f00'],
          [0.5, '#2a1a05'],
          [1, '#1a0f00'],
        ],
        colors: ['rgba(255,215,0,0.6)', 'rgba(255,180,50,0.4)', 'rgba(255,200,100,0.3)'],
        sizeRange: [2, 5],
        type: 'glow',
      };
    default:
      return getThemeConfig('romantic');
  }
}

function createThemeParticle(w, h, config) {
  const colors = config.colors;
  return {
    x: Math.random() * w,
    y: Math.random() * h,
    vx: (Math.random() - 0.5) * 0.4,
    vy: config.type === 'balloon' ? -Math.random() * 0.3 - 0.1 : (Math.random() - 0.5) * 0.3,
    size: Math.random() * (config.sizeRange[1] - config.sizeRange[0]) + config.sizeRange[0],
    color: colors[Math.floor(Math.random() * colors.length)],
    alpha: Math.random() * 0.5 + 0.3,
    alphaDir: Math.random() > 0.5 ? 1 : -1,
    alphaSpeed: Math.random() * 0.005 + 0.002,
    rotation: Math.random() * Math.PI * 2,
    rotSpeed: (Math.random() - 0.5) * 0.005,
    type: config.type,
    wingPhase: Math.random() * Math.PI * 2,
  };
}

function drawMoon(ctx, x, y, r) {
  ctx.save();
  ctx.globalAlpha = 0.9;
  const grd = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 1.5);
  grd.addColorStop(0, 'rgba(255, 250, 220, 0.9)');
  grd.addColorStop(0.4, 'rgba(255, 240, 200, 0.3)');
  grd.addColorStop(1, 'transparent');
  ctx.fillStyle = grd;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 250, 230, 0.95)';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStars(ctx, w, h) {
  ctx.save();
  const starPositions = [];
  // Use seed-like approach for consistent stars
  for (let i = 0; i < 60; i++) {
    const seed = i * 137.508;
    const x = (seed * 7.321) % w;
    const y = (seed * 3.891) % h;
    const size = ((seed * 2.17) % 2) + 0.5;
    const twinkle = Math.sin(Date.now() * 0.002 + seed) * 0.3 + 0.7;
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawNebula(ctx, w, h) {
  ctx.save();
  const time = Date.now() * 0.0003;
  const colors = [
    { x: w * 0.3, y: h * 0.4, r: 200, color: 'rgba(139, 92, 246, 0.08)' },
    { x: w * 0.7, y: h * 0.6, r: 250, color: 'rgba(236, 72, 153, 0.06)' },
    { x: w * 0.5, y: h * 0.3, r: 180, color: 'rgba(59, 130, 246, 0.07)' },
  ];
  colors.forEach((n, i) => {
    const ox = Math.sin(time + i) * 30;
    const oy = Math.cos(time + i * 0.7) * 20;
    const grd = ctx.createRadialGradient(n.x + ox, n.y + oy, 0, n.x + ox, n.y + oy, n.r);
    grd.addColorStop(0, n.color);
    grd.addColorStop(1, 'transparent');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);
  });
  ctx.restore();
}

function drawButterfly(ctx, size, color, phase) {
  ctx.fillStyle = color;
  const wingSpread = Math.sin(phase) * 0.4 + 0.6;
  // Left wing
  ctx.beginPath();
  ctx.ellipse(-size * 0.3 * wingSpread, 0, size * 0.5 * wingSpread, size * 0.3, -0.3, 0, Math.PI * 2);
  ctx.fill();
  // Right wing
  ctx.beginPath();
  ctx.ellipse(size * 0.3 * wingSpread, 0, size * 0.5 * wingSpread, size * 0.3, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // Body
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(-0.5, -size * 0.2, 1, size * 0.4);
}

function drawBalloon(ctx, size, color) {
  // Balloon body
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.5, size * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Highlight
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.beginPath();
  ctx.ellipse(-size * 0.15, -size * 0.2, size * 0.12, size * 0.2, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // Knot
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-2, size * 0.55);
  ctx.lineTo(2, size * 0.55);
  ctx.lineTo(0, size * 0.7);
  ctx.fill();

  // String
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.7);
  ctx.quadraticCurveTo(3, size * 1.2, -2, size * 1.5);
  ctx.stroke();
}
