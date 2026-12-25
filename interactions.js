/* =========================================================
   THE CHRISTMAS EXPERIENCE — UI Interactions
   Custom cursor, chapter navigation rail & smooth replay
   ========================================================= */

window.ChristmasInteractions = (function () {
  function initCursor() {
    if (!window.matchMedia || !window.matchMedia('(pointer: fine)').matches) return;
    const dot = document.getElementById('cursor-dot');
    const ring = document.getElementById('cursor-ring');
    if (!dot || !ring) return;

    document.body.classList.add('custom-cursor-active');
    let rx = window.innerWidth / 2;
    let ry = window.innerHeight / 2;
    let tx = rx, ty = ry;

    window.addEventListener('mousemove', (e) => {
      tx = e.clientX;
      ty = e.clientY;
      dot.style.left = tx + 'px';
      dot.style.top = ty + 'px';
      dot.style.opacity = '1';
      ring.style.opacity = '1';
    }, { passive: true });

    window.addEventListener('mouseleave', () => {
      dot.style.opacity = '0';
      ring.style.opacity = '0';
    });

    function follow() {
      rx += (tx - rx) * 0.16;
      ry += (ty - ry) * 0.16;
      ring.style.left = rx + 'px';
      ring.style.top = ry + 'px';
      requestAnimationFrame(follow);
    }
    requestAnimationFrame(follow);

    document.querySelectorAll('a, button').forEach((el) => {
      el.addEventListener('mouseenter', () => ring.classList.add('hovering'));
      el.addEventListener('mouseleave', () => ring.classList.remove('hovering'));
    });
  }

  function initNavigation() {
    // Chapter rail buttons
    document.querySelectorAll('.rail-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = document.getElementById(btn.dataset.target);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    // Opening scroll cue
    const cue = document.getElementById('scroll-cue-btn');
    if (cue) {
      cue.addEventListener('click', () => {
        const ch1 = document.getElementById('chapter1');
        if (ch1) ch1.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    // Replay button — smoothly scrolls to top WITHOUT restarting music
    const replayBtn = document.getElementById('replay-btn');
    if (replayBtn) {
      replayBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    // Hide sparkle hint after user scrolls past hero
    const hint = document.getElementById('sparkle-hint');
    if (hint) {
      window.addEventListener('scroll', () => {
        hint.style.opacity = window.scrollY > window.innerHeight * 0.45 ? '0' : '1';
      }, { passive: true });
    }
  }

  function init() {
    initCursor();
    initNavigation();
  }

  return { init };
})();
