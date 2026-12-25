/* =========================================================
   THE CHRISTMAS EXPERIENCE — Three.js 3D World Engine
   8 Distinct, Cinematic 3D Environments along the Z-Axis
   ========================================================= */

window.ChristmasScene = (function () {
  let scene, camera, renderer;
  let container;
  let isMobile = window.innerWidth <= 768;
  let running = true;
  let rafId = null;
  let lastTime = 0;

  // Dynamic camera targets (updated by GSAP ScrollTrigger + mouse parallax)
  const camTarget = { x: 0, y: 4.6, z: 16.5 };
  const lookTarget = { x: 0, y: 4.2, z: 0 };
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  const currentLook = new THREE.Vector3(0, 4.2, 0);

  // Dynamic atmosphere interpolation
  const mood = {
    bg: new THREE.Color('#071426'),
    fog: new THREE.Color('#071426'),
    fogDensity: 0.017
  };

  // Animated collections
  const animated = {
    snow: null,
    stardust: null,
    fairyLights: [],
    candles: [],
    coins: [],
    lanterns: [],
    cards: [],
    heroOrnaments: [],
    starGroup: null,
    finaleStar: null,
    guitarGroup: null,
    manuscript: null,
    solsticeRing: null,
    dowrySpheres: [],
    sparkles: null,
    sparkleVel: [],
    sparkleLife: 0,
    shootingStar: null
  };

  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();

  // Offscreen radial glow texture (no external file requests)
  function createGlowTexture(innerColor, midColor, outerColor) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    g.addColorStop(0, innerColor || 'rgba(255,247,225,1)');
    g.addColorStop(0.28, midColor || 'rgba(216,181,109,0.75)');
    g.addColorStop(0.65, outerColor || 'rgba(216,181,109,0.16)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  // Soft snow particle texture
  function createSnowTexture() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.45, 'rgba(245,250,255,0.85)');
    g.addColorStop(1, 'rgba(245,250,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  // Subtle parchment manuscript texture
  function createManuscriptTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 320;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f2e4c4';
    ctx.fillRect(0, 0, 256, 320);
    ctx.strokeStyle = 'rgba(130, 95, 50, 0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(12, 12, 232, 296);

    ctx.fillStyle = '#4a3520';
    ctx.font = 'italic 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Stille Nacht', 128, 52);
    ctx.font = '12px Georgia, serif';
    ctx.fillText('1818 · Oberndorf', 128, 74);

    // Musical staves
    ctx.strokeStyle = 'rgba(65, 45, 25, 0.55)';
    ctx.lineWidth = 1.2;
    for (let s = 0; s < 4; s++) {
      const y0 = 105 + s * 48;
      for (let l = 0; l < 5; l++) {
        ctx.beginPath();
        ctx.moveTo(28, y0 + l * 6);
        ctx.lineTo(228, y0 + l * 6);
        ctx.stroke();
      }
      // Simple notes
      ctx.fillStyle = '#332211';
      for (let n = 0; n < 7; n++) {
        const nx = 44 + n * 26;
        const ny = y0 + ((n * 7 + s * 3) % 5) * 6;
        ctx.beginPath();
        ctx.ellipse(nx, ny, 4, 3, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(nx + 3.5, ny);
        ctx.lineTo(nx + 3.5, ny - 16);
        ctx.stroke();
      }
    }
    return new THREE.CanvasTexture(c);
  }

  // Victorian Christmas Card Texture
  function createCardTexture(variant) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 192;
    const ctx = c.getContext('2d');
    ctx.fillStyle = variant === 0 ? '#f6ecd5' : (variant === 1 ? '#efe2c3' : '#f4e8d1');
    ctx.fillRect(0, 0, 256, 192);

    // Decorative gold/crimson frame
    ctx.strokeStyle = variant === 1 ? '#8f1b2e' : '#b48a3e';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 236, 172);
    ctx.strokeStyle = '#5a4326';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(19, 19, 218, 154);

    // Holly/triptych motif inspired by 1843 card
    ctx.fillStyle = variant === 2 ? '#194534' : '#8f1b2e';
    ctx.fillRect(36, 36, 52, 100);
    ctx.fillRect(168, 36, 52, 100);
    ctx.fillStyle = 'rgba(216, 181, 109, 0.35)';
    ctx.fillRect(96, 34, 64, 104);

    ctx.fillStyle = '#3b2416';
    ctx.font = 'italic 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(variant === 0 ? 'A Merry Christmas' : (variant === 1 ? 'Happy New Year' : '1843 · London'), 128, 160);
    return new THREE.CanvasTexture(c);
  }

  function createStarMesh(glowTex, scale) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffe9b3,
      emissive: 0xd8b56d,
      emissiveIntensity: 1.4,
      metalness: 0.7,
      roughness: 0.2
    });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42 * scale, 0), mat);
    g.add(core);
    for (let i = 0; i < 4; i++) {
      const ray = new THREE.Mesh(new THREE.ConeGeometry(0.11 * scale, 1.35 * scale, 6), mat);
      ray.rotation.z = (i * Math.PI) / 2;
      g.add(ray);
    }
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffdf99,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.9
      })
    );
    halo.scale.set(3.8 * scale, 3.8 * scale, 1);
    g.add(halo);
    return g;
  }

  function createPineTree(x, z, scale, snowTint) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16 * scale, 0.26 * scale, 1.2 * scale, 8),
      new THREE.MeshStandardMaterial({ color: 0x2d1f16, roughness: 0.9 })
    );
    trunk.position.y = 0.6 * scale;
    group.add(trunk);

    const leafMat = new THREE.MeshStandardMaterial({
      color: 0x0b2f24,
      roughness: 0.85,
      metalness: 0.05
    });
    const snowMat = new THREE.MeshStandardMaterial({
      color: snowTint || 0xeaf2fb,
      roughness: 0.8
    });

    for (let i = 0; i < 4; i++) {
      const r = (1.85 - i * 0.34) * scale;
      const h = (1.7 - i * 0.12) * scale;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), leafMat);
      cone.position.y = (1.4 + i * 0.95) * scale;
      cone.castShadow = !isMobile;
      group.add(cone);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.72, h * 0.42, 8), snowMat);
      cap.position.y = cone.position.y + h * 0.32;
      group.add(cap);
    }
    return group;
  }

  function createCottage(x, z, rotY, scale, wallColor, glowTex) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    g.scale.setScalar(scale);

    const wallMat = new THREE.MeshStandardMaterial({ color: wallColor || 0x2a2420, roughness: 0.9 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xe6eff8, roughness: 0.75 });
    const winMat = new THREE.MeshStandardMaterial({
      color: 0xffd28a,
      emissive: 0xffb347,
      emissiveIntensity: 1.5
    });

    const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 2.6), wallMat);
    body.position.y = 1.1;
    g.add(body);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.55, 1.8, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 3.0;
    g.add(roof);

    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.1, 0.45), new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.95 }));
    ch.position.set(0.85, 3.2, 0.25);
    g.add(ch);

    // Warm windows on front
    const w1 = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.74), winMat);
    w1.position.set(-0.72, 1.15, 1.32);
    const w2 = w1.clone();
    w2.position.set(0.72, 1.15, 1.32);
    g.add(w1, w2);

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTex, color: 0xffc870, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.42 })
    );
    glow.position.set(0, 1.2, 1.9);
    glow.scale.set(3.2, 2.2, 1);
    g.add(glow);

    return g;
  }

  function createGrandChristmasTree(centerX, centerZ, scale, glowTex, isHero) {
    const group = new THREE.Group();
    group.position.set(centerX, 0, centerZ);
    group.scale.setScalar(scale);

    // Trunk
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.62, 1.8, 12),
      new THREE.MeshStandardMaterial({ color: 0x2c1c12, roughness: 0.92 })
    );
    trunk.position.y = 0.9;
    group.add(trunk);

    // Layered lush forest boughs
    const tiers = 7;
    const boughMat = new THREE.MeshStandardMaterial({
      color: 0x0a2e22,
      roughness: 0.82,
      metalness: 0.08
    });
    const snowTipMat = new THREE.MeshStandardMaterial({
      color: 0xdce8f5,
      roughness: 0.78
    });

    for (let i = 0; i < tiers; i++) {
      const r = 4.2 - i * 0.52;
      const h = 2.6 - i * 0.14;
      const y = 2.1 + i * 1.18;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 14), boughMat);
      cone.position.y = y;
      cone.rotation.y = i * 0.35;
      cone.castShadow = !isMobile;
      cone.receiveShadow = true;
      group.add(cone);

      const snow = new THREE.Mesh(new THREE.ConeGeometry(r * 0.86, h * 0.25, 14), snowTipMat);
      snow.position.y = y + h * 0.37;
      group.add(snow);
    }

    // Golden garland spiral
    const spiralPts = [];
    for (let i = 0; i <= 140; i++) {
      const t = i / 140;
      const angle = t * Math.PI * 10;
      const y = 1.4 + t * 8.4;
      const r = (1 - t * 0.86) * 4.1;
      spiralPts.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
    }
    const garlandCurve = new THREE.CatmullRomCurve3(spiralPts);
    const garland = new THREE.Mesh(
      new THREE.TubeGeometry(garlandCurve, isMobile ? 90 : 150, 0.055, 6, false),
      new THREE.MeshStandardMaterial({
        color: 0xd8b56d,
        emissive: 0x8f6b2c,
        emissiveIntensity: 0.45,
        metalness: 0.88,
        roughness: 0.22
      })
    );
    group.add(garland);

    // Hundreds of twinkling golden fairy lights
    const lightCount = isHero ? (isMobile ? 220 : 380) : 140;
    const lPos = new Float32Array(lightCount * 3);
    const lPhases = [];
    for (let i = 0; i < lightCount; i++) {
      const t = Math.random();
      const y = 1.2 + t * 8.8;
      const maxR = (1 - t * 0.88) * 4.25;
      const ang = Math.random() * Math.PI * 2;
      lPos[i * 3] = Math.cos(ang) * maxR;
      lPos[i * 3 + 1] = y;
      lPos[i * 3 + 2] = Math.sin(ang) * maxR;
      lPhases.push(Math.random() * Math.PI * 2);
    }
    const lGeo = new THREE.BufferGeometry();
    lGeo.setAttribute('position', new THREE.BufferAttribute(lPos, 3));
    const lMat = new THREE.PointsMaterial({
      map: glowTex,
      color: 0xffe4a0,
      size: isHero ? 0.48 : 0.42,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.95
    });
    const lightsPts = new THREE.Points(lGeo, lMat);
    group.add(lightsPts);
    animated.fairyLights.push({ points: lightsPts, baseOpacity: 0.92, phase: Math.random() * 10 });

    // Ornate Baubles (Crimson, Champagne Gold, Pearl)
    const redMat = new THREE.MeshStandardMaterial({ color: 0xa51d32, metalness: 0.72, roughness: 0.2 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd8b56d, metalness: 0.88, roughness: 0.16 });
    const pearlMat = new THREE.MeshStandardMaterial({ color: 0xfff5e4, metalness: 0.4, roughness: 0.25 });
    const baubleGeo = new THREE.SphereGeometry(0.18, 12, 12);
    const bCount = isHero ? 56 : 28;
    for (let i = 0; i < bCount; i++) {
      const t = 0.08 + Math.random() * 0.78;
      const y = 1.4 + t * 8.1;
      const r = (1 - t * 0.84) * 3.9;
      const ang = i * 2.399 + Math.random() * 0.35;
      const mat = i % 3 === 0 ? redMat : (i % 3 === 1 ? goldMat : pearlMat);
      const b = new THREE.Mesh(baubleGeo, mat);
      b.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
      const s = 0.85 + Math.random() * 0.55;
      b.scale.setScalar(s);
      group.add(b);
      if (isHero) animated.heroOrnaments.push(b);
    }

    // Wrapped gifts around base
    const giftColors = [0xa51d32, 0xd8b56d, 0x0f3b2e, 0xf2e8d5];
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + 0.25;
      const dist = 2.0 + (i % 2) * 0.65;
      const gw = 0.75 + Math.random() * 0.45;
      const gh = 0.55 + Math.random() * 0.45;
      const gift = new THREE.Mesh(
        new THREE.BoxGeometry(gw, gh, gw * 0.9),
        new THREE.MeshStandardMaterial({ color: giftColors[i % giftColors.length], roughness: 0.45, metalness: 0.2 })
      );
      gift.position.set(Math.cos(ang) * dist, gh / 2, Math.sin(ang) * dist);
      gift.rotation.y = Math.random() * Math.PI;
      group.add(gift);

      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(gw + 0.04, gh + 0.04, 0.1),
        goldMat
      );
      gift.add(rib);
    }

    // Bethlehem Star topper
    const star = createStarMesh(glowTex, 1.05);
    star.position.y = 10.6;
    group.add(star);
    if (isHero) animated.starGroup = star;
    else animated.finaleStar = star;

    // Warm key light inside tree
    const tLight = new THREE.PointLight(0xffcf7a, isHero ? 2.4 : 2.1, 22);
    tLight.position.set(0, 5.2, 1.6);
    group.add(tLight);

    return group;
  }

  function buildHeroAndGround(glowTex) {
    // Continuous snowy ground plane spanning all 8 environments
    const groundGeo = new THREE.PlaneGeometry(180, 520, 48, 80);
    const pos = groundGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const edgeLift = Math.max(0, Math.abs(x) - 18) * 0.08;
      pos.setZ(i, Math.sin(x * 0.12) * Math.cos(y * 0.05) * 0.35 + edgeLift);
    }
    groundGeo.computeVertexNormals();
    const ground = new THREE.Mesh(
      groundGeo,
      new THREE.MeshStandardMaterial({
        color: 0xdce7f2,
        roughness: 0.72,
        metalness: 0.12
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.05, -185);
    ground.receiveShadow = true;
    scene.add(ground);

    // Hero Grand Tree
    const heroTree = createGrandChristmasTree(0, 0, 1.05, glowTex, true);
    scene.add(heroTree);

    // Background Christmas Village around Hero
    scene.add(createCottage(-10.5, -10, 0.45, 1.05, 0x3b2c24, glowTex));
    scene.add(createCottage(10.8, -11, -0.5, 1.0, 0x2c323a, glowTex));
    scene.add(createCottage(-16.5, -4, 0.7, 0.9, 0x322823, glowTex));
    scene.add(createCottage(16.2, -3.5, -0.65, 0.92, 0x382a23, glowTex));

    const pines = [
      [-6.5, -5.5, 1.1], [6.8, -6.2, 1.18], [-12.2, -2.5, 1.3],
      [12.5, -2.2, 1.25], [-8.5, 4.2, 0.85], [8.8, 3.8, 0.8],
      [-4.2, -13, 1.35], [4.5, -14, 1.28], [0, -17, 1.45]
    ];
    pines.forEach(([x, z, s]) => scene.add(createPineTree(x, z, s)));

    // Ambient moonlight for Hero
    const moon = new THREE.DirectionalLight(0xc8dcf8, 0.95);
    moon.position.set(-14, 24, 18);
    moon.castShadow = !isMobile;
    scene.add(moon);
  }

  // CHAPTER 01: Ancient Rome (z = -52)
  function buildChapter1Rome(glowTex) {
    const g = new THREE.Group();
    g.position.set(0, 0, -52);

    const marble = new THREE.MeshStandardMaterial({ color: 0xddd4c2, roughness: 0.62, metalness: 0.08 });
    const darkMarble = new THREE.MeshStandardMaterial({ color: 0x9b907f, roughness: 0.72 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd8b56d, metalness: 0.9, roughness: 0.22, emissive: 0x4d3510, emissiveIntensity: 0.4 });

    // Raised stone plaza
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(16, 17, 0.4, 32), darkMarble);
    plaza.position.y = 0.2;
    g.add(plaza);

    // Roman Colonnade on right side (framing left-aligned card)
    const cx = 4.2;
    for (let i = 0; i < 6; i++) {
      const angle = (i / 5) * Math.PI * 0.7 - Math.PI * 0.25;
      const colX = cx + Math.cos(angle) * 6.2;
      const colZ = Math.sin(angle) * 5.2 - 3.5;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 7.6, 12), marble);
      col.position.set(colX, 4.0, colZ);
      g.add(col);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.42, 1.25), marble);
      cap.position.set(colX, 7.9, colZ);
      g.add(cap);
    }

    // Triumphal Arch silhouette
    const archGroup = new THREE.Group();
    archGroup.position.set(5.5, 0, -5);
    archGroup.rotation.y = -0.25;
    const pillarL = new THREE.Mesh(new THREE.BoxGeometry(2.2, 7.8, 2.2), marble);
    pillarL.position.set(-3.2, 3.9, 0);
    const pillarR = pillarL.clone();
    pillarR.position.x = 3.2;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(9.2, 1.9, 2.6), marble);
    lintel.position.set(0, 8.6, 0);
    const domeRing = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.35, 10, 24, Math.PI), marble);
    domeRing.position.set(0, 6.2, 0);
    archGroup.add(pillarL, pillarR, lintel, domeRing);
    g.add(archGroup);

    // Celestial Winter Solstice Bronze Ring overhead
    const solsticeRing = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.08, 12, 64), goldMat);
    solsticeRing.position.set(5.2, 5.2, -1.0);
    solsticeRing.rotation.x = 0.35;
    g.add(solsticeRing);
    animated.solsticeRing = solsticeRing;

    // Floating embossed golden Roman aurei coins
    for (let i = 0; i < 6; i++) {
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 24), goldMat);
      coin.rotation.x = Math.PI / 2;
      coin.position.set(2.8 + (i % 3) * 2.1, 2.2 + Math.floor(i / 3) * 1.9, -0.5 + (i % 2) * 1.2);
      g.add(coin);
      animated.coins.push(coin);
    }

    // Glowing oil braziers
    [-2.5, 9.5].forEach((bx) => {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.32, 0.6, 10), new THREE.MeshStandardMaterial({ color: 0x3b2c1e, metalness: 0.7, roughness: 0.4 }));
      bowl.position.set(bx, 1.4, 0.5);
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.4, 8), new THREE.MeshStandardMaterial({ color: 0x2c2016, metalness: 0.75 }));
      stand.position.set(bx, 0.7, 0.5);
      const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff9f45, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      flame.position.set(bx, 2.05, 0.5);
      flame.scale.set(2.2, 2.2, 1);
      g.add(stand, bowl, flame);
      animated.candles.push({ sprite: flame, base: 2.2, phase: bx });
    });

    const romeLight = new THREE.PointLight(0xffb566, 2.8, 28);
    romeLight.position.set(4.5, 6.2, 2.5);
    g.add(romeLight);

    scene.add(g);
  }

  // CHAPTER 02: Historical European Village (z = -104)
  function buildChapter2Tree(glowTex) {
    const g = new THREE.Group();
    g.position.set(0, 0, -104);

    // Half-timbered Alsace cottages (left-side focus for right-aligned card)
    g.add(createCottage(-7.5, -4, 0.55, 1.25, 0x4c3728, glowTex));
    g.add(createCottage(-12.2, 1.5, 0.9, 1.05, 0x3b2f28, glowTex));
    g.add(createCottage(-2.0, -9.5, 0.15, 1.1, 0x433228, glowTex));

    // Historical Guildhall Square Evergreen with wax candles & apples
    const histTree = new THREE.Group();
    histTree.position.set(-4.6, 0, 1.2);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.38, 1.4, 10),
      new THREE.MeshStandardMaterial({ color: 0x342116, roughness: 0.9 })
    );
    trunk.position.y = 0.7;
    histTree.add(trunk);

    const boughMat = new THREE.MeshStandardMaterial({ color: 0x0e3325, roughness: 0.85 });
    for (let i = 0; i < 6; i++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(3.2 - i * 0.42, 2.0 - i * 0.1, 10), boughMat);
      c.position.y = 1.7 + i * 1.02;
      histTree.add(c);
    }

    // Crimson apples & paper roses
    const appleMat = new THREE.MeshStandardMaterial({ color: 0xa51d32, roughness: 0.35, metalness: 0.1 });
    for (let i = 0; i < 24; i++) {
      const t = 0.12 + (i / 24) * 0.72;
      const ang = i * 2.1;
      const r = (1 - t * 0.82) * 3.05;
      const apple = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), appleMat);
      apple.position.set(Math.cos(ang) * r, 1.5 + t * 6.0, Math.sin(ang) * r);
      histTree.add(apple);

      if (i % 2 === 0) {
        const taper = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.035, 0.32, 6),
          new THREE.MeshStandardMaterial({ color: 0xfff3d6, roughness: 0.6 })
        );
        taper.position.set(Math.cos(ang + 0.3) * (r + 0.12), apple.position.y + 0.25, Math.sin(ang + 0.3) * (r + 0.12));
        const flame = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: glowTex, color: 0xffd27a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        flame.position.set(0, 0.24, 0);
        flame.scale.set(0.65, 0.65, 1);
        taper.add(flame);
        histTree.add(taper);
        animated.candles.push({ sprite: flame, base: 0.65, phase: i * 1.3 });
      }
    }
    g.add(histTree);

    const light = new THREE.PointLight(0xffcb78, 2.6, 26);
    light.position.set(-4.2, 4.5, 4.0);
    g.add(light);

    scene.add(g);
  }

  // CHAPTER 03: Mediterranean Myra (z = -156)
  function buildChapter3Myra(glowTex) {
    const g = new THREE.Group();
    g.position.set(0, 0, -156);

    const stone = new THREE.MeshStandardMaterial({ color: 0xcab89e, roughness: 0.78 });
    const terracotta = new THREE.MeshStandardMaterial({ color: 0x8f4e39, roughness: 0.85 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6c373, metalness: 0.92, roughness: 0.18, emissive: 0x6b4b12, emissiveIntensity: 0.35 });

    // Basilica & Dome (right side framing)
    const basilica = new THREE.Group();
    basilica.position.set(5.6, 0, -4.5);
    const hall = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.8, 6.5), stone);
    hall.position.y = 2.4;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.8, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), terracotta);
    dome.position.y = 4.8;
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.3, 0.14), goldMat);
    crossV.position.y = 8.1;
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.14, 0.14), goldMat);
    crossH.position.y = 8.35;
    basilica.add(hall, dome, crossV, crossH);
    g.add(basilica);

    // Warm arched arcade
    for (let i = 0; i < 3; i++) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.24, 10, 20, Math.PI), stone);
      arch.position.set(2.4 + i * 3.1, 2.2, 0.2);
      g.add(arch);
      const lantern = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: glowTex, color: 0xffc66d, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      lantern.position.set(2.4 + i * 3.1, 2.65, 0.2);
      lantern.scale.set(1.9, 1.9, 1);
      g.add(lantern);
      animated.lanterns.push({ sprite: lantern, baseY: 2.65, phase: i * 1.9 });
    }

    // Three radiant gold spheres symbolizing the dowry legend
    for (let i = 0; i < 3; i++) {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 24), goldMat);
      sp.position.set(3.4 + i * 1.4, 1.9 + (i === 1 ? 0.55 : 0), 2.8);
      g.add(sp);
      animated.dowrySpheres.push({ mesh: sp, baseY: sp.position.y, phase: i * 2.1 });
    }

    // Cypress silhouettes
    [1.0, 9.6, 11.4].forEach((cx, idx) => {
      const cy = new THREE.Mesh(
        new THREE.ConeGeometry(0.75, 6.2 + (idx % 2) * 1.2, 10),
        new THREE.MeshStandardMaterial({ color: 0x0c2419, roughness: 0.9 })
      );
      cy.position.set(cx, 3.1, -2.5 - idx * 0.6);
      g.add(cy);
    });

    const light = new THREE.PointLight(0xffb86c, 2.9, 30);
    light.position.set(5.2, 4.8, 3.6);
    g.add(light);

    scene.add(g);
  }

  // CHAPTER 04: Silent Night, Oberndorf 1818 (z = -208)
  function buildChapter4SilentNight(glowTex) {
    const g = new THREE.Group();
    g.position.set(0, 0, -208);

    // Octagonal St. Nicholas / Silent Night Chapel silhouette (left-side focus)
    const chapel = new THREE.Group();
    chapel.position.set(-5.8, 0, -3.5);
    const plaster = new THREE.MeshStandardMaterial({ color: 0xe6e3dc, roughness: 0.85 });
    const slate = new THREE.MeshStandardMaterial({ color: 0x1e2b36, roughness: 0.65 });
    const glowWin = new THREE.MeshStandardMaterial({ color: 0xffd280, emissive: 0xffa838, emissiveIntensity: 1.6 });

    const walls = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 4.8, 8), plaster);
    walls.position.y = 2.4;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.75, 3.4, 8), slate);
    roof.position.y = 6.5;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.72, 2.8, 8), slate);
    spire.position.y = 9.4;
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 2.1), glowWin);
    win.position.set(0, 2.35, 3.05);
    const winL = win.clone();
    winL.position.set(-2.1, 2.35, 2.1);
    winL.rotation.y = -Math.PI / 4;
    const winR = win.clone();
    winR.position.set(2.1, 2.35, 2.1);
    winR.rotation.y = Math.PI / 4;

    chapel.add(walls, roof, spire, win, winL, winR);
    g.add(chapel);

    // Floating illuminated musical manuscript
    const msTex = createManuscriptTexture();
    const manuscript = new THREE.Mesh(
      new THREE.PlaneGeometry(2.5, 3.15),
      new THREE.MeshStandardMaterial({ map: msTex, side: THREE.DoubleSide, roughness: 0.6, emissive: 0x3b2a14, emissiveIntensity: 0.35 })
    );
    manuscript.position.set(-3.0, 3.4, 2.8);
    manuscript.rotation.y = 0.35;
    g.add(manuscript);
    animated.manuscript = manuscript;

    // Sculpted wooden acoustic guitar silhouette (Joseph Mohr's accompaniment)
    const guitar = new THREE.Group();
    guitar.position.set(-6.0, 2.8, 2.4);
    guitar.rotation.z = -0.32;
    const wood = new THREE.MeshStandardMaterial({ color: 0x7b4825, roughness: 0.45, metalness: 0.12 });
    const darkWood = new THREE.MeshStandardMaterial({ color: 0x2a180d, roughness: 0.6 });
    const lowerBout = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.32, 24), wood);
    lowerBout.rotation.x = Math.PI / 2;
    const upperBout = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.32, 24), wood);
    upperBout.rotation.x = Math.PI / 2;
    upperBout.position.y = 0.95;
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.35, 16), darkWood);
    hole.rotation.x = Math.PI / 2;
    hole.position.y = 0.8;
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.9, 0.1), darkWood);
    neck.position.y = 2.15;
    guitar.add(lowerBout, upperBout, hole, neck);
    g.add(guitar);
    animated.guitarGroup = guitar;

    // Alpine pines flanking chapel
    g.add(createPineTree(-10.5, -5.5, 1.25));
    g.add(createPineTree(-1.8, -7.2, 1.05));

    const light = new THREE.PointLight(0xffcf88, 2.7, 28);
    light.position.set(-4.5, 4.2, 4.8);
    g.add(light);

    scene.add(g);
  }

  // CHAPTER 05: Victorian Study & First Christmas Card (z = -260)
  function buildChapter5Victorian(glowTex) {
    const g = new THREE.Group();
    g.position.set(0, 0, -260);

    const mahogany = new THREE.MeshStandardMaterial({ color: 0x3b1e16, roughness: 0.42, metalness: 0.14 });
    const brass = new THREE.MeshStandardMaterial({ color: 0xd8b56d, metalness: 0.88, roughness: 0.22 });
    const crimson = new THREE.MeshStandardMaterial({ color: 0x8f1b2e, roughness: 0.55 });

    // Mahogany writing desk (right side framing)
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.32, 3.8), mahogany);
    deskTop.position.set(5.0, 2.0, -0.5);
    g.add(deskTop);
    const legGeo = new THREE.BoxGeometry(0.38, 2.0, 0.38);
    [[-3.2, -1.4], [3.2, -1.4], [-3.2, 1.4], [3.2, 1.4]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, mahogany);
      leg.position.set(5.0 + lx, 1.0, -0.5 + lz);
      g.add(leg);
    });

    // Brass Desk Lamp / Candle Glow
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 0.2, 16), brass);
    lampBase.position.set(7.4, 2.26, -0.9);
    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 10), brass);
    lampStem.position.set(7.4, 3.0, -0.9);
    const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.72, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0x0f3d2e, side: THREE.DoubleSide, roughness: 0.35 }));
    lampShade.position.set(7.4, 3.65, -0.9);
    const lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffd280, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    lampGlow.position.set(7.4, 3.2, -0.9);
    lampGlow.scale.set(3.2, 3.2, 1);
    g.add(lampBase, lampStem, lampShade, lampGlow);
    animated.candles.push({ sprite: lampGlow, base: 3.2, phase: 4.1 });

    // Wax Seal & Inkwell
    const waxStamp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.65, 16), crimson);
    waxStamp.position.set(2.8, 2.48, 0.3);
    g.add(waxStamp);

    // Floating fanned vintage Christmas cards (1843 inspired)
    for (let i = 0; i < 4; i++) {
      const tex = createCardTexture(i % 3);
      const card = new THREE.Mesh(
        new THREE.BoxGeometry(2.35, 1.75, 0.04),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.05 })
      );
      card.position.set(2.4 + i * 1.45, 3.7 + (i % 2) * 0.75, 0.8 + (i % 2) * 0.65);
      card.rotation.y = -0.35 + i * 0.22;
      card.rotation.z = (i - 1.5) * 0.08;
      g.add(card);
      animated.cards.push({ mesh: card, baseY: card.position.y, phase: i * 1.4 });
    }

    const light = new THREE.PointLight(0xffc978, 3.0, 26);
    light.position.set(5.2, 4.8, 2.8);
    g.add(light);

    scene.add(g);
  }

  // CHAPTER 06: Christmas Truce of 1914 (z = -312) — Respectful & Quiet
  function buildChapter6Truce(glowTex) {
    const g = new THREE.Group();
    g.position.set(0, 0, -312);

    const earth = new THREE.MeshStandardMaterial({ color: 0x3b3630, roughness: 0.96 });
    const frostWood = new THREE.MeshStandardMaterial({ color: 0x4b4238, roughness: 0.95 });
    const sandbagMat = new THREE.MeshStandardMaterial({ color: 0x6b6458, roughness: 0.92 });

    // Low opposing parapet ridges framing quiet No Man's Land
    for (let row = 0; row < 2; row++) {
      const zOff = row === 0 ? 1.8 : -5.6;
      for (let i = 0; i < 12; i++) {
        const bag = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 0.55), sandbagMat);
        bag.position.set(-10.5 + i * 1.05, 0.35 + (i % 2) * 0.28, zOff + Math.sin(i * 0.7) * 0.3);
        bag.rotation.y = (i % 3 - 1) * 0.12;
        g.add(bag);
      }
      // Subtle warm storm lanterns placed quietly on the parapet
      [-6.5, -2.5].forEach((lx) => {
        const lantern = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: glowTex, color: 0xffd185, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.78 })
        );
        lantern.position.set(lx, 1.08, zOff);
        lantern.scale.set(1.5, 1.5, 1);
        g.add(lantern);
        animated.candles.push({ sprite: lantern, base: 1.5, phase: lx + zOff });
      });
    }

    // Wooden duckboard path between lines
    for (let i = 0; i < 6; i++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.5), frostWood);
      plank.position.set(-4.5, 0.04, 0.2 - i * 0.9);
      g.add(plank);
    }

    // Bare winter tree silhouettes
    [-11.2, -1.5, -8.8].forEach((tx, idx) => {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.32, 5.8 - idx * 0.6, 8), earth);
      trunk.position.set(tx, 2.7, -7.2 + idx * 1.1);
      trunk.rotation.z = (idx - 1) * 0.08;
      g.add(trunk);
    });

    // Single quiet wooden memorial cross in soft distant light
    const crossG = new THREE.Group();
    crossG.position.set(-5.2, 0, -2.2);
    const cv = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.6, 0.14), frostWood);
    cv.position.y = 1.3;
    const ch = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 0.14), frostWood);
    ch.position.y = 2.0;
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTex, color: 0xe6ecf5, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.34 })
    );
    halo.position.y = 1.9;
    halo.scale.set(4.5, 4.5, 1);
    crossG.add(cv, ch, halo);
    g.add(crossG);

    const light = new THREE.PointLight(0xb8cbe0, 1.5, 28);
    light.position.set(-4.8, 5.2, 2.2);
    g.add(light);

    scene.add(g);
  }

  // FINAL SCENE: Panoramic Christmas Village (z = -368)
  function buildFinaleVillage(glowTex) {
    const g = new THREE.Group();
    g.position.set(0, 0, -368);

    const tree = createGrandChristmasTree(0, 0, 1.15, glowTex, false);
    g.add(tree);

    g.add(createCottage(-10.5, -5.5, 0.52, 1.05, 0x3b2c24, glowTex));
    g.add(createCottage(10.5, -5.5, -0.52, 1.05, 0x2c323a, glowTex));
    g.add(createCottage(-16.0, 2.5, 0.85, 0.92, 0x322823, glowTex));
    g.add(createCottage(16.0, 2.5, -0.85, 0.92, 0x382a23, glowTex));

    const pines = [[-6.5, -8.2, 1.25], [6.5, -8.2, 1.25], [-13, -10, 1.4], [13, -10, 1.4], [0, -14, 1.55]];
    pines.forEach(([x, z, s]) => g.add(createPineTree(x, z, s)));

    // Distant shooting star streak
    const ss = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTex, color: 0xfff3cc, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })
    );
    ss.scale.set(2.8, 0.55, 1);
    ss.position.set(-22, 14, -18);
    g.add(ss);
    animated.shootingStar = ss;

    scene.add(g);
  }

  function buildParticles(snowTex, glowTex) {
    const count = isMobile ? 950 : 2300;
    const pos = new Float32Array(count * 3);
    const vel = [];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 90;
      pos[i * 3 + 1] = Math.random() * 28;
      pos[i * 3 + 2] = 24 - Math.random() * 430;
      vel.push({ y: 0.9 + Math.random() * 1.4, x: (Math.random() - 0.5) * 0.45, p: Math.random() * Math.PI * 2 });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      map: snowTex,
      color: 0xf5faff,
      size: isMobile ? 0.36 : 0.42,
      transparent: true,
      opacity: 0.85,
      depthWrite: false
    });
    const snow = new THREE.Points(geo, mat);
    snow.userData.vel = vel;
    scene.add(snow);
    animated.snow = snow;

    // Subtle golden ambient stardust
    const dCount = isMobile ? 260 : 520;
    const dPos = new Float32Array(dCount * 3);
    for (let i = 0; i < dCount; i++) {
      dPos[i * 3] = (Math.random() - 0.5) * 70;
      dPos[i * 3 + 1] = 1.5 + Math.random() * 16;
      dPos[i * 3 + 2] = 18 - Math.random() * 420;
    }
    const dGeo = new THREE.BufferGeometry();
    dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    const dust = new THREE.Points(
      dGeo,
      new THREE.PointsMaterial({
        map: glowTex,
        color: 0xd8b56d,
        size: 0.32,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.55
      })
    );
    scene.add(dust);
    animated.stardust = dust;

    // Starry sky dome points
    const sCount = 900;
    const sPos = new Float32Array(sCount * 3);
    for (let i = 0; i < sCount; i++) {
      sPos[i * 3] = (Math.random() - 0.5) * 260;
      sPos[i * 3 + 1] = 16 + Math.random() * 68;
      sPos[i * 3 + 2] = 30 - Math.random() * 460;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    scene.add(new THREE.Points(sGeo, new THREE.PointsMaterial({ color: 0xfff5e4, size: 0.52, transparent: true, opacity: 0.72 })));

    // Sparkle burst system for interactive ornament click
    const spCount = 48;
    const spPos = new Float32Array(spCount * 3);
    const spGeo = new THREE.BufferGeometry();
    spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
    const spMat = new THREE.PointsMaterial({
      map: glowTex,
      color: 0xffe49e,
      size: 0.65,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0
    });
    const sparkles = new THREE.Points(spGeo, spMat);
    scene.add(sparkles);
    animated.sparkles = sparkles;
  }

  function triggerSparkle(worldPos) {
    if (!animated.sparkles) return;
    const arr = animated.sparkles.geometry.attributes.position.array;
    animated.sparkleVel = [];
    for (let i = 0; i < arr.length / 3; i++) {
      arr[i * 3] = worldPos.x;
      arr[i * 3 + 1] = worldPos.y;
      arr[i * 3 + 2] = worldPos.z;
      animated.sparkleVel.push({
        x: (Math.random() - 0.5) * 5.2,
        y: (Math.random() - 0.2) * 5.2,
        z: (Math.random() - 0.5) * 5.2
      });
    }
    animated.sparkles.geometry.attributes.position.needsUpdate = true;
    animated.sparkleLife = 1.0;
    animated.sparkles.material.opacity = 1;
  }

  function checkOrnamentClick(clientX, clientY) {
    if (!camera || !animated.heroOrnaments.length) return;
    pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
    pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(animated.heroOrnaments, false);
    if (hits.length > 0) {
      triggerSparkle(hits[0].point);
    }
  }

  function animate(now) {
    if (!running) return;
    rafId = requestAnimationFrame(animate);

    const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
    lastTime = now;
    const t = now * 0.001;

    // Smooth mouse parallax
    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;

    // Subtle organic breathing motion
    const px = mouse.x * (isMobile ? 0.2 : 1.05) + Math.sin(t * 0.32) * 0.18;
    const py = mouse.y * (isMobile ? 0.15 : 0.65) + Math.cos(t * 0.26) * 0.12;

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, camTarget.x + px, 0.08);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, camTarget.y + py, 0.08);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, camTarget.z, 0.08);

    currentLook.x = THREE.MathUtils.lerp(currentLook.x, lookTarget.x, 0.08);
    currentLook.y = THREE.MathUtils.lerp(currentLook.y, lookTarget.y, 0.08);
    currentLook.z = THREE.MathUtils.lerp(currentLook.z, lookTarget.z, 0.08);
    camera.lookAt(currentLook);

    // Apply interpolated mood
    scene.background.copy(mood.bg);
    scene.fog.color.copy(mood.fog);
    scene.fog.density = mood.fogDensity;

    // Snowfall drift
    if (animated.snow) {
      const arr = animated.snow.geometry.attributes.position.array;
      const vels = animated.snow.userData.vel;
      for (let i = 0; i < vels.length; i++) {
        arr[i * 3 + 1] -= vels[i].y * dt;
        arr[i * 3] += Math.sin(t * 0.6 + vels[i].p) * vels[i].x * dt;
        if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] = 27;
      }
      animated.snow.geometry.attributes.position.needsUpdate = true;
    }

    // Gentle stardust shimmer
    if (animated.stardust) {
      animated.stardust.material.opacity = 0.42 + Math.sin(t * 1.1) * 0.14;
    }

    // Twinkling tree fairy lights
    animated.fairyLights.forEach((fl) => {
      fl.points.material.opacity = fl.baseOpacity - 0.15 + Math.sin(t * 2.1 + fl.phase) * 0.14;
    });

    // Flickering candles / lanterns / braziers
    animated.candles.forEach((c) => {
      const s = c.base + Math.sin(t * 6.5 + c.phase) * (c.base * 0.08) + Math.cos(t * 11 + c.phase) * (c.base * 0.04);
      c.sprite.scale.set(s, s, 1);
    });

    // Hero & Finale Stars
    if (animated.starGroup) animated.starGroup.rotation.y = t * 0.45;
    if (animated.finaleStar) animated.finaleStar.rotation.y = -t * 0.4;

    // Chapter 01 Rome coins & solstice ring
    animated.coins.forEach((c, idx) => {
      c.rotation.z = t * 0.8 + idx;
      c.position.y += Math.sin(t * 1.4 + idx) * 0.002;
    });
    if (animated.solsticeRing) animated.solsticeRing.rotation.z = t * 0.18;

    // Chapter 03 Lanterns & gold spheres
    animated.lanterns.forEach((l) => {
      l.sprite.position.y = l.baseY + Math.sin(t * 1.2 + l.phase) * 0.09;
    });
    animated.dowrySpheres.forEach((s) => {
      s.mesh.position.y = s.baseY + Math.sin(t * 1.5 + s.phase) * 0.18;
    });

    // Chapter 04 Silent Night guitar & manuscript
    if (animated.manuscript) {
      animated.manuscript.position.y = 3.4 + Math.sin(t * 1.1) * 0.14;
      animated.manuscript.rotation.y = 0.35 + Math.sin(t * 0.6) * 0.12;
    }
    if (animated.guitarGroup) {
      animated.guitarGroup.rotation.y = Math.sin(t * 0.55) * 0.35;
      animated.guitarGroup.position.y = 2.8 + Math.cos(t * 1.0) * 0.1;
    }

    // Chapter 05 Victorian Cards
    animated.cards.forEach((c) => {
      c.mesh.position.y = c.baseY + Math.sin(t * 1.1 + c.phase) * 0.12;
    });

    // Finale shooting star cycle
    if (animated.shootingStar) {
      const cycle = (t * 0.16) % 1;
      if (cycle < 0.25) {
        const p = cycle / 0.25;
        animated.shootingStar.position.set(-28 + p * 56, 17 - p * 8, -18);
        animated.shootingStar.material.opacity = Math.sin(p * Math.PI) * 0.9;
      } else {
        animated.shootingStar.material.opacity = 0;
      }
    }

    // Interactive ornament sparkle burst decay
    if (animated.sparkleLife > 0 && animated.sparkles) {
      animated.sparkleLife = Math.max(0, animated.sparkleLife - dt * 1.25);
      const arr = animated.sparkles.geometry.attributes.position.array;
      for (let i = 0; i < animated.sparkleVel.length; i++) {
        arr[i * 3] += animated.sparkleVel[i].x * dt;
        arr[i * 3 + 1] += animated.sparkleVel[i].y * dt;
        arr[i * 3 + 2] += animated.sparkleVel[i].z * dt;
        animated.sparkleVel[i].y -= 3.2 * dt;
      }
      animated.sparkles.geometry.attributes.position.needsUpdate = true;
      animated.sparkles.material.opacity = animated.sparkleLife;
    }

    renderer.render(scene, camera);
  }

  function handleResize() {
    isMobile = window.innerWidth <= 768;
    if (!camera || !renderer) return;
    camera.fov = isMobile ? 58 : 48;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
  }

  function init(canvasEl, onProgress) {
    container = canvasEl;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: !isMobile, powerPreference: 'high-performance' });
    } catch (e) {
      return false;
    }

    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.shadowMap.enabled = !isMobile;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    scene = new THREE.Scene();
    scene.background = new THREE.Color('#071426');
    scene.fog = new THREE.FogExp2('#071426', 0.017);

    camera = new THREE.PerspectiveCamera(isMobile ? 58 : 48, window.innerWidth / window.innerHeight, 0.1, 220);
    camera.position.set(0, 4.6, isMobile ? 21 : 16.5);

    const hemi = new THREE.HemisphereLight(0x8bb4e8, 0x16221c, 0.72);
    scene.add(hemi);

    const glowTex = createGlowTexture();
    const snowTex = createSnowTexture();

    if (onProgress) onProgress(18);
    buildHeroAndGround(glowTex);
    if (onProgress) onProgress(36);
    buildChapter1Rome(glowTex);
    if (onProgress) onProgress(50);
    buildChapter2Tree(glowTex);
    if (onProgress) onProgress(64);
    buildChapter3Myra(glowTex);
    if (onProgress) onProgress(76);
    buildChapter4SilentNight(glowTex);
    if (onProgress) onProgress(86);
    buildChapter5Victorian(glowTex);
    if (onProgress) onProgress(92);
    buildChapter6Truce(glowTex);
    buildFinaleVillage(glowTex);
    buildParticles(snowTex, glowTex);
    if (onProgress) onProgress(100);

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', (e) => {
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = -(e.clientY / window.innerHeight) * 2 + 1;
    }, { passive: true });

    canvasEl.addEventListener('click', (e) => checkOrnamentClick(e.clientX, e.clientY));

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        running = false;
        if (rafId) cancelAnimationFrame(rafId);
      } else {
        running = true;
        lastTime = performance.now();
        rafId = requestAnimationFrame(animate);
      }
    });

    lastTime = performance.now();
    rafId = requestAnimationFrame(animate);
    return true;
  }

  return {
    init,
    camTarget,
    lookTarget,
    mood,
    getIsMobile: () => isMobile
  };
})();
