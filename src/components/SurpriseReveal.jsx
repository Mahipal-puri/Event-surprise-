import { useEffect, useRef, useState } from 'react';
import { ParticleSystem, createExplosion, createConfetti, createFirework } from '../canvas/ParticleSystem';
import { playCelebrationSound } from '../audio/SoundEngine';

const SURPRISE_DATA = {
  birthday: { emoji: '🎂', text: 'HAPPY BIRTHDAY', subEmojis: ['🎈', '🎉', '🎁', '🎊', '🕯️'] },
  love: { emoji: '❤️', text: 'I LOVE YOU', subEmojis: ['💕', '💖', '🌹', '💝', '💗'] },
  anniversary: { emoji: '🌸', text: 'HAPPY ANNIVERSARY', subEmojis: ['💐', '🥂', '💛', '✨', '🌹'] },
  graduation: { emoji: '🎓', text: 'CONGRATULATIONS GRAD', subEmojis: ['🌟', '📜', '🎉', '🏆', '⭐'] },
  congrats: { emoji: '🎉', text: 'CONGRATULATIONS', subEmojis: ['🏆', '⭐', '🎊', '🥇', '✨'] },
  custom: { emoji: '🎊', text: 'SURPRISE', subEmojis: ['✨', '🎉', '💫', '🌟', '🎈'] },
};

export default function SurpriseReveal({ config, onReplay }) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const [showContent, setShowContent] = useState(false);
  const [showButtons, setShowButtons] = useState(false);
  const [flashActive, setFlashActive] = useState(true);

  const data = SURPRISE_DATA[config.surpriseType] || SURPRISE_DATA.custom;
  const displayText = config.surpriseType === 'custom' && config.customMessage
    ? config.customMessage.toUpperCase()
    : data.text;

  useEffect(() => {
    // Screen flash
    setFlashActive(true);
    const flashTimer = setTimeout(() => setFlashActive(false), 500);

    // Celebration sound
    setTimeout(() => playCelebrationSound(), 300);

    // Show content with delay
    const contentTimer = setTimeout(() => setShowContent(true), 600);
    const btnTimer = setTimeout(() => setShowButtons(true), 2000);

    // Celebration canvas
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

    // Initial explosion at center
    setTimeout(() => {
      createExplosion(particles, w / 2, h / 2, { count: 120, speed: 14 });
    }, 100);

    // Confetti waves
    setTimeout(() => createConfetti(particles, w, h, 150), 400);
    setTimeout(() => createConfetti(particles, w, h, 80), 1500);
    setTimeout(() => createConfetti(particles, w, h, 60), 3000);

    // Fireworks
    const fireworkIntervals = [];
    for (let i = 0; i < 6; i++) {
      const timer = setTimeout(() => {
        createFirework(particles, Math.random() * w * 0.8 + w * 0.1, Math.random() * h * 0.4 + h * 0.1);
      }, 800 + i * 700);
      fireworkIntervals.push(timer);
    }

    // Ongoing confetti
    const confettiInterval = setInterval(() => {
      createConfetti(particles, w, h, 15);
    }, 2000);

    function animate() {
      ctx.clearRect(0, 0, w, h);
      particles.update();
      particles.draw(ctx);
      animRef.current = requestAnimationFrame(animate);
    }
    animate();

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', resize);
      clearTimeout(flashTimer);
      clearTimeout(contentTimer);
      clearTimeout(btnTimer);
      clearInterval(confettiInterval);
      fireworkIntervals.forEach(clearTimeout);
    };
  }, []);

  return (
    <>
      {/* Screen flash */}
      <div className={`screen-flash${flashActive ? ' active' : ''}`} />

      {/* Celebration particles */}
      <canvas ref={canvasRef} className="celebration-canvas" id="celebration-canvas" />

      {/* Back button */}
      <button className="back-btn reveal-back-btn" id="reveal-back-btn" onClick={onReplay}>
        ← Back
      </button>

      {/* Content overlay */}
      <div className={`surprise-overlay${showContent ? ' active' : ''}`} id="surprise-overlay">
        <div className="surprise-backdrop" style={{ opacity: showContent ? 1 : 0, transition: 'opacity 1s ease' }} />

        <div
          className="surprise-content"
          style={{
            opacity: showContent ? 1 : 0,
            transform: showContent ? 'scale(1)' : 'scale(0.5)',
            transition: 'all 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)',
          }}
        >
          {/* Floating sub-emojis */}
          <div style={{ position: 'relative', height: '0', overflow: 'visible' }}>
            {data.subEmojis.map((e, i) => (
              <span
                key={i}
                style={{
                  position: 'absolute',
                  fontSize: `${1.5 + Math.random()}rem`,
                  left: `${(i - 2) * 60}px`,
                  top: `${-60 - Math.random() * 40}px`,
                  animation: `float ${2 + Math.random() * 2}s ease-in-out ${i * 0.2}s infinite`,
                  opacity: showContent ? 0.8 : 0,
                  transition: `opacity 0.5s ease ${0.5 + i * 0.1}s`,
                }}
              >
                {e}
              </span>
            ))}
          </div>

          <span className="surprise-emoji">{data.emoji}</span>
          <div className="surprise-main-text">{displayText}</div>

          {config.recipientName && (
            <div className="surprise-name">{config.recipientName}</div>
          )}

          {config.photoUrl && (
            <div className="surprise-photo-container">
              <img src={config.photoUrl} alt="Surprise" className="surprise-photo" />
            </div>
          )}

          {config.customMessage && config.surpriseType !== 'custom' && (
            <div className="surprise-message">{config.customMessage}</div>
          )}

          {config.surpriseType === 'custom' && !config.customMessage && (
            <div className="surprise-message">Something special awaits you! ✨</div>
          )}

          <div
            className="action-buttons"
            style={{
              opacity: showButtons ? 1 : 0,
              transform: showButtons ? 'translateY(0)' : 'translateY(20px)',
              transition: 'all 0.6s ease',
            }}
          >
            <button className="action-btn primary" onClick={onReplay} id="replay-btn">
              🏹 Replay
            </button>
            <button
              className="action-btn secondary"
              onClick={() => {
                if (navigator.share) {
                  navigator.share({
                    title: 'Arrow of Surprise',
                    text: `${data.emoji} ${displayText}${config.recipientName ? ' ' + config.recipientName : ''}!`,
                    url: window.location.href,
                  }).catch(() => {});
                } else {
                  navigator.clipboard?.writeText(window.location.href);
                }
              }}
              id="share-btn"
            >
              📤 Share
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
