// Dust2-inspired map layout for CS2 clone
// Map is 1024x768 pixels (matches canvas)

const MAP_W = 1024;
const MAP_H = 768;

// Tile size for collision grid
const TILE = 32;

// Map data: 0=floor, 1=wall, 2=A-site, 3=B-site, 4=T-spawn, 5=CT-spawn
// Map is drawn programmatically, not from a grid

const MAP = {
  width: MAP_W,
  height: MAP_H,

  // Spawn areas
  spawnT:  { x: 80,  y: 640, w: 140, h: 100 },
  spawnCT: { x: 810, y: 80,  w: 140, h: 100 },

  // Bomb sites
  siteA: { x: 720, y: 540, w: 160, h: 160, label: 'A' },
  siteB: { x: 100, y: 80,  w: 160, h: 160, label: 'B' },

  // Wall list: { x, y, w, h }
  walls: [
    // Outer border
    { x: 0,    y: 0,    w: MAP_W, h: 16 },   // top
    { x: 0,    y: MAP_H-16, w: MAP_W, h: 16 },// bottom
    { x: 0,    y: 0,    w: 16,   h: MAP_H },  // left
    { x: MAP_W-16, y: 0, w: 16, h: MAP_H },   // right

    // ── Mid walls / corridors ──
    // Horizontal divider — middle section
    { x: 240, y: 300, w: 200, h: 24 },
    { x: 580, y: 300, w: 200, h: 24 },

    // Vertical mid pillars
    { x: 480, y: 220, w: 24, h: 140 },
    { x: 480, y: 420, w: 24, h: 140 },

    // ── T-side structures ──
    // T spawn walls
    { x: 200, y: 570, w: 24, h: 180 },
    { x: 16,  y: 570, w: 180, h: 24 },

    // T long connector
    { x: 220, y: 480, w: 24, h: 120 },

    // Boxes at T-spawn entrance
    { x: 240, y: 600, w: 48, h: 48 },

    // Mid T boxes
    { x: 340, y: 350, w: 48, h: 48 },
    { x: 340, y: 560, w: 48, h: 100 },

    // ── A-site ──
    // A-site walls
    { x: 680, y: 460, w: 24, h: 220 },
    { x: 880, y: 460, w: 24, h: 220 },
    { x: 680, y: 460, w: 220, h: 24 },

    // A site boxes (cover)
    { x: 756, y: 560, w: 48, h: 48 },
    { x: 820, y: 612, w: 48, h: 48 },

    // Long A corridor wall
    { x: 580, y: 460, w: 120, h: 24 },

    // A ramp / short wall
    { x: 640, y: 340, w: 24, h: 140 },

    // CT mid box
    { x: 620, y: 200, w: 48, h: 48 },

    // ── B-site ──
    // B-site walls
    { x: 16,  y: 220, w: 24, h: 220 },
    { x: 260, y: 220, w: 24, h: 220 },
    { x: 16,  y: 220, w: 270, h: 24 },

    // B site boxes
    { x: 100, y: 260, w: 48, h: 48 },
    { x: 160, y: 320, w: 48, h: 48 },

    // B tunnel entrance
    { x: 260, y: 440, w: 24, h: 120 },
    { x: 260, y: 350, w: 120, h: 24 },

    // CT-spawn walls
    { x: 800, y: 16,  w: 24, h: 180 },
    { x: 800, y: 180, w: 196, h: 24 },

    // CT to B connector
    { x: 550, y: 100, w: 24, h: 120 },
    { x: 380, y: 100, w: 195, h: 24 },
    { x: 380, y: 100, w: 24, h: 140 },

    // Mid window box
    { x: 440, y: 300, w: 48, h: 24 },

    // Extra cover
    { x: 140, y: 450, w: 48, h: 48 },
    { x: 680, y: 150, w: 48, h: 48 },
  ],

  draw(ctx) {
    // Floor
    ctx.fillStyle = '#2a2a2a';
    ctx.fillRect(0, 0, MAP_W, MAP_H);

    // Spawn zones
    ctx.fillStyle = 'rgba(245, 166, 35, 0.08)';
    ctx.fillRect(this.spawnT.x, this.spawnT.y, this.spawnT.w, this.spawnT.h);
    ctx.fillStyle = 'rgba(91, 200, 245, 0.08)';
    ctx.fillRect(this.spawnCT.x, this.spawnCT.y, this.spawnCT.w, this.spawnCT.h);

    // Bomb sites
    ctx.fillStyle = 'rgba(255, 80, 80, 0.12)';
    ctx.fillRect(this.siteA.x, this.siteA.y, this.siteA.w, this.siteA.h);
    ctx.fillRect(this.siteB.x, this.siteB.y, this.siteB.w, this.siteB.h);

    ctx.font = 'bold 28px Arial';
    ctx.fillStyle = 'rgba(255,80,80,0.25)';
    ctx.textAlign = 'center';
    ctx.fillText('A', this.siteA.x + this.siteA.w/2, this.siteA.y + this.siteA.h/2 + 10);
    ctx.fillText('B', this.siteB.x + this.siteB.w/2, this.siteB.y + this.siteB.h/2 + 10);

    // Floor tile texture (subtle grid)
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 1;
    for (let x = 0; x < MAP_W; x += TILE) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, MAP_H); ctx.stroke();
    }
    for (let y = 0; y < MAP_H; y += TILE) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(MAP_W, y); ctx.stroke();
    }

    // Walls
    for (const w of this.walls) {
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(w.x + 3, w.y + 3, w.w, w.h);
      // Wall face
      ctx.fillStyle = '#4a4a4a';
      ctx.fillRect(w.x, w.y, w.w, w.h);
      // Wall highlight
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.fillRect(w.x, w.y, w.w, 4);
      ctx.fillRect(w.x, w.y, 4, w.h);
    }
  },

  // Returns true if the circle (cx,cy,r) collides with any wall
  collides(cx, cy, r) {
    for (const w of this.walls) {
      const nearX = Math.max(w.x, Math.min(cx, w.x + w.w));
      const nearY = Math.max(w.y, Math.min(cy, w.y + w.h));
      const dx = cx - nearX;
      const dy = cy - nearY;
      if (dx*dx + dy*dy < r*r) return true;
    }
    // Map bounds
    if (cx - r < 0 || cx + r > MAP_W || cy - r < 0 || cy + r > MAP_H) return true;
    return false;
  },

  // Raycast from (x1,y1) toward angle, returns distance to first wall hit
  raycast(x1, y1, angle, maxDist = 1200) {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const step = 4;
    for (let d = 0; d < maxDist; d += step) {
      const x = x1 + dx * d;
      const y = y1 + dy * d;
      if (x < 0 || x > MAP_W || y < 0 || y > MAP_H) return d;
      for (const w of this.walls) {
        if (x >= w.x && x <= w.x + w.w && y >= w.y && y <= w.y + w.h) return d;
      }
    }
    return maxDist;
  },

  // Check if rect is in A or B site
  inSite(x, y) {
    const s = this.siteA;
    if (x >= s.x && x <= s.x+s.w && y >= s.y && y <= s.y+s.h) return 'A';
    const b = this.siteB;
    if (x >= b.x && x <= b.x+b.w && y >= b.y && y <= b.y+b.h) return 'B';
    return null;
  },
};
