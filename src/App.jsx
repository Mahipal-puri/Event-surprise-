import { useState, useCallback } from 'react';
import SetupScreen from './components/SetupScreen';
import BackgroundTheme from './components/BackgroundTheme';
import BowArrowCanvas from './canvas/BowArrowCanvas';
import SurpriseReveal from './components/SurpriseReveal';
import HandGestureRecognizer from './components/HandGestureRecognizer';

/**
 * App — Main shell managing the state machine:
 * setup → playing → reveal
 */
export default function App() {
  const [phase, setPhase] = useState('setup'); // setup | playing | reveal
  const [config, setConfig] = useState(null);
  const [fireTrigger, setFireTrigger] = useState(0);

  const handleStart = useCallback((cfg) => {
    setConfig(cfg);
    setPhase('playing');
  }, []);

  const handleHeartHit = useCallback(() => {
    // Small delay for impact to register visually
    setTimeout(() => setPhase('reveal'), 300);
  }, []);

  const handleReplay = useCallback(() => {
    setPhase('setup');
    setConfig(null);
  }, []);

  const handleGesture = useCallback((gesture) => {
    if (gesture === 'Open_Palm' && phase === 'playing') {
      setFireTrigger(Date.now());
    } else if (gesture === 'Closed_Fist') {
      if (phase === 'playing' || phase === 'reveal') {
        handleReplay();
      }
    }
  }, [phase, handleReplay]);

  return (
    <div className="app" id="app-root">
      {/* Background always visible during playing/reveal */}
      {config && (
        <BackgroundTheme theme={config.bgTheme} />
      )}

      {/* Setup Screen */}
      {phase === 'setup' && (
        <SetupScreen onStart={handleStart} />
      )}

      {/* Game Scene */}
      {phase === 'playing' && (
        <div className="game-scene" id="game-scene">
          <button className="back-btn" id="back-btn" onClick={handleReplay}>
            ← Back
          </button>
          <BowArrowCanvas onHeartHit={handleHeartHit} fireTrigger={fireTrigger} />
          <div className="hint-text" id="hint-text">
            "Drag backward to aim, or show your palm to the camera to fire!"
          </div>
        </div>
      )}

      {/* Surprise Reveal */}
      {phase === 'reveal' && config && (
        <SurpriseReveal config={config} onReplay={handleReplay} />
      )}

      {/* Global Hand Gesture Recognizer */}
      {phase !== 'setup' && (
        <HandGestureRecognizer onGesture={handleGesture} />
      )}
    </div>
  );
}
