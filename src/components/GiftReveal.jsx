import { useState, useEffect, useRef } from 'react';
import { ParticleSystem, createExplosion, createFirework } from '../canvas/ParticleSystem';
import { playImpactSound, playCelebrationSound } from '../audio/SoundEngine';

/**
 * GiftReveal — A stunning animated gift box the user taps to open.
 * Bridges the heart-hit and the surprise reveal for added suspense.
 */
export default function GiftReveal({ config, onOpen }) {
  const [phase, setPhase] = useState('entering'); // entering | idle | shaking | opening | opened
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const boxRef = useRef(null);
  const shakeCount = useRef(0);

  // Entrance animation
  useEffect(() => {
    const timer = setTimeout(() => setPhase('idle'), 800);
    return () => clearTimeout(timer);
  }, []);

  // Canvas sparkle particles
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

    const particles = new ParticleSystem();
    let sparkleTimer = 0;

    function animate() {
      ctx.clearRect(0, 0, w, h);

      sparkleTimer++;
      // Ambient sparkles around center
      if (sparkleTimer % 8 === 0 && phase !== 'opened') {
        const cx = w / 2;
        const cy = h / 2;
        particles.emit(
          cx + (Math.random() - 0.5) * 300,
          cy + (Math.random() - 0.5) * 250,
          1,
          {
            vx: () => (Math.random() - 0.5) * 0.8,
            vy: () => -Math.random() * 0.5 - 0.2,
            size: () => Math.random() * 3 + 1,
            color: () => {
              const colors = ['#ffd700', '#ff3b7f', '#8b5cf6', '#ffffff', '#f472b6'];
              return colors[Math.floor(Math.random() * colors.length)];
            },
            decay: 0.008,
            gravity: -0.01,
            shape: Math.random() > 0.5 ? 'star' : 'circle',
          }
        );
      }

      // Opening explosion
      if (phase === 'opening' && sparkleTimer === 1) {
        createExplosion(particles, w / 2, h / 2 - 30, { count: 100, speed: 12 });
        createFirework(particles, w / 2 - 80, h / 2 - 100);
        createFirework(particles, w / 2 + 80, h / 2 - 120);
      }

      particles.update();
      particles.draw(ctx);

      animRef.current = requestAnimationFrame(animate);
    }
    animate();

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [phase]);

  const handleTap = () => {
    if (phase !== 'idle') return;

    // Shake sequence
    setPhase('shaking');
    shakeCount.current = 0;

    const shakeInterval = setInterval(() => {
      shakeCount.current++;
      if (shakeCount.current >= 6) {
        clearInterval(shakeInterval);
        setPhase('opening');
        playImpactSound();

        // After opening animation, transition
        setTimeout(() => {
          playCelebrationSound();
          setPhase('opened');
        }, 600);

        setTimeout(() => {
          onOpen();
        }, 1400);
      }
    }, 120);
  };

  const getGiftGradient = () => {
    switch (config.surpriseType) {
      case 'birthday': return { box: 'linear-gradient(135deg, #ff6b6b, #ee5a24)', ribbon: '#ffd700', lid: 'linear-gradient(135deg, #ff5252, #d63031)' };
      case 'love': return { box: 'linear-gradient(135deg, #fd79a8, #e84393)', ribbon: '#fff', lid: 'linear-gradient(135deg, #e84393, #c44569)' };
      case 'anniversary': return { box: 'linear-gradient(135deg, #ffd700, #f0932b)', ribbon: '#fff', lid: 'linear-gradient(135deg, #f6b93b, #e58e26)' };
      case 'graduation': return { box: 'linear-gradient(135deg, #0984e3, #6c5ce7)', ribbon: '#ffd700', lid: 'linear-gradient(135deg, #6c5ce7, #4834d4)' };
      case 'congrats': return { box: 'linear-gradient(135deg, #00b894, #00cec9)', ribbon: '#ffd700', lid: 'linear-gradient(135deg, #00b894, #009688)' };
      default: return { box: 'linear-gradient(135deg, #a29bfe, #6c5ce7)', ribbon: '#ffd700', lid: 'linear-gradient(135deg, #6c5ce7, #5f27cd)' };
    }
  };

  const colors = getGiftGradient();

  const boxClasses = [
    'gift-box-wrapper',
    phase === 'entering' ? 'gift-enter' : '',
    phase === 'shaking' ? 'gift-shake' : '',
    phase === 'opening' ? 'gift-open' : '',
    phase === 'opened' ? 'gift-opened' : '',
  ].filter(Boolean).join(' ');

  return (
    <div className="gift-page" id="gift-page">
      {/* Back button */}
      <button className="back-btn" id="gift-back-btn" onClick={onOpen} style={{ zIndex: 300 }}>
        ← Skip
      </button>

      {/* Sparkle canvas */}
      <canvas ref={canvasRef} className="gift-canvas" />

      {/* Title */}
      <div className={`gift-title ${phase !== 'entering' ? 'visible' : ''}`}>
        <span className="gift-title-emoji">🎁</span>
        <h2>You have a gift!</h2>
        <p>Tap the box to open</p>
      </div>

      {/* Gift Box */}
      <div className={boxClasses} ref={boxRef} onClick={handleTap}>
        {/* Glow */}
        <div className="gift-glow" />

        {/* Box Lid */}
        <div className="gift-lid" style={{ background: colors.lid }}>
          {/* Ribbon on lid */}
          <div className="gift-lid-ribbon-v" style={{ background: colors.ribbon }} />
          <div className="gift-lid-ribbon-h" style={{ background: colors.ribbon }} />
          {/* Bow */}
          <div className="gift-bow">
            <div className="gift-bow-loop left" style={{ borderColor: colors.ribbon }} />
            <div className="gift-bow-loop right" style={{ borderColor: colors.ribbon }} />
            <div className="gift-bow-knot" style={{ background: colors.ribbon }} />
          </div>
        </div>

        {/* Box Body */}
        <div className="gift-body" style={{ background: colors.box }}>
          {/* Ribbon on body */}
          <div className="gift-body-ribbon-v" style={{ background: colors.ribbon }} />
          <div className="gift-body-ribbon-h" style={{ background: colors.ribbon }} />
          {/* Shine */}
          <div className="gift-body-shine" />
        </div>

        {/* Shadow */}
        <div className="gift-shadow" />
      </div>

      {/* Tap hint */}
      {phase === 'idle' && (
        <div className="gift-tap-hint">
          <span className="tap-ring" />
          <span className="tap-ring delay" />
        </div>
      )}
    </div>
  );
}
