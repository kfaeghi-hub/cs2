// Bomb (C4) mechanics
const BOMB_PLANT_TIME   = 3.2;  // seconds to plant
const BOMB_DEFUSE_TIME  = 10.0; // seconds to defuse (5 with kit)
const BOMB_TIMER        = 40.0; // seconds until explosion

class Bomb {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.carrier = null;   // Player carrying bomb

    this.planted   = false;
    this.defused   = false;
    this.exploded  = false;
    this.site      = null; // 'A' | 'B'

    this.timer     = BOMB_TIMER;
    this.plantProgress  = 0;
    this.defuseProgress = 0;

    this.planting  = false;
    this.defusing  = false;
    this.defuser   = null;

    this.beepTimer  = 0;
    this.beepInterval = 1.5;
  }

  reset() {
    this.planted = false;
    this.defused = false;
    this.exploded = false;
    this.site = null;
    this.timer = BOMB_TIMER;
    this.plantProgress = 0;
    this.defuseProgress = 0;
    this.planting = false;
    this.defusing = false;
    this.defuser = null;
    this.carrier = null;
    this.beepTimer = 0;
    this.beepInterval = 1.5;
  }

  assignCarrier(player) {
    this.carrier = player;
    player.hasBomb = true;
    this.x = player.x;
    this.y = player.y;
  }

  update(dt, entities, onExplode, onDefused) {
    if (this.carrier) {
      this.x = this.carrier.x;
      this.y = this.carrier.y;
    }

    if (this.planted && !this.defused && !this.exploded) {
      this.timer -= dt;
      this.beepTimer -= dt;

      // Beep gets faster as time runs out
      this.beepInterval = 1.5 * (this.timer / BOMB_TIMER);
      this.beepInterval = Math.max(0.1, this.beepInterval);

      if (this.beepTimer <= 0) {
        this.beepTimer = this.beepInterval;
        this._playBeep();
      }

      if (this.timer <= 0) {
        this.timer = 0;
        this.exploded = true;
        onExplode && onExplode(this.site);
        return;
      }

      // Defuse progress
      if (this.defusing && this.defuser && this.defuser.alive) {
        const dist = Math.hypot(this.defuser.x - this.x, this.defuser.y - this.y);
        if (dist < 60) {
          const time = this.defuser.hasKit ? BOMB_DEFUSE_TIME / 2 : BOMB_DEFUSE_TIME;
          this.defuseProgress += dt / time;
          if (this.defuseProgress >= 1) {
            this.defused = true;
            this.defusing = false;
            onDefused && onDefused(this.site);
          }
        } else {
          this.defuseProgress = Math.max(0, this.defuseProgress - dt * 2);
          this.defusing = false;
        }
      } else {
        this.defuseProgress = Math.max(0, this.defuseProgress - dt * 3);
      }
    }

    // Plant progress
    if (this.planting && this.carrier) {
      const site = MAP.inSite(this.carrier.x, this.carrier.y);
      if (site) {
        this.plantProgress += dt / BOMB_PLANT_TIME;
        if (this.plantProgress >= 1) {
          this.planted = true;
          this.planting = false;
          this.site = site;
          this.carrier.hasBomb = false;
          this.carrier = null;
          this.timer = BOMB_TIMER;
        }
      } else {
        this.planting = false;
        this.plantProgress = 0;
      }
    }
  }

  startPlant(player) {
    if (!this.carrier || this.carrier !== player) return;
    const site = MAP.inSite(player.x, player.y);
    if (!site) return;
    this.planting = true;
  }

  stopPlant() {
    this.planting = false;
    this.plantProgress = 0;
  }

  startDefuse(player) {
    if (!this.planted || this.defused || this.exploded) return;
    const dist = Math.hypot(player.x - this.x, player.y - this.y);
    if (dist > 60) return;
    this.defusing = true;
    this.defuser = player;
  }

  stopDefuse() {
    this.defusing = false;
    if (!this.defused) this.defuseProgress = Math.max(0, this.defuseProgress);
  }

  _playBeep() {
    // Web Audio API beep
    try {
      const ctx = window._audioCtx || (window._audioCtx = new (window.AudioContext || window.webkitAudioContext)());
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = this.timer < 10 ? 880 : 440;
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.08);
    } catch(e) {}
  }

  draw(ctx) {
    if (this.planted && !this.defused && !this.exploded) {
      // Draw planted bomb
      ctx.save();
      ctx.translate(this.x, this.y);

      const pulse = 0.7 + 0.3 * Math.sin(Date.now() * 0.01);
      ctx.fillStyle = `rgba(255,50,50,${pulse})`;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI*2);
      ctx.fill();

      ctx.strokeStyle = '#ff0000';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Defuse progress arc
      if (this.defuseProgress > 0) {
        ctx.strokeStyle = '#00ff88';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 16, -Math.PI/2, -Math.PI/2 + this.defuseProgress * Math.PI*2);
        ctx.stroke();
      }

      ctx.restore();

      // Bomb timer bar
      const bw = 120, bh = 8;
      const bx = this.x - bw/2;
      const by = this.y - 30;
      const ratio = this.timer / BOMB_TIMER;

      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
      ctx.fillStyle = ratio > 0.5 ? '#4caf50' : ratio > 0.25 ? '#ff9800' : '#f44336';
      ctx.fillRect(bx, by, bw * ratio, bh);

      ctx.font = 'bold 11px monospace';
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.fillText(this.timer.toFixed(1) + 's', this.x, by - 4);
    }

    // Plant progress
    if (this.planting && this.carrier) {
      const bw = 80;
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(this.x - bw/2 - 2, this.y - 40, bw + 4, 12);
      ctx.fillStyle = '#f5a623';
      ctx.fillRect(this.x - bw/2, this.y - 38, bw * this.plantProgress, 8);
      ctx.font = '10px Arial';
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.fillText('PLANTING', this.x, this.y - 44);
    }
  }
}
