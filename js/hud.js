// HUD (Heads-Up Display) renderer
const HUD = {
  draw(ctx, player, round, score, entities, bomb) {
    if (!player) return;

    const W = ctx.canvas.width;
    const H = ctx.canvas.height;

    // ── Health & Armor (bottom left) ──
    this._drawHealthArmor(ctx, player, W, H);

    // ── Weapon & Ammo (bottom right) ──
    this._drawWeapon(ctx, player, W, H);

    // ── Score / Round (top center) ──
    this._drawScore(ctx, score, round, W);

    // ── Money (bottom left, below health) ──
    this._drawMoney(ctx, player, H);

    // ── Minimap (bottom left corner) ──
    this._drawMinimap(ctx, player, entities, bomb, W, H);

    // ── Crosshair ──
    if (player.alive) this._drawCrosshair(ctx, player, W, H);

    // ── Bomb status (top) ──
    if (bomb) this._drawBombStatus(ctx, bomb, W);

    // ── Kill feed placeholder (top right) ──
    this._drawKillfeed(ctx, W);
  },

  _killfeed: [],

  addKill(killerName, victimName, weaponName) {
    this._killfeed.unshift({ killerName, victimName, weaponName, timer: 4 });
    if (this._killfeed.length > 5) this._killfeed.pop();
  },

  updateKillfeed(dt) {
    this._killfeed = this._killfeed.filter(k => {
      k.timer -= dt;
      return k.timer > 0;
    });
  },

  _drawKillfeed(ctx, W) {
    ctx.save();
    let y = 80;
    for (const kill of this._killfeed) {
      const alpha = Math.min(1, kill.timer);
      ctx.fillStyle = `rgba(0,0,0,${0.6 * alpha})`;
      ctx.fillRect(W - 260, y - 14, 244, 18);
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'right';
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      ctx.fillText(`${kill.killerName} ▶ ${kill.victimName}`, W - 18, y);
      ctx.fillStyle = `rgba(255,200,50,${alpha})`;
      ctx.fillText(`[${kill.weaponName}]`, W - 180, y);
      y += 22;
    }
    ctx.restore();
  },

  _drawHealthArmor(ctx, player, W, H) {
    ctx.save();
    const x = 20, y = H - 60;

    // HP icon + bar
    ctx.font = 'bold 13px Arial';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    ctx.fillText('HP', x, y);

    const bw = 120, bh = 10;
    ctx.fillStyle = '#333';
    ctx.fillRect(x + 24, y - 11, bw, bh);
    const hpColor = player.hp > 50 ? '#4caf50' : player.hp > 25 ? '#ff9800' : '#f44336';
    ctx.fillStyle = hpColor;
    ctx.fillRect(x + 24, y - 11, bw * (player.hp / 100), bh);
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 24, y - 11, bw, bh);

    ctx.font = 'bold 22px monospace';
    ctx.fillStyle = '#fff';
    ctx.fillText(player.hp, x + 160, y + 1);

    // Armor
    if (player.armor > 0) {
      ctx.font = '11px Arial';
      ctx.fillStyle = '#5bc8f5';
      ctx.fillText(`ARMOR ${player.armor}`, x + 200, y);
    }

    ctx.restore();
  },

  _drawWeapon(ctx, player, W, H) {
    ctx.save();
    const w = player.weapon;
    if (!w) { ctx.restore(); return; }

    const x = W - 20, y = H - 20;
    ctx.textAlign = 'right';

    // Weapon name
    ctx.font = 'bold 20px Arial';
    ctx.fillStyle = '#fff';
    ctx.fillText(w.name, x, y - 20);

    // Ammo
    if (!w.melee) {
      ctx.font = 'bold 28px monospace';
      ctx.fillStyle = player.ammo <= 5 ? '#f44336' : '#fff';
      ctx.fillText(player.ammo, x - 20, y + 2);

      ctx.font = '16px monospace';
      ctx.fillStyle = '#888';
      ctx.fillText('/' + player.reserve, x, y + 2);
    }

    // Reload indicator
    if (player.reloading) {
      ctx.font = 'bold 13px Arial';
      ctx.fillStyle = '#f5a623';
      ctx.fillText('RELOADING...', x, y - 40);

      const prog = 1 - (player.reloadTimer / (w.reload_time || 2.5));
      const bw = 120;
      ctx.fillStyle = '#333';
      ctx.fillRect(x - bw, y - 52, bw, 6);
      ctx.fillStyle = '#f5a623';
      ctx.fillRect(x - bw, y - 52, bw * prog, 6);
    }

    // Weapon slots
    ctx.textAlign = 'right';
    let slotY = y - 50;
    player.weapons.forEach((wep, i) => {
      if (i === player.weaponIndex) {
        ctx.font = 'bold 11px Arial';
        ctx.fillStyle = '#f5a623';
        ctx.fillText('► ' + wep.name, x, slotY);
      }
      slotY -= 16;
    });

    ctx.restore();
  },

  _drawScore(ctx, score, round, W) {
    ctx.save();
    const cx = W / 2;
    const y = 10;

    // Background
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(cx - 130, y, 260, 44);

    // CT score
    ctx.font = 'bold 26px Arial';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#5bc8f5';
    ctx.fillText(score.CT, cx - 50, y + 32);

    // Separator
    ctx.font = 'bold 16px Arial';
    ctx.fillStyle = '#aaa';
    ctx.fillText(':', cx, y + 32);

    // T score
    ctx.fillStyle = '#f5a623';
    ctx.fillText(score.T, cx + 50, y + 32);

    // Round number
    ctx.font = '11px Arial';
    ctx.fillStyle = '#888';
    ctx.fillText(`ROUND ${round.current} / ${round.max}`, cx, y + 10);

    ctx.restore();
  },

  _drawMoney(ctx, player, H) {
    ctx.save();
    ctx.font = 'bold 18px Arial';
    ctx.fillStyle = '#4caf50';
    ctx.textAlign = 'left';
    ctx.fillText('$' + player.money.toLocaleString(), 20, H - 70);
    ctx.restore();
  },

  _drawMinimap(ctx, player, entities, bomb, W, H) {
    const mmW = 140, mmH = 105;
    const mmX = W - mmW - 10;
    const mmY = H - mmH - 90;
    const scaleX = mmW / MAP_W;
    const scaleY = mmH / MAP_H;

    ctx.save();

    // Background
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(mmX, mmY, mmW, mmH);

    // Walls (simplified)
    ctx.fillStyle = '#555';
    for (const wall of MAP.walls) {
      ctx.fillRect(
        mmX + wall.x * scaleX, mmY + wall.y * scaleY,
        wall.w * scaleX, wall.h * scaleY
      );
    }

    // Sites
    ctx.fillStyle = 'rgba(255,80,80,0.3)';
    ctx.fillRect(mmX + MAP.siteA.x*scaleX, mmY + MAP.siteA.y*scaleY, MAP.siteA.w*scaleX, MAP.siteA.h*scaleY);
    ctx.fillRect(mmX + MAP.siteB.x*scaleX, mmY + MAP.siteB.y*scaleY, MAP.siteB.w*scaleX, MAP.siteB.h*scaleY);

    // Entities
    for (const e of entities) {
      if (!e.alive) continue;
      const ex = mmX + e.x * scaleX;
      const ey = mmY + e.y * scaleY;
      ctx.fillStyle = e.team === 'CT' ? '#5bc8f5' : '#f5a623';
      ctx.beginPath();
      ctx.arc(ex, ey, e === player ? 3 : 2, 0, Math.PI*2);
      ctx.fill();
      if (e === player) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // Bomb
    if (bomb && bomb.planted && !bomb.defused && !bomb.exploded) {
      const bx = mmX + bomb.x * scaleX;
      const by = mmY + bomb.y * scaleY;
      ctx.fillStyle = '#f00';
      ctx.beginPath();
      ctx.arc(bx, by, 3, 0, Math.PI*2);
      ctx.fill();
    }

    // Border
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 1;
    ctx.strokeRect(mmX, mmY, mmW, mmH);

    // Label
    ctx.font = '9px Arial';
    ctx.fillStyle = '#888';
    ctx.textAlign = 'left';
    ctx.fillText('MAP', mmX + 2, mmY + 9);

    ctx.restore();
  },

  _drawCrosshair(ctx, player, W, H) {
    const cx = W / 2, cy = H / 2;
    const size = 10;
    const gap = 4;
    const thickness = 1.5;

    ctx.save();
    ctx.strokeStyle = 'rgba(0,255,0,0.85)';
    ctx.lineWidth = thickness;
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 2;

    // Horizontal
    ctx.beginPath();
    ctx.moveTo(cx - size - gap, cy);
    ctx.lineTo(cx - gap, cy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + gap, cy);
    ctx.lineTo(cx + size + gap, cy);
    ctx.stroke();

    // Vertical
    ctx.beginPath();
    ctx.moveTo(cx, cy - size - gap);
    ctx.lineTo(cx, cy - gap);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy + gap);
    ctx.lineTo(cx, cy + size + gap);
    ctx.stroke();

    ctx.restore();
  },

  _drawBombStatus(ctx, bomb, W) {
    if (!bomb.planted || bomb.defused || bomb.exploded) return;

    ctx.save();
    const cx = W / 2;
    const ratio = bomb.timer / BOMB_TIMER;
    const color = ratio > 0.5 ? '#4caf50' : ratio > 0.25 ? '#ff9800' : '#f44336';

    ctx.font = 'bold 14px monospace';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(`BOMB PLANTED — ${bomb.timer.toFixed(1)}s`, cx, 62);

    if (bomb.defuseProgress > 0) {
      ctx.fillStyle = '#00ff88';
      ctx.fillText(`DEFUSING ${Math.floor(bomb.defuseProgress * 100)}%`, cx, 78);
    }

    ctx.restore();
  },
};
