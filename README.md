# The Christmas Experience

An immersive, scroll-driven 3D Christmas storytelling website built with **Three.js**, **WebGL**, **GSAP ScrollTrigger**, and the **HTML5 Audio API**.

## Features
- **Full-Screen 3D Opening Scene:** Grand decorated Christmas tree, twinkling golden fairy lights, crimson & champagne-gold baubles (clickable for a sparkle burst), spiral garland, wrapped gifts, glowing Bethlehem star, snow-dusted village cottages, alpine pines, and drifting snowfall.
- **Six Historically Grounded 3D Chapters:**
  1. **Why December 25?** — Ancient Rome at night with colonnade, triumphal arch, oil braziers, golden Roman coins, and winter solstice celestial ring.
  2. **The Christmas Tree's Surprising Origins** — Half-timbered European village with candlelit historical evergreen.
  3. **The Story of Santa Claus** — Mediterranean town of Myra with domed basilica, warm brass lanterns, and three golden dowry spheres.
  4. **The Story Behind Silent Night** — Snowy Austrian village with octagonal chapel, floating 1818 musical manuscript, and acoustic guitar silhouette.
  5. **Who Started Sending Christmas Cards?** — Victorian study with mahogany desk, brass lamp, wax seal, and floating 1843-inspired cards.
  6. **The Christmas Truce of 1914** — Respectful Western Front winter scene with frost-dusted sandbag trenches, storm lanterns, and quiet memorial cross.
- **Heartwarming Finale:** Panoramic snowy winter village with replay button (smooth scroll to top without restarting music).
- **Integrated Background Music:** Pre-bundled with your supplied MP3 at `assets/audio/christmas-music.mp3` with autoplay attempt, cinematic entry overlay fallback, smooth fading, Play/Pause, Mute/Unmute, and session persistence.
- **Responsive & Optimized:** Adaptive particle counts, mobile camera framing, WebGL fallback, custom desktop cursor, reduced-motion respect, and visibility-change loop pausing.

## Project Structure
```
christmas-experience/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── audio.js
│   ├── scene.js
│   ├── animations.js
│   ├── interactions.js
│   └── main.js
├── assets/
│   ├── audio/
│   │   └── christmas-music.mp3
│   ├── textures/
│   ├── models/
│   └── images/
├── netlify.toml
├── vercel.json
└── README.md
```

## Replacing the Music File
Replace `assets/audio/christmas-music.mp3` with your own `.mp3` file using the same filename. No code changes are required.

## Local Preview
Serve the directory with any static HTTP server:
```bash
python3 -m http.server 8080
```
Then open `http://localhost:8080`.

## Deployment
No build step is required (pure static HTML/CSS/JS + CDN libraries).

- **Netlify:** Drag and drop the folder into Netlify Drop, or connect the repository (`netlify.toml` is preconfigured).
- **Vercel:** Run `vercel` in the project directory (`vercel.json` is preconfigured).
- **GitHub Pages:** Push to a repository and enable Pages from the root branch in **Settings → Pages**.
