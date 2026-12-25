/* =========================================================
   THE CHRISTMAS EXPERIENCE — Audio Controller
   Uses the user-supplied /assets/audio/christmas-music.mp3
   with smooth fading, autoplay detection & session persistence
   ========================================================= */

window.ChristmasAudio = (function () {
  const TARGET_VOLUME = 0.30;
  const FADE_DURATION = 650;
  const STORAGE_KEY = 'christmas_exp_muted';

  let audio = null;
  let fadeRaf = null;
  let isMuted = false;
  let userPaused = false;
  let initialized = false;

  const els = {};

  function getSavedMute() {
    try {
      return sessionStorage.getItem(STORAGE_KEY) === 'true';
    } catch (e) {
      return false;
    }
  }

  function saveMute(val) {
    try {
      sessionStorage.setItem(STORAGE_KEY, val ? 'true' : 'false');
    } catch (e) {
      // Ignore storage errors in sandboxed contexts
    }
  }

  function fadeVolume(target, onDone) {
    if (!audio) return;
    if (fadeRaf) cancelAnimationFrame(fadeRaf);
    const startVol = audio.volume;
    const startTime = performance.now();

    function step(now) {
      const t = Math.min(1, (now - startTime) / FADE_DURATION);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      audio.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * eased));
      if (t < 1) {
        fadeRaf = requestAnimationFrame(step);
      } else {
        fadeRaf = null;
        if (onDone) onDone();
      }
    }
    fadeRaf = requestAnimationFrame(step);
  }

  function updateUI() {
    if (!els.widget) return;
    const playing = audio && !audio.paused && !isMuted && !userPaused;
    els.widget.classList.toggle('playing', !!playing);

    if (els.playBtn) {
      els.playBtn.setAttribute('aria-label', playing ? 'Pause music' : 'Play music');
      els.playBtn.innerHTML = (audio && !audio.paused && !userPaused)
        ? '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"/></svg>';
    }

    if (els.muteBtn) {
      els.muteBtn.setAttribute('aria-label', isMuted ? 'Unmute music' : 'Mute music');
      els.muteBtn.innerHTML = isMuted
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
    }

    if (els.label) {
      els.label.textContent = isMuted ? 'Muted' : (audio && !audio.paused ? 'Music On' : 'Music');
    }
  }

  function playWithFade() {
    if (!audio) return Promise.reject(new Error('No audio'));
    userPaused = false;
    audio.volume = 0;
    return audio.play().then(() => {
      if (!isMuted) fadeVolume(TARGET_VOLUME);
      updateUI();
    });
  }

  function pauseWithFade() {
    if (!audio) return;
    userPaused = true;
    fadeVolume(0, () => {
      audio.pause();
      updateUI();
    });
  }

  function togglePlay() {
    if (!audio) return;
    if (audio.paused) {
      isMuted = false;
      saveMute(false);
      playWithFade().catch(() => updateUI());
    } else {
      pauseWithFade();
    }
  }

  function toggleMute() {
    if (!audio) return;
    isMuted = !isMuted;
    saveMute(isMuted);
    if (isMuted) {
      fadeVolume(0, updateUI);
    } else {
      if (audio.paused && !userPaused) {
        playWithFade().catch(() => updateUI());
      } else {
        fadeVolume(TARGET_VOLUME, updateUI);
      }
    }
  }

  function init(src) {
    if (initialized) return;
    initialized = true;

    isMuted = getSavedMute();
    audio = new Audio(src || 'assets/audio/christmas-music.mp3');
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0;

    // Fallback gracefully if audio file isn't found yet
    audio.addEventListener('error', () => {
      if (els.label) els.label.textContent = 'Audio Off';
      updateUI();
    });

    els.widget = document.getElementById('audio-widget');
    els.playBtn = document.getElementById('audio-play-btn');
    els.muteBtn = document.getElementById('audio-mute-btn');
    els.label = document.getElementById('audio-label');

    if (els.playBtn) els.playBtn.addEventListener('click', togglePlay);
    if (els.muteBtn) els.muteBtn.addEventListener('click', toggleMute);

    updateUI();
  }

  function attemptAutoplay(onBlocked) {
    if (!audio || isMuted) {
      updateUI();
      if (onBlocked && !isMuted) onBlocked();
      return;
    }
    audio.volume = 0;
    const p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        fadeVolume(TARGET_VOLUME);
        updateUI();
      }).catch(() => {
        updateUI();
        if (onBlocked) onBlocked();
      });
    } else {
      updateUI();
      if (onBlocked) onBlocked();
    }
  }

  function enterAndPlay() {
    if (!audio) return;
    isMuted = false;
    saveMute(false);
    playWithFade().catch(() => updateUI());
  }

  return {
    init,
    attemptAutoplay,
    enterAndPlay,
    togglePlay,
    toggleMute,
    updateUI
  };
})();
