import { useEffect, useRef, useCallback } from 'react';
import { ParticleSystem, createAmbientParticles } from './ParticleSystem';
import { playPullSound, playReleaseSound, playImpactSound, playAmbientPad, initAudio } from '../audio/SoundEngine';

/**
 * BowArrowCanvas — The core interactive bow & arrow experience
 * Handles bow pulling, aiming, arrow flight, and heart collision.
 */

// Heart configuration
const HEART_SCALE = 1.2;

// Arrow flight
const ARROW_SPEED = 18;
const ARROW_LENGTH = 60;

export default function BowArrowCanvas({ onHeartHit, fireTrigger }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    phase: 'idle', // idle, pulling, flying, hit
    // Bow
    bowX: 0,
    bowY: 0,
    bowAngle: 0,
    pullDistance: 0,
    maxPull: 120,
    // Arrow
    arrowX: 0,
    arrowY: 0,
    arrowVx: 0,
    arrowVy: 0,
    arrowAngle: 0,
    // Heart
    heartX: 0,
    heartY: 0,
    heartPulse: 0,
    // Interaction
    mouseX: 0,
    mouseY: 0,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
    // Systems
    particles: new ParticleSystem(),
    trailParticles: new ParticleSystem(),
    ambientTimer: 0,
    // Dimensions
    w: 0,
    h: 0,
    // camera shake
    shakeX: 0,
    shakeY: 0,
    shakeIntensity: 0,
  });

  const animRef = useRef(null);

  useEffect(() => {
    if (fireTrigger > 0) {
      const s = stateRef.current;
      if (s.phase === 'idle') {
        initAudio();
        s.phase = 'flying';
        s.arrowX = s.bowX;
        s.arrowY = s.bowY;
        // Aim toward heart
        const angle = Math.atan2(s.heartY - s.bowY, s.heartX - s.bowX) - 0.06;
        const power = 1.0; // max power
        s.arrowVx = Math.cos(angle) * ARROW_SPEED * (0.5 + power * 0.5);
        s.arrowVy = Math.sin(angle) * ARROW_SPEED * (0.5 + power * 0.5);
        s.arrowAngle = angle;
        playReleaseSound();
      }
    }
  }, [fireTrigger]);

  const updateLayout = useCallback((w, h) => {
    const s = stateRef.current;
    s.w = w;
    s.h = h;
    // Bow on left side, heart on right side
    s.bowX = w * 0.18;
    s.bowY = h * 0.55;
    s.heartX = w * 0.78;
    s.heartY = h * 0.4;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const s = stateRef.current;

    // Resize
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      updateLayout(canvas.width, canvas.height);
    };
    resize();
    window.addEventListener('resize', resize);

    // Pointer Events
    const getPos = (e) => {
      const touch = e.touches ? e.touches[0] : e;
      return { x: touch.clientX, y: touch.clientY };
    };

    const onPointerDown = (e) => {
      e.preventDefault();
      initAudio();
      if (s.phase !== 'idle') return;
      const pos = getPos(e);
      const dx = pos.x - s.bowX;
      const dy = pos.y - s.bowY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 120) {
        s.isDragging = true;
        s.dragStartX = pos.x;
        s.dragStartY = pos.y;
        s.phase = 'pulling';
      }
    };

    const onPointerMove = (e) => {
      e.preventDefault();
      const pos = getPos(e);
      s.mouseX = pos.x;
      s.mouseY = pos.y;

      if (s.isDragging && s.phase === 'pulling') {
        const dx = s.dragStartX - pos.x;
        const dy = s.dragStartY - pos.y;
        s.pullDistance = Math.min(Math.sqrt(dx * dx + dy * dy), s.maxPull);
        // Aim toward heart from bow, with upward compensation for gravity
        const baseAngle = Math.atan2(s.heartY - s.bowY, s.heartX - s.bowX);
        // Compensate: aim slightly above to counteract gravity drop
        s.bowAngle = baseAngle - 0.06;
      }
    };

    const onPointerUp = (e) => {
      e.preventDefault();
      if (s.isDragging && s.phase === 'pulling' && s.pullDistance > 20) {
        // Launch arrow
        s.phase = 'flying';
        s.arrowX = s.bowX;
        s.arrowY = s.bowY;
        const angle = s.bowAngle;
        const power = (s.pullDistance / s.maxPull);
        s.arrowVx = Math.cos(angle) * ARROW_SPEED * (0.5 + power * 0.5);
        s.arrowVy = Math.sin(angle) * ARROW_SPEED * (0.5 + power * 0.5);
        s.arrowAngle = angle;
        playReleaseSound();
      } else if (s.phase === 'pulling') {
        s.phase = 'idle';
      }
      s.isDragging = false;
      s.pullDistance = 0;
    };

    canvas.addEventListener('mousedown', onPointerDown);
    canvas.addEventListener('mousemove', onPointerMove);
    canvas.addEventListener('mouseup', onPointerUp);
    canvas.addEventListener('touchstart', onPointerDown, { passive: false });
    canvas.addEventListener('touchmove', onPointerMove, { passive: false });
    canvas.addEventListener('touchend', onPointerUp, { passive: false });

    // Play ambient on start
    playAmbientPad();

    // --- Main Render Loop ---
    let lastPullSound = 0;
    function animate() {
      ctx.clearRect(0, 0, s.w, s.h);

      // Camera shake
      ctx.save();
      if (s.shakeIntensity > 0) {
        s.shakeX = (Math.random() - 0.5) * s.shakeIntensity;
        s.shakeY = (Math.random() - 0.5) * s.shakeIntensity;
        s.shakeIntensity *= 0.92;
        if (s.shakeIntensity < 0.3) s.shakeIntensity = 0;
        ctx.translate(s.shakeX, s.shakeY);
      }

      // Ambient particles
      s.ambientTimer++;
      if (s.ambientTimer % 30 === 0 && s.phase !== 'hit') {
        createAmbientParticles(s.particles, s.w, s.h, 3);
      }
      s.particles.update();
      s.particles.draw(ctx);

      // Draw heart (if not hit)
      if (s.phase !== 'hit') {
        s.heartPulse += 0.03;
        drawHeart(ctx, s.heartX, s.heartY, s.heartPulse);
      }

      // Draw bow
      if (s.phase !== 'hit') {
        drawBow(ctx, s.bowX, s.bowY, s.bowAngle, s.pullDistance, s.maxPull, s.phase);
      }

      // Arrow in bow (while pulling)
      if (s.phase === 'pulling') {
        const now = Date.now();
        if (now - lastPullSound > 400 && s.pullDistance > 30) {
          playPullSound();
          lastPullSound = now;
        }
        drawArrowInBow(ctx, s.bowX, s.bowY, s.bowAngle, s.pullDistance);
        // Power indicator
        drawPowerIndicator(ctx, s.bowX, s.bowY - 80, s.pullDistance / s.maxPull);
      }

      // Arrow in flight
      if (s.phase === 'flying') {
        // Gentle homing: when arrow is within 200px of heart, steer toward it
        const homeDx = s.heartX - s.arrowX;
        const homeDy = s.heartY - s.arrowY;
        const homeDist = Math.sqrt(homeDx * homeDx + homeDy * homeDy);
        if (homeDist < 200 && homeDist > 10) {
          const homeStrength = 0.15;
          s.arrowVx += (homeDx / homeDist) * homeStrength;
          s.arrowVy += (homeDy / homeDist) * homeStrength;
        }

        s.arrowX += s.arrowVx;
        s.arrowY += s.arrowVy;
        s.arrowVy += 0.03; // very light gravity
        s.arrowAngle = Math.atan2(s.arrowVy, s.arrowVx);

        // Trail particles
        s.trailParticles.emit(s.arrowX, s.arrowY, 2, {
          vx: () => (Math.random() - 0.5) * 1.5,
          vy: () => (Math.random() - 0.5) * 1.5,
          size: () => Math.random() * 3 + 1,
          color: () => `hsla(${Math.random() * 40 + 20}, 100%, 60%, 0.8)`,
          decay: 0.03,
          gravity: 0.02,
          shape: 'circle',
        });

        drawFlyingArrow(ctx, s.arrowX, s.arrowY, s.arrowAngle);

        // Check collision with heart (generous radius)
        const dx = s.arrowX - s.heartX;
        const dy = s.arrowY - s.heartY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 70) {
          s.phase = 'hit';
          s.shakeIntensity = 20;
          playImpactSound();
          onHeartHit();
        }

        // Out of bounds — reset so user can retry
        if (s.arrowX > s.w + 100 || s.arrowY > s.h + 100 || s.arrowX < -100 || s.arrowY < -100) {
          s.phase = 'idle';
        }
      }

      s.trailParticles.update();
      s.trailParticles.draw(ctx);

      // Idle arrow preview
      if (s.phase === 'idle') {
        const previewAngle = Math.atan2(s.heartY - s.bowY, s.heartX - s.bowX) - 0.06;
        drawArrowInBow(ctx, s.bowX, s.bowY, previewAngle, 0);
      }

      ctx.restore();

      animRef.current = requestAnimationFrame(animate);
    }

    animate();

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('mousedown', onPointerDown);
      canvas.removeEventListener('mousemove', onPointerMove);
      canvas.removeEventListener('mouseup', onPointerUp);
      canvas.removeEventListener('touchstart', onPointerDown);
      canvas.removeEventListener('touchmove', onPointerMove);
      canvas.removeEventListener('touchend', onPointerUp);
    };
  }, [onHeartHit, updateLayout]);

  return <canvas ref={canvasRef} className="game-canvas" id="game-canvas" />;
}

