import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useHistory } from 'react-router-dom';
import { useBroadcasterSession } from '../context/BroadcasterSessionContext';

export default function BlankScreenPage() {
  const history = useHistory();
  const { stream, hasConnectedViewer } = useBroadcasterSession();

  const [countdown, setCountdown] = useState(10);
  const [noticeVisible, setNoticeVisible] = useState(true);

  const keeperVideoRef = useRef(null);
  const wakeLockRef = useRef(null);
  const exitingRef = useRef(false);
  const lastTapRef = useRef(0);
  const enteredFullscreenRef = useRef(Boolean(document.fullscreenElement));

  const exitBlankScreen = useCallback(() => {
    if (exitingRef.current) return;
    exitingRef.current = true;

    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    history.replace(hasConnectedViewer ? '/camera/connected' : '/camera');
  }, [history, hasConnectedViewer]);

  useEffect(() => {
    if (!stream) {
      history.replace('/');
    }
  }, [stream, history]);

  useEffect(() => {
    const video = keeperVideoRef.current;
    if (!video || !stream) return;
    video.srcObject = stream;
    video.play().catch(() => {});
  }, [stream]);

  useEffect(() => {
    let active = true;
    if (navigator.wakeLock && navigator.wakeLock.request) {
      navigator.wakeLock
        .request('screen')
        .then((lock) => {
          if (active) {
            wakeLockRef.current = lock;
          } else {
            lock.release().catch(() => {});
          }
        })
        .catch(() => {});
    }

    return () => {
      active = false;
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!noticeVisible) return undefined;
    if (countdown <= 0) {
      setNoticeVisible(false);
      return undefined;
    }
    const timer = setTimeout(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [countdown, noticeVisible]);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        exitBlankScreen();
      }
    }

    function handleFullscreenChange() {
      if (document.fullscreenElement) {
        enteredFullscreenRef.current = true;
      } else if (enteredFullscreenRef.current) {
        exitBlankScreen();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [exitBlankScreen]);

  // Reliable double-tap exit for touch devices without a physical ESC key
  function handleTouchEnd() {
    const now = Date.now();
    if (now - lastTapRef.current < 350) {
      exitBlankScreen();
    }
    lastTapRef.current = now;
  }

  return (
    <div
      className="blank-screen-page"
      onDoubleClick={exitBlankScreen}
      onTouchEnd={handleTouchEnd}
      role="region"
      aria-label="Blank Screen Mode — Press Escape to exit"
    >
      <video
        ref={keeperVideoRef}
        autoPlay
        playsInline
        muted
        aria-hidden="true"
        className="sr-video"
      />

      <div className={`blank-notice-wrapper ${noticeVisible ? '' : 'hidden'}`}>
        <button
          type="button"
          className="blank-close-x"
          onClick={(e) => {
            e.stopPropagation();
            setNoticeVisible(false);
          }}
          onTouchEnd={(e) => e.stopPropagation()}
          aria-label="Hide notice"
        >
          x
        </button>

        <div className="blank-notice-box">
          <span className="blank-countdown">{countdown}</span>
          <p className="blank-hint-text">
            press esc to exit on
            <br />
            this blank screen
          </p>
        </div>
      </div>
    </div>
  );
}
