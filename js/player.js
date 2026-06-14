// Player class — handles both human and bot entities
const PLAYER_R = 14;  // collision radius
const PLAYER_SPEED = 220; // px/s

class Player {
  constructor({ id, team, isBot = false, x, y }) {
    this.id = id;
    this.team = team;   // 'T' | 'CT'
    this.isBot = isBot;

    // Position & aim
    this.x = x;
    this.y = y;
    this.angle = team === 'T' ? 0 : Math.PI;
    this.velX = 0;
    this.velY = 0;

    // State
    this.hp = 100;
    this.armor = 0;
    this.alive = true;
    this.money = team === 'T' ? 800 : 800;

    // Weapons
    this.weapons = [];
    this.weaponIndex = 0;
    this.hasBomb = false;

    // Equip default knife + pistol
    this._equipDefaults();

    // Shooting state
    this.ammo = 0;
    this.reserve = 0;
    this.reloading = false;
    this.reloadTimer = 0;
    this.shootTimer = 0;   // time since last shot (cooldown)
    this.recoilAngle = 0;

    // Bot AI state
    this.botTarget = null;
    this.botMoveTimer = 0;
    this.botDestX = x;
    this.botDestY = y;
    this.botState = 'roam';  // 'roam' | 'chase' | 'plant' | 'defuse'
    this.botShootTimer = 0;
    this.botReactionDelay = 0.25 + Math.random() * 0.35;

    // Visual
    this.flashTimer = 0;
  }

  _equipDefaults() {
    const pistol = this.team === 'T' ? 'glock' : 'usp';
    this.weapons = [
      { ...WEAPONS.knife, currentAmmo: 1, reserveAmmo: 999 },
      { ...WEAPONS[pistol], currentAmmo: WEAPONS[pistol].mag, reserveAmmo: WEAPONS[pistol].reserve },
    ];
    this.weaponIndex = 1;
    this._syncAmmo();
  }

  get weapon() { return this.weapons[this.weaponIndex]; }

  _syncAmmo() {
    const w = this.weapon;
    if (w) {
      this.ammo = w.currentAmmo;
      this.reserve = w.reserveAmmo;
    }
  }

  buyWeapon(weaponId) {
    const def = WEAPONS[weaponId];
    if (!def || this.money < def.price) return false;
    if (def.team !== 'ANY' && def.team !== this.team) return false;

    // Check if already owned
    const existing = this.weapons.find(w => w.id === weaponId);
    if (existing) return false;

    // Replace existing in same slot or add
    const isRifle = ['ak47','m4a1','galil','famas','awp','nova','mp5','mac10'].includes(weaponId);
    const isPistol = ['p250','deagle'].includes(weaponId);

    if (isRifle) {
      // Slot 0 = knife, 1 = pistol, 2 = primary
      const idx = this.weapons.findIndex(w => w.id === weaponId);
      if (idx === -1) {
        const primaryIdx = this.weapons.findIndex(w =>
          ['ak47','m4a1','galil','famas','awp','nova','mp5','mac10'].includes(w.id)
        );
        if (primaryIdx !== -1) this.weapons[primaryIdx] = { ...def, currentAmmo: def.mag, reserveAmmo: def.reserve };
        else this.weapons.push({ ...def, currentAmmo: def.mag, reserveAmmo: def.reserve });
        this.weaponIndex = this.weapons.length - 1;
      }
    } else if (isPistol) {
      const pistolIdx = this.weapons.findIndex(w =>
        ['glock','usp','p250','deagle'].includes(w.id)
      );
      if (pistolIdx !== -1) this.weapons[pistolIdx] = { ...def, currentAmmo: def.mag, reserveAmmo: def.reserve };
      else this.weapons.splice(1, 0, { ...def, currentAmmo: def.mag, reserveAmmo: def.reserve });
      this.weaponIndex = pistolIdx !== -1 ? pistolIdx : 1;
    }

    this.money -= def.price;
    this._syncAmmo();
    return true;
  }

  switchWeapon(delta) {
    this.weaponIndex = (this.weaponIndex + delta + this.weapons.length) % this.weapons.length;
    this._syncAmmo();
    this.reloading = false;
  }

