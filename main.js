/* =========================================================
   THE CHRISTMAS EXPERIENCE — Main Application Bootstrap
   ========================================================= */

(function () {
  const loadingScreen = document.getElementById('loading-screen');
  const loaderBar = document.getElementById('loader-bar');
  const entryOverlay = document.getElementById('entry-overlay');
  const enterBtn = document.getElementById('enter-btn');
  const skipBtn = document.getElementById('skip-audio-btn');
  const canvasEl = document.getElementById('webgl-canvas');
  const fallbackEl = document.getElementById('webgl-fallback');

  let experienceStarted = false;

  function setProgress(pct) {
    if (loaderBar) loaderBar.style.width = pct + '%';
  }

  function revealExperience() {
    if (experienceStarted) return;
    experienceStarted = true;
    if (entryOverlay) entryOverlay.classList.remove('visible');
    if (window.ChristmasAnimations) window.ChristmasAnimations.playHeroIntro();
  }

  function boot() {
    // Allow optional custom inline base64 audio override for single-file preview
    const audioSrc = window.CHRISTMAS_AUDIO_SRC || 'assets/audio/christmas-music.mp3';
    if (window.ChristmasAudio) window.ChristmasAudio.init(audioSrc);

    setProgress(10);

    // Initialize 3D WebGL world
    let webglOk = false;
    if (window.THREE && window.ChristmasScene && canvasEl) {
      webglOk = window.ChristmasScene.init(canvasEl, setProgress);
    }

    if (!webglOk) {
      if (canvasEl) canvasEl.style.display = 'none';
      if (fallbackEl) fallbackEl.classList.add('active');
      setProgress(100);
    }

    if (window.ChristmasAnimations) window.ChristmasAnimations.initScrollChoreography();
    if (window.ChristmasInteractions) window.ChristmasInteractions.init();

    // Hide loading screen smoothly
    setTimeout(() => {
      if (loadingScreen) loadingScreen.classList.add('hidden');

      // Attempt autoplay; if blocked, reveal cinematic entry overlay
      if (window.ChristmasAudio) {
        window.ChristmasAudio.attemptAutoplay(() => {
          if (entryOverlay) entryOverlay.classList.add('visible');
        });
        // If autoplay succeeded, overlay stays hidden and hero intro begins
        setTimeout(() => {
          if (entryOverlay && !entryOverlay.classList.contains('visible')) {
            revealExperience();
          }
        }, 420);
      } else {
        revealExperience();
      }
    }, 650);

    if (enterBtn) {
      enterBtn.addEventListener('click', () => {
        if (window.ChristmasAudio) window.ChristmasAudio.enterAndPlay();
        revealExperience();
      });
    }

    if (skipBtn) {
      skipBtn.addEventListener('click', () => {
        revealExperience();
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
