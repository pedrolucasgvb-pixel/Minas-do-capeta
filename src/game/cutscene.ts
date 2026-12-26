import { CutsceneState } from './types';
import { drawMonster } from './monsters';

export const CUTSCENE_DURATION = 15.6;

export function createCutsceneState(): CutsceneState {
  return {
    elapsed: 0,
    duration: CUTSCENE_DURATION,
    caption: '',
    captionOpacity: 0,
    friendPresent: true,
    monsterVisible: false,
    chasing: false,
    blackFlash: 0,
    impactFlash: 0,
    shake: 0,
    cartSpeed: 1,
    cartX: 0,
    wheelAngle: 0,
    friendHatDropped: false,
    friendHatTime: 0,
    crashed: false,
  };
}

export function stepCutscene(
  cs: CutsceneState,
  dt: number,
  callbacks: {
    onVanish: () => void;
    onChaseStart: () => void;
    onCrash: () => void;
    onComplete: () => void;
  },
  flags: {
    vanished: boolean;
    chaseStarted: boolean;
    crashed: boolean;
  }
): void {
  cs.elapsed += dt;
  const t = cs.elapsed;

  // Timeline choreography
  if (t < 2.4) {
    cs.cartSpeed = 1.1;
    cs.monsterVisible = false;
    cs.chasing = false;
    cs.caption = 'Túnel 4 — 23:42. Você e seu amigo descem a mina abandonada.';
    cs.captionOpacity = Math.min(1, t * 1.6);
  } else if (t < 5.3) {
    cs.cartSpeed = 1.2;
    cs.monsterVisible = true;
    cs.chasing = false;
    cs.caption = 'Lá atrás... algo muito alto está sorrindo no escuro.';
    cs.captionOpacity = 1;
  } else if (t < 6.1) {
    // Dramatic vanish blackout!
    if (!flags.vanished) {
      flags.vanished = true;
      callbacks.onVanish();
    }
    cs.blackFlash = t < 5.75 ? 1 : Math.max(0, 1 - (t - 5.75) * 4);
    cs.friendPresent = false;
    cs.friendHatDropped = true;
    cs.cartSpeed = 1.5;
    cs.monsterVisible = true;
    cs.caption = '';
    cs.captionOpacity = 0;
  } else if (t < 7.2) {
    cs.blackFlash = 0;
    cs.friendPresent = false;
    cs.friendHatTime += dt;
    cs.cartSpeed = 2.1 + (t - 6.1) * 1.4;
    cs.monsterVisible = true;
    cs.caption = 'Ei... cadê você?! O banco da frente está vazio!';
    cs.captionOpacity = 1;
  } else if (t < 14.3) {
    // Full-speed frantic minecart chase!
    if (!flags.chaseStarted) {
      flags.chaseStarted = true;
      callbacks.onChaseStart();
    }
    cs.chasing = true;
    cs.friendPresent = false;
    cs.friendHatTime += dt;
    const chaseProgress = (t - 7.2) / 7.1;
    cs.cartSpeed = 4.2 + chaseProgress * 3.8;
    cs.shake = 3.5 + chaseProgress * 6.5;
    cs.monsterVisible = true;
    cs.caption =
      t < 10.6
        ? 'O carrinho disparou! ELE ESTÁ ATRÁS DA GENTE!'
        : 'A parede de madeira está logo à frente — SEGURA!';
    cs.captionOpacity = 1;
  } else if (t < 15.6) {
    // Crash moment!
    if (!flags.crashed) {
      flags.crashed = true;
      cs.crashed = true;
      cs.impactFlash = 1;
      callbacks.onCrash();
    }
    cs.impactFlash = Math.max(0, cs.impactFlash - dt * 2.2);
    cs.blackFlash = Math.min(1, (t - 14.5) * 2.4);
    cs.shake = Math.max(0, (1 - (t - 14.3) / 1.3) * 18);
    cs.cartSpeed = Math.max(0, cs.cartSpeed - dt * 12);
    cs.caption = '';
    cs.captionOpacity = 0;
  } else {
    callbacks.onComplete();
    return;
  }

  cs.cartX += cs.cartSpeed * 170 * dt;
  cs.wheelAngle += cs.cartSpeed * 8.5 * dt;
}