  takeDamage(dmg, bodyPart = 'body') {
    if (!this.alive) return 0;
    let actual = dmg;
    if (this.armor > 0) {
      // Armor absorbs a percentage based on weapon armor_pen
      // Here we already pre-calculate in bullet logic
    }
    this.hp -= actual;
    this.flashTimer = 0.12;
    if (this.hp <= 0) {
      this.hp = 0;
      this.alive = false;
    }
    return actual;
  }

  reload() {
    if (this.reloading) return;
    const w = this.weapon;
    if (!w || w.melee) return;
    if (w.currentAmmo === w.mag) return;
    if (w.reserveAmmo <= 0) return;
    this.reloading = true;
    this.reloadTimer = w.reload_time;
  }

  shoot() {
    if (!this.alive) return null;
    const w = this.weapon;
    if (!w) return null;
    if (this.reloading) return null;
    if (this.shootTimer > 0) return null;
    if (!w.melee && w.currentAmmo <= 0) {
      this.reload();
      return null;
    }

    const interval = 60 / w.rate;
    this.shootTimer = interval;

    if (!w.melee) {
      w.currentAmmo--;
      this.ammo = w.currentAmmo;
    }

    // Apply recoil
    this.recoilAngle += (Math.random() - 0.5) * w.recoil * 0.04;

    const shots = [];
    for (let p = 0; p < w.pellets; p++) {
      const isMoving = Math.abs(this.velX) + Math.abs(this.velY) > 10;
      const acc = isMoving ? w.move_accuracy : w.accuracy;
      const spreadRad = ((1 - acc) * w.spread * Math.PI) / 180;
      const angle = this.angle + this.recoilAngle + (Math.random() - 0.5) * spreadRad;
      shots.push({ x: this.x, y: this.y, angle, weapon: w, shooter: this });
    }

    if (w.currentAmmo === 0 && w.reserveAmmo > 0) {
      this.reload();
    }

    return shots;
  }

  // Returns array of bullet shots (may be empty)
  update(dt, input, bullets, entities, bomb) {
    if (!this.alive) return [];

    this.shootTimer = Math.max(0, this.shootTimer - dt);
    this.flashTimer = Math.max(0, this.flashTimer - dt);
    this.recoilAngle *= (1 - dt * 8);

    if (this.reloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        const w = this.weapon;
        const need = w.mag - w.currentAmmo;
        const take = Math.min(need, w.reserveAmmo);
        w.currentAmmo += take;
        w.reserveAmmo -= take;
        this.ammo = w.currentAmmo;
        this.reserve = w.reserveAmmo;
        this.reloading = false;
      }
    }

