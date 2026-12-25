/* =========================================================
   THE CHRISTMAS EXPERIENCE — GSAP & ScrollTrigger Choreography
   Continuous camera flight, lighting mood & chapter reveals
   ========================================================= */

window.ChristmasAnimations = (function () {
  const CHAPTER_WAYPOINTS = [
    { id: 'hero',     cam: [0, 4.6, 16.5],   look: [0, 4.4, 0],     bg: '#071426', fog: 0.017 },
    { id: 'chapter1', cam: [-2.8, 4.5, -36], look: [4.8, 4.2, -55], bg: '#101829', fog: 0.016 },
    { id: 'chapter2', cam: [3.2, 4.2, -88],  look: [-5.2, 3.8, -104], bg: '#091f1c', fog: 0.016 },
    { id: 'chapter3', cam: [-3.0, 4.4, -140], look: [5.0, 3.6, -158], bg: '#0d1a2d', fog: 0.016 },
    { id: 'chapter4', cam: [3.0, 4.3, -192], look: [-5.2, 3.8, -210], bg: '#071829', fog: 0.017 },
    { id: 'chapter5', cam: [-2.8, 4.1, -246], look: [4.8, 3.2, -261], bg: '#1a1214', fog: 0.018 },
    { id: 'chapter6', cam: [3.2, 3.8, -298], look: [-5.0, 2.0, -315], bg: '#0c151f', fog: 0.022 },
    { id: 'finale',   cam: [0, 6.2, -347],   look: [0, 4.2, -368],  bg: '#071426', fog: 0.013 }
  ];

  function playHeroIntro() {
    if (!window.gsap) return;
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.to('.hero-eyebrow', { opacity: 1, y: 0, duration: 1.0 }, 0.15)
      .to('.hero-title', { opacity: 1, y: 0, scale: 1, duration: 1.35 }, 0.35)
      .to('.hero-subtitle', { opacity: 1, y: 0, duration: 1.1 }, 0.75)
      .to('.hero-whisper', { opacity: 1, duration: 1.0 }, 1.15)
      .to('.scroll-cue', { opacity: 1, duration: 1.0 }, 1.35);
  }

  function initScrollChoreography() {
    if (!window.gsap || !window.ScrollTrigger || !window.ChristmasScene) return;
    gsap.registerPlugin(ScrollTrigger);

    const isMob = window.ChristmasScene.getIsMobile();
    const { camTarget, lookTarget, mood } = window.ChristmasScene;
    const progressFill = document.getElementById('scroll-progress-fill');

    // Top progress bar
    ScrollTrigger.create({
      trigger: document.body,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        if (progressFill) progressFill.style.width = (self.progress * 100).toFixed(2) + '%';
      }
    });

    // Camera & mood interpolation between each adjacent waypoint
    for (let i = 0; i < CHAPTER_WAYPOINTS.length - 1; i++) {
      const next = CHAPTER_WAYPOINTS[i + 1];
      const nextEl = document.getElementById(next.id);
      if (!nextEl) continue;

      const zAdj = isMob ? (next.id === 'finale' ? 8 : 5) : 0;
      const targetColor = new THREE.Color(next.bg);

      gsap.timeline({
        scrollTrigger: {
          trigger: nextEl,
          start: 'top bottom',
          end: 'center center',
          scrub: 1.25
        }
      })
        .to(camTarget, {
          x: isMob ? 0 : next.cam[0],
          y: next.cam[1],
          z: next.cam[2] + zAdj,
          ease: 'power2.inOut'
        }, 0)
        .to(lookTarget, {
          x: isMob ? next.look[0] * 0.45 : next.look[0],
          y: next.look[1],
          z: next.look[2],
          ease: 'power2.inOut'
        }, 0)
        .to(mood.bg, {
          r: targetColor.r,
          g: targetColor.g,
          b: targetColor.b,
          ease: 'none'
        }, 0)
        .to(mood.fog, {
          r: targetColor.r,
          g: targetColor.g,
          b: targetColor.b,
          ease: 'none'
        }, 0)
        .to(mood, {
          fogDensity: next.fog,
          ease: 'none'
        }, 0);
    }

    // Subtle card entrance reveals
    document.querySelectorAll('.chapter-card, .finale-inner').forEach((card) => {
      gsap.fromTo(card,
        { opacity: 0, y: 38 },
        {
          opacity: 1,
          y: 0,
          duration: 0.95,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: card,
            start: 'top 84%',
            toggleActions: 'play none none reverse'
          }
        }
      );
    });

    // Active rail dot highlight
    CHAPTER_WAYPOINTS.forEach((wp) => {
      const section = document.getElementById(wp.id);
      if (!section) return;
      ScrollTrigger.create({
        trigger: section,
        start: 'top center',
        end: 'bottom center',
        onToggle: (self) => {
          if (self.isActive) {
            document.querySelectorAll('.rail-btn').forEach((b) => {
              b.classList.toggle('active', b.dataset.target === wp.id);
            });
          }
        }
      });
    });
  }

  return {
    playHeroIntro,
    initScrollChoreography,
    waypoints: CHAPTER_WAYPOINTS
  };
})();
