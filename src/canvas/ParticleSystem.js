/**
 * ParticleSystem — Reusable particle engine for canvas
 */

export class Particle {
  constructor(x, y, opts = {}) {
    this.x = x;
    this.y = y;
    this.vx = opts.vx || (Math.random() - 0.5) * 4;
    this.vy = opts.vy || (Math.random() - 0.5) * 4;
    this.size = opts.size || Math.random() * 4 + 1;
    this.color = opts.color || `hsl(${Math.random() * 60 + 330}, 100%, 65%)`;
    this.alpha = opts.alpha || 1;
    this.decay = opts.decay || 0.015;
    this.gravity = opts.gravity || 0;
    this.shape = opts.shape || 'circle'; // circle, star, heart, rect
    this.rotation = Math.random() * Math.PI * 2;
    this.rotSpeed = (Math.random() - 0.5) * 0.1;
    this.life = 1;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += this.gravity;
    this.life -= this.decay;
    this.alpha = Math.max(0, this.life);
    this.rotation += this.rotSpeed;
    return this.life > 0;
  }

  draw(ctx) {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);

    if (this.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, this.size, 0, Math.PI * 2);
      ctx.fillStyle = this.color;
      ctx.fill();
    } else if (this.shape === 'star') {
      this.drawStar(ctx, 0, 0, 5, this.size, this.size * 0.4);
    } else if (this.shape === 'heart') {
      this.drawHeart(ctx, this.size);
    } else if (this.shape === 'rect') {
      ctx.fillStyle = this.color;
      ctx.fillRect(-this.size / 2, -this.size, this.size, this.size * 2);
    }

    ctx.restore();
  }

  drawStar(ctx, cx, cy, spikes, outerR, innerR) {
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (i * Math.PI) / spikes - Math.PI / 2;
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = this.color;
    ctx.fill();
  }

  drawHeart(ctx, size) {
    ctx.beginPath();
    const s = size;
    ctx.moveTo(0, s * 0.3);
    ctx.bezierCurveTo(-s, -s * 0.5, -s * 0.5, -s, 0, -s * 0.5);
    ctx.bezierCurveTo(s * 0.5, -s, s, -s * 0.5, 0, s * 0.3);
    ctx.fillStyle = this.color;
    ctx.fill();
  }
}

export class ParticleSystem {
  constructor() {
    this.particles = [];
  }

  emit(x, y, count, opts = {}) {
    for (let i = 0; i < count; i++) {
      this.particles.push(new Particle(x, y, {
        vx: opts.vx !== undefined ? opts.vx() : (Math.random() - 0.5) * (opts.speed || 6),
        vy: opts.vy !== undefined ? opts.vy() : (Math.random() - 0.5) * (opts.speed || 6),
        size: opts.size !== undefined ? (typeof opts.size === 'function' ? opts.size() : opts.size) : Math.random() * 4 + 1,
        color: opts.color !== undefined ? (typeof opts.color === 'function' ? opts.color() : opts.color) : undefined,
        alpha: opts.alpha || 1,
        decay: opts.decay || 0.015,
        gravity: opts.gravity || 0,
        shape: opts.shape || 'circle',
      }));
    }
  }

  update() {
    this.particles = this.particles.filter(p => p.update());
  }

  draw(ctx) {
    this.particles.forEach(p => p.draw(ctx));
  }

  get count() {
    return this.particles.length;
  }

  clear() {
    this.particles = [];
  }
}

/**
 * Create an explosion of particles at a point
 */
export function createExplosion(system, x, y, opts = {}) {
  const count = opts.count || 80;
  const speed = opts.speed || 10;
  const colors = opts.colors || [
    '#ff3b7f', '#ffd700', '#8b5cf6', '#06d6a0',
    '#f472b6', '#f59e0b', '#ff6b6b', '#ffffff'
  ];
  const shapes = opts.shapes || ['circle', 'star', 'heart'];

  system.emit(x, y, count, {
    vx: () => (Math.random() - 0.5) * speed * 2,
    vy: () => (Math.random() - 0.5) * speed * 2,
    size: () => Math.random() * 6 + 2,
    color: () => colors[Math.floor(Math.random() * colors.length)],
    decay: 0.008,
    gravity: 0.08,
    shape: shapes[Math.floor(Math.random() * shapes.length)],
  });
}

/**
 * Create confetti burst
 */
export function createConfetti(system, width, height, count = 120) {
  const colors = [
    '#ff3b7f', '#ffd700', '#8b5cf6', '#06d6a0',
    '#f472b6', '#f59e0b', '#60a5fa', '#fb923c',
    '#a78bfa', '#34d399', '#f87171'
  ];

  for (let i = 0; i < count; i++) {
    system.emit(
      Math.random() * width,
      -20 - Math.random() * 100,
      1,
      {
        vx: () => (Math.random() - 0.5) * 3,
        vy: () => Math.random() * 2 + 1,
        size: () => Math.random() * 6 + 3,
        color: () => colors[Math.floor(Math.random() * colors.length)],
        decay: 0.003,
        gravity: 0.03,
        shape: 'rect',
      }
    );
  }
}

/**
 * Create floating ambient particles
 */
export function createAmbientParticles(system, width, height, count = 30) {
  for (let i = 0; i < count; i++) {
    system.emit(
      Math.random() * width,
      Math.random() * height,
      1,
      {
        vx: () => (Math.random() - 0.5) * 0.3,
        vy: () => -Math.random() * 0.5 - 0.1,
        size: () => Math.random() * 2 + 0.5,
        color: () => `hsla(${Math.random() * 60 + 220}, 80%, 70%, 0.6)`,
        decay: 0.002,
        gravity: -0.001,
        shape: 'circle',
      }
    );
  }
}

/**
 * Create firework burst
 */
export function createFirework(system, x, y) {
  const hue = Math.random() * 360;
  const count = 60;

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const speed = 3 + Math.random() * 4;
    system.emit(x, y, 1, {
      vx: () => Math.cos(angle) * speed,
      vy: () => Math.sin(angle) * speed,
      size: () => Math.random() * 3 + 1.5,
      color: () => `hsl(${hue + Math.random() * 30}, 100%, ${60 + Math.random() * 30}%)`,
      decay: 0.01,
      gravity: 0.05,
      shape: 'circle',
    });
  }
}