    if (this.isBot) {
      return this._updateBot(dt, bullets, entities, bomb) || [];
    }
    return [];
  }

  move(dx, dy, dt) {
    const w = this.weapon;
    let speed = PLAYER_SPEED;
    if (w && w.sniper) speed *= 0.75;
    if (w && w.id === 'nova') speed *= 0.85;

    const len = Math.sqrt(dx*dx + dy*dy);
    if (len > 0) { dx /= len; dy /= len; }

    const nx = this.x + dx * speed * dt;
    const ny = this.y + dy * speed * dt;

    this.velX = dx * speed;
    this.velY = dy * speed;

    if (!MAP.collides(nx, this.y, PLAYER_R)) this.x = nx;
    else this.velX = 0;
    if (!MAP.collides(this.x, ny, PLAYER_R)) this.y = ny;
    else this.velY = 0;
  }

  // ── Bot AI ──────────────────────────────────────────────────────────────
  _updateBot(dt, bullets, entities, bomb) {
    this.botMoveTimer -= dt;
    this.botShootTimer -= dt;

    // Find nearest enemy
    let nearest = null;
    let nearDist = Infinity;
    for (const e of entities) {
      if (e === this || !e.alive || e.team === this.team) continue;
      const d = Math.hypot(e.x - this.x, e.y - this.y);
      if (d < nearDist) { nearDist = d; nearest = e; }
    }

    this.botTarget = nearest;

    // State machine
    if (nearest && nearDist < 600) {
      this.botState = 'chase';
    } else if (this.team === 'T' && bomb && !bomb.planted && bomb.carrier === this) {
      this.botState = 'plant';
    } else if (this.team === 'CT' && bomb && bomb.planted && !bomb.defused) {
      this.botState = 'defuse';
    } else {
      this.botState = 'roam';
    }

    // Movement
    if (this.botMoveTimer <= 0) {
      this.botMoveTimer = 1.5 + Math.random() * 2;
      this._pickBotDest(bomb);
    }

    // Move toward destination
    let mdx = this.botDestX - this.x;
    let mdy = this.botDestY - this.y;
    const md = Math.sqrt(mdx*mdx + mdy*mdy);
    if (md > 20) {
      this.move(mdx/md, mdy/md, dt);
    }

    // Aim & shoot
    if (nearest && nearDist < 600) {
      const targetAngle = Math.atan2(nearest.y - this.y, nearest.x - this.x);
      this.angle += (targetAngle - this.angle) * Math.min(1, dt * 5);

      if (this.botShootTimer <= 0 && nearDist < this.weapon.range) {
        const lineOfSight = MAP.raycast(this.x, this.y, targetAngle, nearDist + 10);
        if (lineOfSight >= nearDist - 20) {
          this.botShootTimer = this.botReactionDelay;
          return this.shoot() || [];
        }
      }
    } else {
      // Aim toward destination
      if (md > 20) this.angle = Math.atan2(mdy, mdx);
    }
    return [];
  }

  _pickBotDest(bomb) {
    if (this.botState === 'plant' && bomb) {
      const site = Math.random() < 0.6 ? MAP.siteA : MAP.siteB;
      this.botDestX = site.x + site.w/2;
      this.botDestY = site.y + site.h/2;
    } else if (this.botState === 'defuse' && bomb && bomb.planted) {
      this.botDestX = bomb.x;
      this.botDestY = bomb.y;
    } else if (this.botState === 'chase' && this.botTarget) {
      this.botDestX = this.botTarget.x + (Math.random()-0.5)*80;
      this.botDestY = this.botTarget.y + (Math.random()-0.5)*80;
    } else {
      // Roam — pick a semi-random point
      const roamPoints = {
        T:  [{x:480,y:380},{x:340,y:480},{x:200,y:350},{x:440,y:600},{x:160,y:480}],
        CT: [{x:720,y:200},{x:600,y:350},{x:750,y:580},{x:850,y:400},{x:580,y:150}],
      };
      const pts = roamPoints[this.team];
      const pt = pts[Math.floor(Math.random() * pts.length)];
      this.botDestX = pt.x + (Math.random()-0.5)*60;
      this.botDestY = pt.y + (Math.random()-0.5)*60;
    }
  }

  draw(ctx, isPlayer = false) {
    if (!this.alive) return;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Flash on hit
    if (this.flashTimer > 0) {
      ctx.globalAlpha = 0.6 + 0.4 * (this.flashTimer / 0.12);
    }

    // Body shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(3, 3, PLAYER_R, PLAYER_R, 0, 0, Math.PI*2);
    ctx.fill();

    // Body
    const teamColor = this.team === 'CT' ? '#5bc8f5' : '#f5a623';
    const bodyColor = isPlayer ? (this.team === 'CT' ? '#3af' : '#f90') : teamColor;
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.arc(0, 0, PLAYER_R, 0, Math.PI*2);
    ctx.fill();

    // Outline
    ctx.strokeStyle = isPlayer ? '#fff' : 'rgba(255,255,255,0.4)';
    ctx.lineWidth = isPlayer ? 2 : 1;
    ctx.stroke();

    // Direction indicator (gun barrel)
    ctx.rotate(this.angle);
    ctx.fillStyle = '#fff';
    ctx.fillRect(PLAYER_R - 4, -3, 12, 6);

    ctx.restore();

    // Health bar
    if (!isPlayer) {
      const bw = 28, bh = 4;
      const bx = this.x - bw/2;
      const by = this.y - PLAYER_R - 8;
      ctx.fillStyle = '#333';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = this.hp > 50 ? '#4caf50' : this.hp > 25 ? '#ff9800' : '#f44336';
      ctx.fillRect(bx, by, bw * (this.hp/100), bh);
    }

    // Bot label
    if (this.isBot) {
      ctx.font = '10px Arial';
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.textAlign = 'center';
      ctx.fillText(this.team === 'CT' ? 'CT' : 'T', this.x, this.y - PLAYER_R - 12);
    }

    // Bomb carrier indicator
    if (this.hasBomb) {
      ctx.font = '14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('💣', this.x, this.y - PLAYER_R - 18);
    }
  }
}
