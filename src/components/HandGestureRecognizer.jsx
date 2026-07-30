import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, GestureRecognizer } from '@mediapipe/tasks-vision';

export default function HandGestureRecognizer({ onGesture }) {
  const videoRef = useRef(null);
  const recognizerRef = useRef(null);
  const requestRef = useRef(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.12/wasm"
        );
        const recognizer = await GestureRecognizer.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task",
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numHands: 1,
        });
        if (active) {
          recognizerRef.current = recognizer;
          setIsReady(true);
        }
      } catch (err) {
        console.error("Failed to initialize gesture recognizer:", err);
      }
    }
    init();
    return () => {
      active = false;
      if (recognizerRef.current) {
        recognizerRef.current.close();
      }
    };
  }, []);

  useEffect(() => {
    if (!isReady) return;

    let stream;
    async function startCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: 640, height: 480 },
          audio: false,
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error("Failed to start camera:", err);
      }
    }
    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [isReady]);

  useEffect(() => {
    if (!isReady) return;

    let lastVideoTime = -1;
    let lastGestureTime = 0;

    const detect = () => {
      const video = videoRef.current;
      if (video && video.readyState >= 2 && recognizerRef.current) {
        if (video.currentTime !== lastVideoTime) {
          lastVideoTime = video.currentTime;
          const results = recognizerRef.current.recognizeForVideo(video, performance.now());
          if (results.gestures.length > 0) {
            const gesture = results.gestures[0][0].categoryName;
            // Debounce gesture triggering to prevent multiple fires too quickly
            const now = Date.now();
            if (gesture !== "None" && now - lastGestureTime > 1000) {
              onGesture(gesture);
              lastGestureTime = now;
            }
          }
        }
      }
      requestRef.current = requestAnimationFrame(detect);
    };

    detect();

    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [isReady, onGesture]);

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted
      style={{
        position: 'absolute',
        opacity: 0,
        pointerEvents: 'none',
        width: '1px',
        height: '1px',
        zIndex: -1
      }}
    />
  );
}
