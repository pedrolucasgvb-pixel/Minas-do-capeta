import { MonsterId } from './types';

export type MonsterPose = 'idle' | 'lurk' | 'chase' | 'door' | 'vent' | 'jumpscare';

export interface DrawMonsterOpts {
  x: number;
  y: number;
  scale: number;
  time: number;
  pose?: MonsterPose;
  eyeFocusX?: number; // -1..1
  eyeFocusY?: number; // -1..1
  flipX?: boolean;
  alpha?: number;
  tint?: string; // optional CCTV tint
}

/**
 * Draws "O Sorrisão": giant terrifying pale entity with an unnaturally huge toothy grin
 * and extraordinarily long spindly multi-jointed arms.
 */
function drawSorrisao(ctx: CanvasRenderingContext2D, opts: DrawMonsterOpts) {
  const { time, pose = 'idle', eyeFocusX = 0, eyeFocusY = 0 } = opts;
  const sway = Math.sin(time * (pose === 'chase' ? 14 : 1.9)) * (pose === 'chase' ? 6 : 3);
  const breathe = Math.sin(time * 2.4) * 3;
  const twitch = Math.sin(time * 19.7) > 0.96 ? (Math.sin(time * 61) * 5) : 0;
  const lunge = pose === 'jumpscare' ? Math.sin(time * 38) * 9 : 0;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Very long articulated arms behind/around torso
  const armReach = pose === 'chase' ? 1.25 : pose === 'jumpscare' ? 1.4 : pose === 'door' ? 0.95 : 1;
  const drawLongArm = (side: -1 | 1) => {
    const shX = side * 34;
    const shY = -58 + breathe;
    const elX = side * (78 + (pose === 'chase' ? Math.sin(time * 11 + side) * 28 : 14)) * armReach;
    const elY = (pose === 'chase' ? -10 + Math.cos(time * 11 + side) * 24 : pose === 'jumpscare' ? -45 : 22) + sway * side * 0.5;
    const wrX = side * (112 + (pose === 'chase' ? Math.sin(time * 11 + side + 1) * 42 : pose === 'door' ? -42 : 24)) * armReach;
    const wrY = pose === 'chase'
      ? 68 + Math.cos(time * 11 + side) * 32
      : pose === 'jumpscare'
        ? -25 + Math.sin(time * 28 + side) * 14
        : pose === 'door'
          ? 98
          : 128 + Math.sin(time * 2 + side) * 10;

    // Arm shadow / gaunt bone-charcoal flesh
    ctx.strokeStyle = '#151517';
    ctx.lineWidth = 17;
    ctx.beginPath();
    ctx.moveTo(shX, shY);
    ctx.lineTo(elX, elY);
    ctx.lineTo(wrX, wrY);
    ctx.stroke();

    ctx.strokeStyle = '#383431';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(shX, shY);
    ctx.lineTo(elX, elY);
    ctx.lineTo(wrX, wrY);
    ctx.stroke();

    // Knobby bony elbows
    ctx.fillStyle = '#5c554e';
    ctx.beginPath();
    ctx.arc(elX, elY, 7, 0, Math.PI * 2);
    ctx.fill();

    // Elongated creepy clawed fingers
    const fingers = [-0.55, -0.2, 0.12, 0.45, 0.78];
    const baseAngle = Math.atan2(wrY - elY, wrX - elX);
    for (let i = 0; i < fingers.length; i++) {
      const fLen = 28 + (i % 2 === 0 ? 12 : 4);
      const a = baseAngle + fingers[i] * side;
      const fx = wrX + Math.cos(a) * fLen;
      const fy = wrY + Math.sin(a) * fLen;
      ctx.strokeStyle = '#1a1919';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(wrX, wrY);
      ctx.quadraticCurveTo((wrX + fx) / 2 + side * 4, (wrY + fy) / 2 - 4, fx, fy);
      ctx.stroke();

      ctx.strokeStyle = '#b9b0a1';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(wrX, wrY);
      ctx.quadraticCurveTo((wrX + fx) / 2 + side * 4, (wrY + fy) / 2 - 4, fx, fy);
      ctx.stroke();
    }
  };

  // Back slender legs
  if (pose !== 'door' && pose !== 'jumpscare') {
    const stride = pose === 'chase' ? Math.sin(time * 13) * 32 : 0;
    ctx.strokeStyle = '#111113';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(-18, 42);
    ctx.lineTo(-24 - stride * 0.6, 108);
    ctx.lineTo(-20 - stride, 178);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(18, 42);
    ctx.lineTo(24 + stride * 0.6, 108);
    ctx.lineTo(20 + stride, 178);
    ctx.stroke();
  }

  drawLongArm(-1);
  drawLongArm(1);

  // Hunched gaunt torso
  const bodyGrad = ctx.createRadialGradient(0, -18, 12, 0, 10, 82);
  bodyGrad.addColorStop(0, '#302c29');
  bodyGrad.addColorStop(1, '#0d0d0f');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-42, -62 + breathe);
  ctx.quadraticCurveTo(-28, -86 + breathe, 0, -84 + breathe);
  ctx.quadraticCurveTo(28, -86 + breathe, 42, -62 + breathe);
  ctx.lineTo(26, 48);
  ctx.quadraticCurveTo(0, 62, -26, 48);
  ctx.closePath();
  ctx.fill();

  // Exposed rib shadows
  ctx.strokeStyle = 'rgba(180,170,155,0.22)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const ry = -32 + i * 16 + breathe * 0.7;
    ctx.beginPath();
    ctx.moveTo(-22, ry);
    ctx.quadraticCurveTo(0, ry + 7, 22, ry);
    ctx.stroke();
  }

  // Long crooked neck
  ctx.strokeStyle = '#252220';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(0, -70 + breathe);
  ctx.quadraticCurveTo(sway * 0.6 + twitch * 0.4, -104 + breathe, sway + twitch, -124 + breathe + lunge);
  ctx.stroke();

  // Head — oversized uncanny smiling mask/face
  ctx.save();
  ctx.translate(sway + twitch, -148 + breathe + lunge);
  ctx.rotate(Math.sin(time * 1.4) * 0.08 + (pose === 'jumpscare' ? Math.sin(time * 40) * 0.08 : pose === 'door' ? 0.14 : 0));

  const headW = pose === 'jumpscare' ? 68 : 54;
  const headH = pose === 'jumpscare' ? 76 : 62;

  // Dark aura behind head
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.beginPath();
  ctx.ellipse(0, 4, headW + 8, headH + 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pale cracked bone face
  const faceGrad = ctx.createRadialGradient(-8, -14, 6, 0, 0, headH);
  faceGrad.addColorStop(0, '#e5ddd0');
  faceGrad.addColorStop(0.7, '#bdb4a6');
  faceGrad.addColorStop(1, '#5e564d');
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, headW, headH, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle grime & cracks
  ctx.strokeStyle = 'rgba(30,26,22,0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-26, -42);
  ctx.lineTo(-18, -28);
  ctx.lineTo(-22, -16);
  ctx.moveTo(30, -34);
  ctx.lineTo(24, -18);
  ctx.stroke();

  // Hollow sunken eye sockets
  const drawEye = (ex: number, ey: number, rx: number, ry: number) => {
    ctx.fillStyle = '#070708';
    ctx.beginPath();
    ctx.ellipse(ex, ey, rx, ry, ex < 0 ? -0.14 : 0.14, 0, Math.PI * 2);
    ctx.fill();

    // Glowing tiny pinpoint pupils tracking viewer
    const px = ex + eyeFocusX * (rx * 0.35);
    const py = ey + eyeFocusY * (ry * 0.32);
    ctx.fillStyle = '#ffe599';
    ctx.shadowColor = '#ffcb5c';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(px, py, pose === 'jumpscare' ? 4.2 : 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  };
  drawEye(-headW * 0.36, -headH * 0.24, headW * 0.23, headH * 0.2);
  drawEye(headW * 0.36, -headH * 0.22, headW * 0.21, headH * 0.22);

  // MASSIVE TERRIFYING SMILE stretching edge to edge
  const smileOpen = pose === 'jumpscare' ? headH * 0.42 : pose === 'chase' ? headH * 0.28 : headH * 0.22;
  const smileW = headW * 1.06;
  const smileY = headH * 0.18;

  // Deep crimson-black inner mouth void
  ctx.fillStyle = '#0c0405';
  ctx.beginPath();
  ctx.moveTo(-smileW, smileY - 12);
  ctx.quadraticCurveTo(0, smileY + smileOpen * 1.45, smileW, smileY - 12);
  ctx.quadraticCurveTo(0, smileY + 2, -smileW, smileY - 12);
  ctx.closePath();
  ctx.fill();

  // Sharp stretched smile gums line
  ctx.strokeStyle = '#3a0e12';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Many long jagged ivory teeth across the massive grin
  const teethCount = 12;
  for (let i = 0; i < teethCount; i++) {
    const t = (i + 0.5) / teethCount;
    const x = -smileW * 0.9 + t * smileW * 1.8;
    const curveDrop = Math.sin(t * Math.PI);
    const topY = smileY - 10 + curveDrop * 12;
    const botY = smileY - 10 + curveDrop * (smileOpen * 1.25 + 6);
    const tw = (smileW * 1.7) / teethCount;

    // Upper teeth
    ctx.fillStyle = i % 3 === 0 ? '#cfc2ab' : '#efe7d8';
    ctx.beginPath();
    ctx.moveTo(x - tw * 0.42, topY);
    ctx.lineTo(x + tw * 0.42, topY);
    ctx.lineTo(x, topY + (botY - topY) * 0.52 + (i % 2 ? 3 : -1));
    ctx.closePath();
    ctx.fill();

    // Lower teeth
    if (i > 0 && i < teethCount - 1) {
      ctx.fillStyle = '#c8baa0';
      ctx.beginPath();
      ctx.moveTo(x - tw * 0.38, botY);
      ctx.lineTo(x + tw * 0.38, botY);
      ctx.lineTo(x, botY - (botY - topY) * 0.44);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Deep smile crease scars at cheeks
  ctx.strokeStyle = '#241b19';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-smileW - 5, smileY - 22);
  ctx.quadraticCurveTo(-smileW * 0.85, smileY - 6, -smileW * 0.92, smileY - 12);
  ctx.moveTo(smileW + 5, smileY - 22);
  ctx.quadraticCurveTo(smileW * 0.85, smileY - 6, smileW * 0.92, smileY - 12);
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}

/**
 * Draws "O Escavador": bulky twisted mine brute wearing a cracked rusted helmet,
 * gaping maw, dim orange broken headlamp, and heavy pick-like claws.
 */
function drawEscavador(ctx: CanvasRenderingContext2D, opts: DrawMonsterOpts) {
  const { time, pose = 'idle', eyeFocusX = 0, eyeFocusY = 0 } = opts;
  const heave = Math.sin(time * 2.1) * 4;
  const shake = pose === 'jumpscare' ? Math.sin(time * 36) * 7 : 0;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Heavy shoulders & hunched silhouette
  const torsoGrad = ctx.createRadialGradient(0, -40, 14, 0, -10, 96);
  torsoGrad.addColorStop(0, '#44352a');
  torsoGrad.addColorStop(1, '#120d0a');
  ctx.fillStyle = torsoGrad;
  ctx.beginPath();
  ctx.moveTo(-64, -68 + heave);
  ctx.quadraticCurveTo(0, -105 + heave, 64, -68 + heave);
  ctx.lineTo(54, 62);
  ctx.lineTo(-54, 62);
  ctx.closePath();
  ctx.fill();

  // Overalls straps
  ctx.strokeStyle = '#6a4b32';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-36, -72 + heave);
  ctx.lineTo(-28, 48);
  ctx.moveTo(36, -72 + heave);
  ctx.lineTo(28, 48);
  ctx.stroke();

  // Huge clawed forearms
  const drawClawArm = (side: -1 | 1) => {
    const shX = side * 60;
    const shY = -60 + heave;
    const handX = side * (pose === 'jumpscare' ? 78 : pose === 'door' ? 68 : 74);
    const handY = pose === 'jumpscare' ? -15 + Math.sin(time * 24 + side) * 16 : 62 + Math.sin(time * 1.8 + side) * 8;
    ctx.strokeStyle = '#2c221b';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(shX, shY);
    ctx.quadraticCurveTo(side * 86, 4, handX, handY);
    ctx.stroke();

    // Three heavy rusted metal claws
    for (let i = -1; i <= 1; i++) {
      ctx.strokeStyle = '#9d8267';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(handX + i * 10, handY);
      ctx.lineTo(handX + i * 14, handY + 34);
      ctx.stroke();
    }
  };
  drawClawArm(-1);
  drawClawArm(1);

  // Head
  ctx.save();
  ctx.translate(shake, -118 + heave);

  // Jaw & face
  ctx.fillStyle = '#8b7968';
  ctx.beginPath();
  ctx.ellipse(0, 6, 44, 52, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dark soot shadows
  ctx.fillStyle = 'rgba(18,12,8,0.55)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 38, 44, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wide glowing orange-white eyes
  for (const side of [-1, 1]) {
    const ex = side * 17;
    const ey = -8;
    ctx.fillStyle = '#090706';
    ctx.beginPath();
    ctx.arc(ex, ey, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff8b66';
    ctx.shadowColor = '#ff5a36';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(ex + eyeFocusX * 3.5, ey + eyeFocusY * 3, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Gaping broken jaw with staggered teeth
  const openH = pose === 'jumpscare' ? 34 : 20;
  ctx.fillStyle = '#0c0504';
  ctx.beginPath();
  ctx.ellipse(0, 26, 28, openH, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#dfd4c1';
  for (let i = -3; i <= 3; i++) {
    ctx.fillRect(i * 7 - 2, 26 - openH * 0.78, 4.5, 9 + (i % 2 === 0 ? 3 : 0));
    if (Math.abs(i) < 3) {
      ctx.fillRect(i * 7 - 2, 26 + openH * 0.36, 4.5, 8);
    }
  }

  // Rusted miner helmet with dim flickering lamp
  ctx.fillStyle = '#5c4b23';
  ctx.beginPath();
  ctx.arc(0, -18, 48, Math.PI * 1.05, Math.PI * -0.05);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3b3015';
  ctx.fillRect(-56, -22, 112, 10);

  // Broken headlamp
  const lampOn = Math.sin(time * 9.3) > -0.3;
  ctx.fillStyle = '#222';
  ctx.fillRect(-10, -48, 20, 16);
  ctx.fillStyle = lampOn ? '#ffb74d' : '#4a3b20';
  if (lampOn) {
    ctx.shadowColor = '#ff9800';
    ctx.shadowBlur = 16;
  }
  ctx.beginPath();
  ctx.arc(0, -40, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.restore();
  ctx.restore();
}

/**
 * Draws "O Rastejante": gaunt spider-limbed vent crawler with elongated twisted neck,
 * staring pinprick teal eyes, and jagged vertical grin.
 */
function drawRastejante(ctx: CanvasRenderingContext2D, opts: DrawMonsterOpts) {
  const { time, pose = 'idle', eyeFocusX = 0, eyeFocusY = 0 } = opts;
  const twitch = Math.sin(time * 22) > 0.92 ? Math.cos(time * 55) * 6 : 0;
  const bob = Math.sin(time * 3.8) * 5;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Insect-like crouching limbs clinging to walls/vent
  const limbPairs = [-1, 1];
  for (const side of limbPairs) {
    ctx.strokeStyle = '#181e1d';
    ctx.lineWidth = 11;
    // Upper splayed limb
    ctx.beginPath();
    ctx.moveTo(side * 16, -20 + bob);
    ctx.lineTo(side * 82, -72 + Math.sin(time * 4 + side) * 6);
    ctx.lineTo(side * 116, 18);
    ctx.stroke();

    // Lower clawed limb
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(side * 18, 22 + bob);
    ctx.lineTo(side * 76, 62 + Math.cos(time * 3.2 + side) * 8);
    ctx.lineTo(side * 96, 128);
    ctx.stroke();

    ctx.strokeStyle = '#6f7c77';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(side * 82, -72 + Math.sin(time * 4 + side) * 6);
    ctx.lineTo(side * 116, 18);
    ctx.stroke();
  }

  // Gaunt curved spine/torso
  ctx.fillStyle = '#252c2a';
  ctx.beginPath();
  ctx.ellipse(0, 6 + bob, 32, 48, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Head tilted unnervingly upside-down/sideways inside vents
  ctx.save();
  ctx.translate(twitch, (pose === 'vent' ? -24 : -78) + bob);
  ctx.rotate(pose === 'vent' ? 0.35 + Math.sin(time * 2.5) * 0.08 : -0.26 + Math.sin(time * 2.1) * 0.09);

  const headGrad = ctx.createRadialGradient(-4, -10, 6, 0, 0, 48);
  headGrad.addColorStop(0, '#c8d1cc');
  headGrad.addColorStop(1, '#4c5753');
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 42, 48, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dark staring eye rings
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#070a09';
    ctx.beginPath();
    ctx.ellipse(side * 15, -12, 11, 15, side * -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a7f3d0';
    ctx.shadowColor = '#34d399';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(side * 15 + eyeFocusX * 3.5, -12 + eyeFocusY * 3.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Sharp wide jagged grin
  const mouthOpen = pose === 'jumpscare' ? 28 : 16;
  ctx.fillStyle = '#050807';
  ctx.beginPath();
  ctx.moveTo(-36, 12);
  ctx.quadraticCurveTo(0, 12 + mouthOpen * 1.9, 36, 12);
  ctx.quadraticCurveTo(0, 14, -36, 12);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#dde6e1';
  ctx.lineWidth = 2.4;
  for (let i = -5; i <= 5; i++) {
    const x = i * 6;
    const d = Math.cos((i / 6) * (Math.PI / 2)) * mouthOpen * 1.25;
    ctx.beginPath();
    ctx.moveTo(x - 2, 13);
    ctx.lineTo(x, 13 + Math.max(4, d * 0.6));
    ctx.lineTo(x + 2, 13);
    ctx.stroke();
  }

  ctx.restore();
  ctx.restore();
}

export function drawMonster(
  ctx: CanvasRenderingContext2D,
  id: MonsterId,
  opts: DrawMonsterOpts
): void {
  ctx.save();
  ctx.translate(opts.x, opts.y);
  if (opts.flipX) ctx.scale(-opts.scale, opts.scale);
  else ctx.scale(opts.scale, opts.scale);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;

  if (id === 'sorrisao') drawSorrisao(ctx, opts);
  else if (id === 'escavador') drawEscavador(ctx, opts);
  else drawRastejante(ctx, opts);

  ctx.restore();
}