export function renderCutscene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cs: CutsceneState,
  time: number
): void {
  const t = cs.elapsed;

  ctx.save();
  // Camera shake during chase / crash
  if (cs.shake > 0.1) {
    const sx = (Math.random() - 0.5) * cs.shake * 2;
    const sy = (Math.random() - 0.5) * cs.shake * 2;
    ctx.translate(sx, sy);
  }

  // Deep dark mine rock backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#07090b');
  bg.addColorStop(0.55, '#111418');
  bg.addColorStop(1, '#090a0c');
  ctx.fillStyle = bg;
  ctx.fillRect(-30, -30, w + 60, h + 60);

  const railY = h * 0.78;
  const ceilingY = h * 0.16;

  // Parallax rough cave backwall silhouettes
  ctx.fillStyle = '#0c0f12';
  const wallOffset = (cs.cartX * 0.25) % 240;
  ctx.beginPath();
  ctx.moveTo(-240, ceilingY - 30);
  for (let x = -240; x <= w + 260; x += 60) {
    const wx = x - wallOffset;
    const jag = Math.sin((wx + cs.cartX * 0.25) * 0.03) * 28 + Math.cos((wx + cs.cartX * 0.25) * 0.07) * 14;
    ctx.lineTo(x, ceilingY + jag);
  }
  ctx.lineTo(w + 260, railY + 20);
  ctx.lineTo(-240, railY + 20);
  ctx.closePath();
  ctx.fill();

  // Midground stone strata & arches
  const beamSpacing = Math.max(260, w * 0.26);
  const beamOffset = (cs.cartX * 0.92) % beamSpacing;
  for (let x = -beamSpacing; x <= w + beamSpacing; x += beamSpacing) {
    const bx = x - beamOffset;
    const beamIdx = Math.floor((x + cs.cartX * 0.92) / beamSpacing);

    // Timber vertical support post
    ctx.fillStyle = '#241a13';
    ctx.fillRect(bx - 16, ceilingY - 10, 32, railY - ceilingY + 30);
    ctx.fillStyle = '#33241a';
    ctx.fillRect(bx - 10, ceilingY - 10, 8, railY - ceilingY + 30);

    // Diagonal brace
    ctx.strokeStyle = '#2b1e16';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(bx + 14, ceilingY + 75);
    ctx.lineTo(bx + 78, ceilingY + 12);
    ctx.stroke();

    // Overhead hanging lantern every second beam
    if (Math.abs(beamIdx) % 2 === 0) {
      const swing = Math.sin(time * (cs.chasing ? 9 : 2.2) + beamIdx) * (cs.chasing ? 0.28 : 0.08);
      ctx.save();
      ctx.translate(bx + beamSpacing * 0.5, ceilingY + 16);
      ctx.rotate(swing);
      ctx.strokeStyle = '#3a322c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 42);
      ctx.stroke();

      const flick = 0.8 + Math.sin(time * 13 + beamIdx * 4) * 0.2;
      const lg = ctx.createRadialGradient(0, 52, 4, 0, 52, 160 * flick);
      lg.addColorStop(0, 'rgba(255, 204, 112, 0.45)');
      lg.addColorStop(0.35, 'rgba(242, 168, 66, 0.14)');
      lg.addColorStop(1, 'rgba(242, 168, 66, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(0, 52, 160 * flick, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#3a2d24';
      ctx.fillRect(-7, 42, 14, 18);
      ctx.fillStyle = '#ffe399';
      ctx.fillRect(-4, 46, 8, 10);
      ctx.restore();
    }
  }

  // Heavy ceiling beam
  ctx.fillStyle = '#1b1410';
  ctx.fillRect(-30, 0, w + 60, ceilingY + 14);
  ctx.fillStyle = '#2d2017';
  ctx.fillRect(-30, ceilingY + 6, w + 60, 12);

  // Craggy rock floor below rails
  ctx.fillStyle = '#0e0f11';
  ctx.fillRect(-30, railY, w + 60, h - railY + 40);

  // Wooden rail sleepers scrolling fast
  const tieSpacing = 48;
  const tieOffset = (cs.cartX * 1.1) % tieSpacing;
  for (let x = -tieSpacing; x <= w + tieSpacing; x += tieSpacing) {
    ctx.fillStyle = '#2b1e16';
    ctx.fillRect(x - tieOffset, railY + 2, 18, 12);
    ctx.fillStyle = '#3d2a1e';
    ctx.fillRect(x - tieOffset, railY + 2, 18, 3);
  }

  // Continuous steel rail bar
  ctx.fillStyle = '#5c6268';
  ctx.fillRect(-30, railY - 4, w + 60, 7);
  ctx.fillStyle = '#9aa2ab';
  ctx.fillRect(-30, railY - 4, w + 60, 2);

  // Distant barricade rock wall rushing in at the end of the chase!
  if (t > 12.1) {
    const p = Math.min(1, (t - 12.1) / 2.25);
    const wallX = w + 140 - p * (w * 0.52);
    ctx.save();
    ctx.fillStyle = '#2a221c';
    ctx.fillRect(wallX, ceilingY, 180, railY - ceilingY + 20);
    // Crossed wooden danger boards
    ctx.strokeStyle = '#5e3d24';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(wallX - 10, railY - 120);
    ctx.lineTo(wallX + 120, railY - 10);
    ctx.moveTo(wallX - 10, railY - 20);
    ctx.lineTo(wallX + 120, railY - 150);
    ctx.stroke();

    // Red/yellow hazard stripe sign
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(wallX - 18, railY - 165, 28, 72);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(wallX - 18, railY - 140, 28, 16);
    ctx.restore();
  }

  // Minecart position (moves slightly right as speed rises)
  const cartCenterX = cs.chasing ? w * 0.57 + Math.sin(time * 9) * 5 : w * 0.53;
  const cartBounce = Math.sin(time * (cs.chasing ? 32 : 9)) * (cs.chasing ? 4.5 : 1.5);
  const cartY = railY - 38 + cartBounce;

  // GIANT SMILING MONSTER (lurking early, then terrifying chase right behind!)
  if (cs.monsterVisible) {
    let mx = w * 0.21;
    let my = railY - 135;
    let mScale = Math.min(1.15, h / 650);

    if (!cs.chasing) {
      // Emerging ominously from shadows behind the cart
      const emerge = Math.min(1, Math.max(0, (t - 2.4) / 1.8));
      mx = w * (0.09 + emerge * 0.14);
      my = railY - 145 + Math.sin(time * 2) * 5;
      mScale *= 0.85 + emerge * 0.18;
    } else {
      // Sprinting hard after the cart!
      const closeIn = Math.min(1, (t - 7.2) / 6.2);
      mx = w * (0.2 + closeIn * 0.21) + Math.sin(time * 12) * 14;
      my = railY - 150 + Math.abs(Math.sin(time * 14)) * -22;
      mScale *= 1.05 + closeIn * 0.25;
    }

    drawMonster(ctx, 'sorrisao', {
      x: mx,
      y: my,
      scale: mScale,
      time,
      pose: cs.chasing ? 'chase' : 'lurk',
      eyeFocusX: 0.9,
      eyeFocusY: 0.1,
    });
  }

  // Friend's dropped yellow hard hat bouncing behind after vanishing
  if (cs.friendHatDropped && cs.friendHatTime < 1.8) {
    const ht = cs.friendHatTime;
    const hx = cartCenterX + 36 - ht * 220;
    const hy = railY - 72 + ht * ht * 260 - Math.abs(Math.sin(ht * 9)) * Math.max(0, 48 - ht * 35);
    ctx.save();
    ctx.translate(hx, Math.min(railY - 10, hy));
    ctx.rotate(-ht * 6);
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(0, 0, 14, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-18, 0, 36, 4);
    ctx.restore();
  }

  // MINECART & PASSENGERS (2 people -> then just player!)
  const s = Math.max(0.75, Math.min(1.2, h / 660));
  ctx.save();
  ctx.translate(cartCenterX, cartY);
  ctx.scale(s, s);

  // Player headlamp beam sweeping forward into darkness
  const beamLen = 460;
  const beamGrad = ctx.createLinearGradient(-15, -72, beamLen, -10);
  beamGrad.addColorStop(0, 'rgba(255, 232, 166, 0.52)');
  beamGrad.addColorStop(0.55, 'rgba(255, 212, 128, 0.18)');
  beamGrad.addColorStop(1, 'rgba(255, 212, 128, 0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(-18, -78);
  ctx.lineTo(beamLen, -165);
  ctx.lineTo(beamLen, 55);
  ctx.lineTo(-18, -62);
  ctx.closePath();
  ctx.fill();

  // Player (BACK seat)
  ctx.save();
  ctx.translate(-34, -22 + Math.sin(time * (cs.chasing ? 24 : 5)) * 2);
  // Torso (blue miner jacket)
  ctx.fillStyle = '#26465d';
  ctx.beginPath();
  ctx.roundRect(-18, -32, 34, 48, 8);
  ctx.fill();
  // Head (turns back nervously during chase!)
  ctx.fillStyle = '#d4aa88';
  ctx.beginPath();
  ctx.arc(0, -48, 16, 0, Math.PI * 2);
  ctx.fill();
  // Eye looking forward or glancing back at monster
  const lookBack = t > 4.2 && t < 11.8;
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(lookBack ? -7 : 7, -50, 2.5, 0, Math.PI * 2);
  ctx.fill();
  // Open scared mouth during chase
  if (cs.chasing || !cs.friendPresent) {
    ctx.fillStyle = '#3b1515';
    ctx.beginPath();
    ctx.ellipse(lookBack ? -6 : 6, -41, 4, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Miner hard hat
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(0, -52, 17, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-20, -54, 40, 5);
  // Headlamp
  ctx.fillStyle = '#fff5cc';
  ctx.fillRect(10, -64, 7, 7);
  ctx.restore();

  // Friend (FRONT seat — present until blackout vanish!)
  if (cs.friendPresent) {
    ctx.save();
    ctx.translate(32, -20 + Math.sin(time * 5 + 1) * 2);
    ctx.fillStyle = '#8b3a2e';
    ctx.beginPath();
    ctx.roundRect(-16, -30, 32, 46, 8);
    ctx.fill();
    // Arm pointing forward or waving back
    ctx.strokeStyle = '#8b3a2e';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(8, -18);
    ctx.lineTo(28, -28 + Math.sin(time * 4) * 5);
    ctx.stroke();

    ctx.fillStyle = '#c89b79';
    ctx.beginPath();
    ctx.arc(0, -46, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(6, -48, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Yellow helmet
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(0, -50, 16, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-19, -52, 38, 5);
    ctx.restore();
  }

  // Minecart rusted iron body
  ctx.fillStyle = '#3b4249';
  ctx.beginPath();
  ctx.moveTo(-88, -24);
  ctx.lineTo(94, -24);
  ctx.lineTo(74, 24);
  ctx.lineTo(-68, 24);
  ctx.closePath();
  ctx.fill();

  // Cart rim & rivets
  ctx.fillStyle = '#5c4435';
  ctx.fillRect(-92, -28, 190, 9);
  ctx.strokeStyle = '#1e2226';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#735847';
  for (let rx = -62; rx <= 66; rx += 32) {
    ctx.fillRect(rx - 2, -16, 4, 34);
  }

  // Wheels spinning
  const drawWheel = (wx: number) => {
    ctx.save();
    ctx.translate(wx, 26);
    ctx.rotate(cs.wheelAngle);
    ctx.fillStyle = '#1b1f23';
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6c757d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-11, 0);
    ctx.lineTo(11, 0);
    ctx.moveTo(0, -11);
    ctx.lineTo(0, 11);
    ctx.stroke();
    ctx.restore();

    // Sparks spraying behind wheels during chase!
    if (cs.chasing) {
      for (let i = 0; i < 4; i++) {
        const sp = ((time * 18 + i * 0.27 + wx) % 1);
        const sx = wx - sp * 75;
        const sy = 36 - Math.sin(sp * Math.PI) * 18;
        ctx.fillStyle = `rgba(255, ${180 + Math.floor(Math.random() * 60)}, 70, ${1 - sp})`;
        ctx.fillRect(sx, sy, 6, 2.5);
      }
    }
  };
  drawWheel(-44);
  drawWheel(46);

  ctx.restore();

  // Dynamic speed lines during chase
  if (cs.chasing) {
    ctx.strokeStyle = 'rgba(255, 240, 210, 0.14)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 16; i++) {
      const ly = ((i * 97 + time * 13) % h);
      const lx = w - (((time * 1800 + i * 313) % (w + 300)) - 100);
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx - 90 - (i % 4) * 40, ly);
      ctx.stroke();
    }
  }

  // Dark atmospheric vignette
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.52, h * 0.18, w * 0.5, h * 0.52, w * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.78)');
  ctx.fillStyle = vig;
  ctx.fillRect(-30, -30, w + 60, h + 60);

  // Crash white/amber flash
  if (cs.impactFlash > 0) {
    ctx.fillStyle = `rgba(255, 224, 178, ${cs.impactFlash * 0.9})`;
    ctx.fillRect(-30, -30, w + 60, h + 60);
  }

  // Blackout vanish / crash darkness
  if (cs.blackFlash > 0) {
    ctx.fillStyle = `rgba(0, 0, 0, ${cs.blackFlash})`;
    ctx.fillRect(-30, -30, w + 60, h + 60);
  }

  ctx.restore();
}