/* ===========================================
   Drawing functions
   =========================================== */

function drawHeart(ctx, x, y, pulse) {
  const scale = (30 + Math.sin(pulse) * 4) * HEART_SCALE;
  const glow = Math.sin(pulse * 1.5) * 0.3 + 0.5;

  // Outer glow
  ctx.save();
  ctx.globalAlpha = glow * 0.3;
  const glowGrad = ctx.createRadialGradient(x, y, scale * 0.5, x, y, scale * 3);
  glowGrad.addColorStop(0, 'rgba(255, 45, 85, 0.5)');
  glowGrad.addColorStop(0.5, 'rgba(255, 45, 85, 0.1)');
  glowGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.arc(x, y, scale * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Heart shape
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 1);

  const heartGrad = ctx.createRadialGradient(0, -scale * 0.2, 0, 0, 0, scale * 1.2);
  heartGrad.addColorStop(0, '#ff5c8a');
  heartGrad.addColorStop(0.5, '#ff2d55');
  heartGrad.addColorStop(1, '#cc0033');

  ctx.fillStyle = heartGrad;
  ctx.beginPath();
  ctx.moveTo(0, scale * 0.6);
  ctx.bezierCurveTo(-scale * 0.1, scale * 0.3, -scale, -scale * 0.3, -scale, -scale * 0.5);
  ctx.bezierCurveTo(-scale, -scale * 1.1, -scale * 0.3, -scale * 1.2, 0, -scale * 0.6);
  ctx.bezierCurveTo(scale * 0.3, -scale * 1.2, scale, -scale * 1.1, scale, -scale * 0.5);
  ctx.bezierCurveTo(scale, -scale * 0.3, scale * 0.1, scale * 0.3, 0, scale * 0.6);
  ctx.fill();

  // Shine
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.ellipse(-scale * 0.35, -scale * 0.55, scale * 0.18, scale * 0.25, -0.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawBow(ctx, x, y, angle, pullDist, maxPull, phase) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  const bowLen = 100;
  const bendAmount = phase === 'pulling' ? (pullDist / maxPull) * 20 : 0;

  // Bow limb (top)
  ctx.beginPath();
  ctx.moveTo(0, -bowLen);
  ctx.quadraticCurveTo(30 + bendAmount, -bowLen * 0.5, 5, 0);
  ctx.lineWidth = 6;
  const bowGrad = ctx.createLinearGradient(0, -bowLen, 0, bowLen);
  bowGrad.addColorStop(0, '#d4a054');
  bowGrad.addColorStop(0.3, '#c4883c');
  bowGrad.addColorStop(0.5, '#e8c278');
  bowGrad.addColorStop(0.7, '#c4883c');
  bowGrad.addColorStop(1, '#d4a054');
  ctx.strokeStyle = bowGrad;
  ctx.stroke();

  // Bow limb (bottom)
  ctx.beginPath();
  ctx.moveTo(5, 0);
  ctx.quadraticCurveTo(30 + bendAmount, bowLen * 0.5, 0, bowLen);
  ctx.stroke();

  // Gold tips
  ctx.fillStyle = '#ffd700';
  ctx.beginPath();
  ctx.arc(0, -bowLen, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, bowLen, 4, 0, Math.PI * 2);
  ctx.fill();

  // Bowstring
  const stringPull = phase === 'pulling' ? -pullDist * 0.4 : 0;
  ctx.beginPath();
  ctx.moveTo(0, -bowLen);
  ctx.lineTo(stringPull, 0);
  ctx.lineTo(0, bowLen);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Grip wrap
  ctx.fillStyle = '#8B4513';
  ctx.fillRect(0, -8, 8, 16);
  ctx.fillStyle = '#654321';
  for (let i = -6; i <= 6; i += 4) {
    ctx.fillRect(1, i, 6, 2);
  }

  ctx.restore();
}

function drawArrowInBow(ctx, bowX, bowY, angle, pullDist) {
  ctx.save();
  ctx.translate(bowX, bowY);
  ctx.rotate(angle);

  const offset = -pullDist * 0.4;

  // Arrow shaft
  ctx.strokeStyle = '#c4883c';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(offset, 0);
  ctx.lineTo(offset + ARROW_LENGTH, 0);
  ctx.stroke();

  // Arrowhead
  ctx.fillStyle = '#c0c0c0';
  ctx.beginPath();
  ctx.moveTo(offset + ARROW_LENGTH + 15, 0);
  ctx.lineTo(offset + ARROW_LENGTH, -5);
  ctx.lineTo(offset + ARROW_LENGTH + 2, 0);
  ctx.lineTo(offset + ARROW_LENGTH, 5);
  ctx.closePath();
  ctx.fill();

  // Fletching (feathers)
  ctx.fillStyle = 'rgba(220, 50, 50, 0.7)';
  ctx.beginPath();
  ctx.moveTo(offset, 0);
  ctx.lineTo(offset + 12, -6);
  ctx.lineTo(offset + 15, 0);
  ctx.fill();
  ctx.fillStyle = 'rgba(220, 50, 50, 0.5)';
  ctx.beginPath();
  ctx.moveTo(offset, 0);
  ctx.lineTo(offset + 12, 6);
  ctx.lineTo(offset + 15, 0);
  ctx.fill();

  ctx.restore();
}

function drawFlyingArrow(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Motion blur
  ctx.globalAlpha = 0.15;
  ctx.strokeStyle = '#c4883c';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-i * 15, 0);
    ctx.lineTo(-i * 15 + ARROW_LENGTH * 0.5, 0);
    ctx.stroke();
  }

  ctx.globalAlpha = 1;

  // Shaft
  ctx.strokeStyle = '#c4883c';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(ARROW_LENGTH, 0);
  ctx.stroke();

  // Arrowhead
  ctx.fillStyle = '#d0d0d0';
  ctx.beginPath();
  ctx.moveTo(ARROW_LENGTH + 15, 0);
  ctx.lineTo(ARROW_LENGTH, -5);
  ctx.lineTo(ARROW_LENGTH + 2, 0);
  ctx.lineTo(ARROW_LENGTH, 5);
  ctx.closePath();
  ctx.fill();

  // Feathers
  ctx.fillStyle = 'rgba(220, 50, 50, 0.6)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(12, -6);
  ctx.lineTo(15, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(12, 6);
  ctx.lineTo(15, 0);
  ctx.fill();

  ctx.restore();
}

function drawPowerIndicator(ctx, x, y, power) {
  const barW = 60;
  const barH = 6;

  ctx.save();
  ctx.globalAlpha = 0.8;

  // Background
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.roundRect(x - barW / 2, y, barW, barH, 3);
  ctx.fill();

  // Fill
  const hue = 120 - power * 120; // green to red
  ctx.fillStyle = `hsl(${hue}, 100%, 50%)`;
  ctx.beginPath();
  ctx.roundRect(x - barW / 2, y, barW * power, barH, 3);
  ctx.fill();

  // Label
  ctx.fillStyle = '#fff';
  ctx.font = '10px Outfit, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.round(power * 100)}%`, x, y - 6);

  ctx.restore();
}
