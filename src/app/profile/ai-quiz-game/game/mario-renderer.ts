import { TILE, Player, Platform, Enemy, Coin, QuestionBlock, Fireball, FlagPole, Level, FloatingText, Debris, Particle } from './mario-entities';

const FIRE_ORANGE = '#ff7033';
const DEBRIS_COLOR = '#ba6151';
const BRICK_LINE = '#5a253e';

// Game art is loaded only when the deferred game is opened. The three 48px
// character strips share pose indices. The last 64px contain the terrain and props.
const sheet = new Image();
sheet.src = 'assets/images/lantern-run.png';
const valley = new Image();
valley.src = 'assets/images/valley.webp';

export class MarioRenderer {
  private ctx: CanvasRenderingContext2D;
  private canvasW: number;
  private canvasH: number;
  private frameCount = 0;
  stage = 0;
  private landing = 0;
  private falling = false;
  private shakeMag = 0;
  private shakeOffX = 0;
  private shakeOffY = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.canvasW = canvas.width;
    this.canvasH = canvas.height;
    this.ctx.imageSmoothingEnabled = false;
  }

  /** Trigger a screen shake; magnitude decays each frame. */
  shake(magnitude: number): void {
    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.shakeMag = Math.min(Math.max(this.shakeMag, magnitude), 10);
  }

  private updateShake(): void {
    if (this.shakeMag > 0.1) {
      this.shakeOffX = (Math.random() * 2 - 1) * this.shakeMag;
      this.shakeOffY = (Math.random() * 2 - 1) * this.shakeMag;
      this.shakeMag *= 0.82;
    } else {
      this.shakeMag = 0;
      this.shakeOffX = 0;
      this.shakeOffY = 0;
    }
  }

  resize(w: number, h: number): void {
    this.canvas.width = w;
    this.canvas.height = h;
    this.canvasW = w;
    this.canvasH = h;
    this.ctx.imageSmoothingEnabled = false;
  }

  /** Leave at least ten tiles of runway and enough headroom for a running jump. */
  private worldScale(level: Level): number {
    if (!level.height || !this.canvasH) return 1;
    const rows = this.canvasW > 480 ? 10 : level.height / TILE;
    return Math.min(2, Math.max(1, this.canvasW / (10 * TILE)), this.canvasH / (rows * TILE));
  }

  render(player: Player, level: Level): void {
    this.frameCount++;
    this.updateShake();
    const scale = this.worldScale(level);
    const viewW = this.canvasW / scale;
    const camX = Math.max(0, Math.min(player.x - viewW * .36 + player.w / 2, level.width - viewW));
    // Anchor the floor until a high jump takes the player into the top two rows.
    const camY = Math.min(Math.max(0, player.y - TILE * 2), level.height - this.canvasH / scale);

    this.drawBackdrop(camX, level.width - viewW, scale);

    this.ctx.save();
    this.ctx.translate(this.shakeOffX, this.shakeOffY);
    this.ctx.scale(scale, scale);
    this.ctx.translate(-Math.round(camX), -Math.round(camY));

    if (level.checkpoint) this.drawLantern(level.checkpoint.x, level.flagPole.y + level.flagPole.h, level.checkpoint.lit);

    for (const p of level.platforms) {
      if (!p.destroyed && p.x + p.w >= camX && p.x <= camX + viewW) this.drawPlatform(p);
    }
    for (const qb of level.questionBlocks) this.drawQuestionBlock(qb);
    for (const coin of level.coins) this.drawCoin(coin);
    for (const enemy of level.enemies) this.drawEnemy(enemy);
    for (const fb of level.fireballs) this.drawFireball(fb);
    for (const d of level.debris) this.drawDebris(d);
    if (level.particles) {
      for (const part of level.particles) this.drawParticle(part);
    }
    for (const ft of level.floatingTexts) this.drawFloatingText(ft);
    this.drawFlagPole(level.flagPole);
    this.drawPlayer(player);

    this.ctx.restore();
    const progress = Math.min(1, player.x / level.flagPole.x);
    this.ctx.fillStyle = '#353764';
    this.ctx.fillRect(0, 0, this.canvasW, 3);
    this.ctx.fillStyle = '#ffd459';
    this.ctx.fillRect(0, 0, Math.round(this.canvasW * progress), 3);
    if (level.checkpoint) {
      this.ctx.fillStyle = level.checkpoint.lit ? '#fff3a4' : '#9795ce';
      this.ctx.fillRect(Math.round(this.canvasW * level.checkpoint.x / level.flagPole.x) - 2, 0, 5, 7);
    }
  }

  private drawParticle(part: Particle): void {
    this.ctx.save();
    this.ctx.globalAlpha = part.fade;
    this.ctx.fillStyle = part.color;
    if (part.kind === 'spark') {
      this.ctx.shadowColor = part.color;
      this.ctx.shadowBlur = 4;
      this.ctx.beginPath();
      this.ctx.arc(part.x, part.y, part.size, 0, Math.PI * 2);
      this.ctx.fill();
    } else if (part.kind === 'ring') {
      this.ctx.strokeStyle = part.color;
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.arc(part.x, part.y, part.size * (1.4 - part.fade) * 6, 0, Math.PI * 2);
      this.ctx.stroke();
    } else {
      // dust / puff
      this.ctx.beginPath();
      this.ctx.arc(part.x, part.y, part.size, 0, Math.PI * 2);
      this.ctx.fill();
    }
    this.ctx.restore();
  }

  private drawBackdrop(camX: number, travel: number, scale: number): void {
    const ctx = this.ctx;
    const w = this.canvasW, h = this.canvasH;
    ctx.fillStyle = '#06062b';
    ctx.fillRect(0, 0, w, h);
    if (valley.naturalWidth) {
      const width = Math.max(w + 140, h * valley.naturalWidth / valley.naturalHeight);
      const height = width * valley.naturalHeight / valley.naturalWidth;
      const shift = travel > 0 ? Math.round(camX / travel * (width - w)) : 0;
      ctx.drawImage(valley, -shift, Math.round(h - height - 1.7 * TILE * scale), width, height);
    }
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, ['#331c710d', '#185778cc', '#55153cbb'][this.stage]!);
    sky.addColorStop(.7, ['#4f2b993d', '#1890aa66', '#f967365e'][this.stage]!);
    sky.addColorStop(1, '#0706258c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    const mx = Math.round(w * .8 - camX * .035), my = Math.round(h * .19);
    const diameter = Math.min(64, Math.round(h / 6));
    ctx.save();
    ctx.shadowBlur = 32;
    ctx.shadowColor = '#ffbd6b99';
    this.tile(600, 144, 64, 64, mx - diameter / 2, my - diameter / 2, diameter, diameter);
    ctx.restore();
    for (let i = 0; i < w / 14; i++) {
      const x = Math.floor(((i * 173 - camX * .12) % w + w) % w);
      const drift = this.stage === 1 ? this.frameCount * .42 : this.stage === 2 ? -this.frameCount * .65 : 0;
      const y = Math.floor(((i * 77 + drift) % h + h) % h + 3 * Math.sin(i + this.frameCount * .02));
      ctx.fillStyle = this.stage === 2 ? '#ff985d' : i % 4 ? '#beefffcc' : '#ffdf94';
      ctx.fillRect(x, y, 2, 2);
      if ((this.frameCount + i * 23) % 145 < 15) {
        ctx.fillRect(x - 2, y, 6, 2);
        ctx.fillRect(x, y - 2, 2, 6);
      }
    }
  }

  private tile(sx: number, sy: number, sw: number, sh: number, x: number, y: number, w = sw, h = sh): void {
    if (sheet.naturalWidth) this.ctx.drawImage(sheet, sx, sy, sw, sh, Math.round(x), Math.round(y), w, h);
  }

  private drawPlatform(p: Platform): void {
    if (p.type === 'pipe') {
      this.tile(384, 144, 64, 64, p.x, p.y, p.w, p.h);
      return;
    }
    const ground = p.type === 'ground';
    const step = ground ? 96 : TILE;
    for (let dx = 0; dx < p.w; dx += step) {
      const width = Math.min(step, p.w - dx);
      this.tile(ground ? this.stage * 96 : 288, 144, width, ground ? 64 : 32, p.x + dx, p.y, width, p.h);
    }
  }

  private drawQuestionBlock(qb: QuestionBlock): void {
    this.tile(qb.hit ? 352 : 320, 144, TILE, TILE, qb.x, qb.y);
    if (!qb.hit && (this.frameCount + qb.x) % 110 < 16) {
      this.ctx.fillStyle = '#fff8ca';
      this.ctx.fillRect(qb.x + 24, qb.y + 1, 8, 2);
      this.ctx.fillRect(qb.x + 27, qb.y - 2, 2, 8);
    }
  }

  private drawCoin(coin: Coin): void {
    if (coin.collected && coin.animTimer <= 0) return;
    const width = 5 + Math.round(11 * Math.abs(Math.cos(this.frameCount * .055 + coin.x * .005)));
    if (coin.collected) this.ctx.globalAlpha = --coin.animTimer / 20;
    this.tile(512, 144, 16, 16, coin.x + (16 - width) / 2, coin.y - (coin.collected ? (20 - coin.animTimer) * 2 : 0), width, 16);
    this.ctx.globalAlpha = 1;
  }

  private drawEnemy(enemy: Enemy): void {
    if (!enemy.alive && enemy.squashTimer <= 0) return;
    const h = enemy.alive ? 32 : 10;
    this.ctx.save();
    this.ctx.globalAlpha = enemy.alive ? 1 : enemy.squashTimer / 15;
    this.ctx.translate(Math.round(enemy.x + enemy.w / 2), Math.round(enemy.y + enemy.h));
    if (enemy.vx > 0) this.ctx.scale(-1, 1);
    const step = Math.floor(this.frameCount / 9) % 2;
    this.tile(enemy.type === 'goomba' ? 448 : 480, 144 + step * 32, 32, 32, -16, 2 - h, 32, h);
    this.ctx.restore();
  }

  private drawFireball(fb: Fireball): void {
    if (!fb.alive) return;
    this.ctx.save();

    const pulse = 0.8 + Math.sin(this.frameCount * 0.3) * 0.2;
    const radius = (fb.w / 2) * pulse;

    // Glow
    this.ctx.shadowColor = FIRE_ORANGE;
    this.ctx.shadowBlur = 8;

    // Outer
    this.ctx.fillStyle = FIRE_ORANGE;
    this.ctx.beginPath();
    this.ctx.arc(fb.x + fb.w / 2, fb.y + fb.h / 2, radius + 2, 0, Math.PI * 2);
    this.ctx.fill();

    // Inner core
    this.ctx.fillStyle = '#fbbf24';
    this.ctx.beginPath();
    this.ctx.arc(fb.x + fb.w / 2, fb.y + fb.h / 2, radius * 0.6, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.shadowColor = 'transparent';
    this.ctx.shadowBlur = 0;
    this.ctx.restore();
  }

  private drawLantern(x: number, y: number, lit: boolean): void {
    const ctx = this.ctx;
    ctx.fillStyle = '#25182c';
    ctx.fillRect(x + 12, y - 65, 8, 65);
    ctx.fillStyle = '#c76e48';
    ctx.fillRect(x + 13, y - 65, 3, 65);
    ctx.save();
    ctx.shadowBlur = lit ? 22 : 0;
    ctx.shadowColor = '#ffbc37';
    this.tile(lit ? 564 : 532, 144, 32, 32, x, y - 80);
    ctx.restore();
  }

  private drawFlagPole(fp: FlagPole): void {
    const ctx = this.ctx;
    const y = fp.y + fp.h;
    ctx.fillStyle = '#ffca5059';
    ctx.fillRect(fp.x + 2, fp.y, 5, fp.h);
    ctx.fillStyle = '#fffaad';
    ctx.fillRect(fp.x + 4, fp.y, 1, fp.h);
    this.drawLantern(fp.x - 11, y, true);
    ctx.save();
    ctx.shadowColor = '#ff9e33';
    ctx.shadowBlur = 25;
    this.tile(564, 144, 32, 32, fp.x - 27, fp.y - 4 + Math.sin(this.frameCount / 20) * 4, 64, 64);
    ctx.restore();
  }

  private drawDebris(d: Debris): void {
    if (!d.alive) return;
    this.ctx.save();
    this.ctx.globalAlpha = d.life / 30;
    this.ctx.fillStyle = DEBRIS_COLOR;
    this.ctx.fillRect(d.x - 4, d.y - 4, 8, 8);
    this.ctx.strokeStyle = BRICK_LINE;
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(d.x - 4, d.y - 4, 8, 8);
    this.ctx.restore();
  }

  private drawFloatingText(ft: FloatingText): void {
    if (!ft.alive) return;
    this.ctx.save();
    this.ctx.globalAlpha = Math.min(1, ft.life / (ft.maxLife * 0.3));
    this.ctx.fillStyle = ft.color;
    this.ctx.font = 'bold 14px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'bottom';

    this.ctx.shadowColor = 'rgba(0,0,0,0.7)';
    this.ctx.shadowBlur = 3;
    this.ctx.shadowOffsetX = 1;
    this.ctx.shadowOffsetY = 1;
    this.ctx.fillText(ft.text, ft.x + TILE / 2, ft.y);
    this.ctx.restore();
  }

  drawPlayer(player: Player): void {
    if (this.falling && player.onGround) this.landing = 4;
    this.falling = player.vy > 4;
    if (this.landing) this.landing--;
    if (player.invincibleTimer > 0 && Math.floor(this.frameCount / 3) % 2 === 0) return;

    const ctx = this.ctx;
    const row = player.state === 'fire' ? 2 : player.isBig ? 1 : 0;
    let pose = this.frameCount % 190 > 181 ? 2 : Math.floor(this.frameCount / 35) % 2;
    if (player.fireCooldown > 9) pose = 12;
    else if (!player.onGround) pose = player.vy < 0 ? 10 : 11;
    else if (this.landing) pose = 13;
    else if (player.skidding) pose = 9;
    else if (Math.abs(player.vx) > .4) pose = 3 + Math.floor(player.walkPhase * 1.5) % 6;

    ctx.save();
    ctx.translate(Math.round(player.x + player.w / 2), Math.round(player.y + player.h));
    if (player.facing === 'left') ctx.scale(-1, 1);
    if (player.onGround) {
      ctx.fillStyle = '#140f3c85';
      ctx.fillRect(-12, -1, 24, 3);
    }
    if (player.starTimer > 0) {
      ctx.shadowColor = `hsl(${this.frameCount * 8}, 100%, 65%)`;
      ctx.shadowBlur = 14;
    }
    if (sheet.naturalWidth) this.tile(pose * 48, row * 48, 48, 48, -24, -48);
    else {
      ctx.fillStyle = '#ffcc55';
      ctx.fillRect(-player.w / 2, -player.h, player.w, player.h);
    }
    ctx.restore();
  }
}
