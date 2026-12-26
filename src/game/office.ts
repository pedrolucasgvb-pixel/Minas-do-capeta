import {
  EntryPoint,
  InteractiveTarget,
  MonsterState,
  OfficeState,
} from './types';
import { drawMonster } from './monsters';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface OfficeLayout {
  worldW: number;
  offsetX: number;
  floorY: number;
  ceilingY: number;
  leftDoor: Rect;
  leftButton: Rect;
  rightDoor: Rect;
  rightButton: Rect;
  vent: Rect;
  ventButton: Rect;
  desk: Rect;
  computer: Rect;
  fanCenter: { x: number; y: number; r: number };
}

export function getOfficeLayout(w: number, h: number, pan: number): OfficeLayout {
  const worldW = Math.max(w * 1.44, Math.min(w * 1.9, 1780));
  const maxPanOffset = (worldW - w) * 0.5;
  const offsetX = w * 0.5 - worldW * 0.5 - pan * maxPanOffset;

  const ceilingY = h * 0.08;
  const floorY = h * 0.8;
  const wallH = floorY - ceilingY;

  const doorW = worldW * 0.145;
  const doorH = wallH * 0.78;
  const doorY = floorY - doorH;

  const leftDoor: Rect = {
    x: offsetX + worldW * 0.09,
    y: doorY,
    w: doorW,
    h: doorH,
  };
  const leftButton: Rect = {
    x: leftDoor.x + leftDoor.w + worldW * 0.018,
    y: doorY + doorH * 0.34,
    w: Math.max(58, worldW * 0.046),
    h: Math.max(106, wallH * 0.2),
  };

  const rightDoor: Rect = {
    x: offsetX + worldW * 0.91 - doorW,
    y: doorY,
    w: doorW,
    h: doorH,
  };
  const rightButton: Rect = {
    x: rightDoor.x - worldW * 0.018 - Math.max(58, worldW * 0.046),
    y: doorY + doorH * 0.34,
    w: Math.max(58, worldW * 0.046),
    h: Math.max(106, wallH * 0.2),
  };

  const ventW = worldW * 0.145;
  const ventH = wallH * 0.26;
  const vent: Rect = {
    x: offsetX + worldW * 0.5 - ventW * 0.5,
    y: ceilingY + wallH * 0.12,
    w: ventW,
    h: ventH,
  };
  const ventButton: Rect = {
    x: vent.x + vent.w + worldW * 0.016,
    y: vent.y + vent.h * 0.12,
    w: Math.max(58, worldW * 0.046),
    h: Math.max(92, wallH * 0.175),
  };

  const deskW = worldW * 0.36;
  const deskH = wallH * 0.22;
  const desk: Rect = {
    x: offsetX + worldW * 0.5 - deskW * 0.5,
    y: floorY - deskH * 0.52,
    w: deskW,
    h: deskH,
  };

  const compW = deskW * 0.34;
  const compH = wallH * 0.25;
  const computer: Rect = {
    x: desk.x + deskW * 0.13,
    y: desk.y - compH * 0.88,
    w: compW,
    h: compH,
  };

  const fanR = Math.max(40, Math.min(72, h * 0.088));
  const fanCenter = {
    x: desk.x + deskW * 0.72,
    y: desk.y - fanR * 1.18,
    r: fanR,
  };

  return {
    worldW,
    offsetX,
    floorY,
    ceilingY,
    leftDoor,
    leftButton,
    rightDoor,
    rightButton,
    vent,
    ventButton,
    desk,
    computer,
    fanCenter,
  };
}

function pointInRect(px: number, py: number, r: Rect, pad = 6): boolean {
  return px >= r.x - pad && px <= r.x + r.w + pad && py >= r.y - pad && py <= r.y + r.h + pad;
}

export function hitTestOffice(
  px: number,
  py: number,
  w: number,
  h: number,
  office: OfficeState
): InteractiveTarget | null {
  const L = getOfficeLayout(w, h, office.pan);
  if (pointInRect(px, py, L.leftButton, 10)) return 'left_button';
  if (pointInRect(px, py, L.rightButton, 10)) return 'right_button';
  if (pointInRect(px, py, L.ventButton, 10)) return 'vent_button';
  if (pointInRect(px, py, L.computer, 8)) return 'computer';
  if (pointInRect(px, py, L.leftDoor, 0)) return 'left_door';
  if (pointInRect(px, py, L.rightDoor, 0)) return 'right_door';
  if (pointInRect(px, py, L.vent, 0)) return 'vent';
  return null;
}

export function isFlashlightIlluminatingEntry(
  w: number,
  h: number,
  office: OfficeState,
  entry: EntryPoint
): boolean {
  if (!office.flashlightOn) return false;
  const L = getOfficeLayout(w, h, office.pan);
  const bx = office.pointerX * w;
  const by = office.pointerY * h;
  const target = entry === 'left' ? L.leftDoor : entry === 'right' ? L.rightDoor : L.vent;
  const cx = target.x + target.w * 0.5;
  const cy = target.y + target.h * 0.5;
  const radius = Math.max(w, h) * 0.24;
  const dist = Math.hypot(bx - cx, by - cy);
  return dist < radius;
}

function drawControlButton(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  label: string,
  shortcut: string,
  closed: boolean,
  hovered: boolean,
  powerOut: boolean
) {
  ctx.save();
  // Industrial junction box
  ctx.fillStyle = '#1b1f23';
  ctx.strokeStyle = hovered ? '#f2b84b' : '#3a4148';
  ctx.lineWidth = hovered ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 6);
  ctx.fill();
  ctx.stroke();

  // Inner plate
  ctx.fillStyle = '#101316';
  ctx.beginPath();
  ctx.roundRect(rect.x + 5, rect.y + 5, rect.w - 10, rect.h - 10, 4);
  ctx.fill();

  const cx = rect.x + rect.w * 0.5;

  // Big tactile physical push button
  const btnW = rect.w - 18;
  const btnH = rect.h * 0.44;
  const btnX = rect.x + 9;
  const btnY = rect.y + rect.h * 0.22;

  let topColor = '#991b1b';
  let botColor = '#5f1111';
  let glow = 'rgba(220,38,38,0.45)';
  if (powerOut) {
    topColor = '#272a2e';
    botColor = '#181a1d';
    glow = 'rgba(0,0,0,0)';
  } else if (closed) {
    topColor = '#15803d';
    botColor = '#0c4f26';
    glow = 'rgba(34,197,94,0.5)';
  }

  if (!powerOut) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = hovered ? 22 : 13;
  }
  const bg = ctx.createLinearGradient(0, btnY, 0, btnY + btnH);
  bg.addColorStop(0, topColor);
  bg.addColorStop(1, botColor);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(btnX, btnY, btnW, btnH, 4);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.strokeStyle = hovered ? '#fff4d4' : 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Label above button
  ctx.fillStyle = '#c8c3b8';
  ctx.font = `600 ${Math.max(8.5, Math.min(11, rect.w * 0.16))}px "IBM Plex Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, rect.y + rect.h * 0.13);

  // State text inside button
  ctx.fillStyle = powerOut ? '#666' : '#f8f6f0';
  ctx.font = `700 ${Math.max(8, Math.min(10.5, rect.w * 0.15))}px "IBM Plex Mono", monospace`;
  ctx.fillText(powerOut ? 'OFF' : closed ? 'FECH.' : 'ABRIR', cx, btnY + btnH * 0.5);

  // Shortcut key below button
  ctx.fillStyle = hovered ? '#f2b84b' : '#858a90';
  ctx.font = `500 ${Math.max(8, Math.min(10, rect.w * 0.15))}px "IBM Plex Mono", monospace`;
  ctx.fillText(`[${shortcut}]`, cx, rect.y + rect.h * 0.82);

  ctx.restore();
}

function drawSteelBlastDoor(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  anim: number,
  bangShake: number,
  isVent = false
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.w, rect.h);
  ctx.clip();

  const shakeX = bangShake > 0 ? Math.sin(performance.now() * 0.08) * bangShake * 5 : 0;
  const closedH = rect.h * anim;
  const topY = rect.y - rect.h + closedH;

  if (anim > 0.01) {
    const dg = ctx.createLinearGradient(rect.x, 0, rect.x + rect.w, 0);
    dg.addColorStop(0, '#2a3036');
    dg.addColorStop(0.5, '#464f57');
    dg.addColorStop(1, '#22272c');
    ctx.fillStyle = dg;
    ctx.fillRect(rect.x + shakeX, topY, rect.w, rect.h);

    // Horizontal armored slats
    const slats = isVent ? 6 : 9;
    ctx.strokeStyle = '#181c20';
    ctx.lineWidth = 3;
    for (let i = 1; i < slats; i++) {
      const sy = topY + (rect.h / slats) * i;
      ctx.beginPath();
      ctx.moveTo(rect.x + shakeX, sy);
      ctx.lineTo(rect.x + rect.w + shakeX, sy);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(rect.x + shakeX, sy + 2);
      ctx.lineTo(rect.x + rect.w + shakeX, sy + 2);
      ctx.stroke();
      ctx.strokeStyle = '#181c20';
      ctx.lineWidth = 3;
    }

    // Yellow/black industrial caution band near bottom edge
    const bandY = topY + rect.h - (isVent ? 18 : 26);
    ctx.fillStyle = '#d99a26';
    ctx.fillRect(rect.x + shakeX, bandY, rect.w, isVent ? 14 : 20);
    ctx.fillStyle = '#161618';
    for (let sx = -20; sx < rect.w + 20; sx += 26) {
      ctx.beginPath();
      ctx.moveTo(rect.x + sx + shakeX, bandY);
      ctx.lineTo(rect.x + sx + 12 + shakeX, bandY);
      ctx.lineTo(rect.x + sx + 4 + shakeX, bandY + (isVent ? 14 : 20));
      ctx.lineTo(rect.x + sx - 8 + shakeX, bandY + (isVent ? 14 : 20));
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

export function renderOffice(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  office: OfficeState,
  monsters: Record<string, MonsterState>,
  time: number,
  powerOut: boolean
): void {
  const L = getOfficeLayout(w, h, office.pan);
  const { worldW, offsetX, ceilingY, floorY } = L;

  const flicker = powerOut
    ? 0.08 + Math.sin(time * 3.1) * 0.02
    : 0.94 + Math.sin(time * 16.5) * 0.025 + (Math.sin(time * 41) > 0.98 ? -0.14 : 0);

  ctx.save();
  // Base dark mine concrete interior
  ctx.fillStyle = '#07090b';
  ctx.fillRect(0, 0, w, h);

  // Wall gradient with subtle warm overhead lamp
  const wallGrad = ctx.createRadialGradient(
    offsetX + worldW * 0.5,
    ceilingY + (floorY - ceilingY) * 0.15,
    30,
    offsetX + worldW * 0.5,
    floorY * 0.65,
    worldW * 0.58
  );
  if (powerOut) {
    wallGrad.addColorStop(0, '#0e1013');
    wallGrad.addColorStop(1, '#040506');
  } else {
    wallGrad.addColorStop(0, `rgba(60, 52, 42, ${flicker})`);
    wallGrad.addColorStop(0.55, `rgba(28, 30, 34, ${flicker})`);
    wallGrad.addColorStop(1, '#0c0f12');
  }
  ctx.fillStyle = wallGrad;
  ctx.fillRect(offsetX, ceilingY, worldW, floorY - ceilingY);

  // Concrete wall seams & mine steel ribs
  ctx.strokeStyle = 'rgba(0,0,0,0.42)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 8; i++) {
    const x = offsetX + (worldW / 8) * i;
    ctx.beginPath();
    ctx.moveTo(x, ceilingY);
    ctx.lineTo(x, floorY);
    ctx.stroke();
  }
  // Subtle grime baseboard
  ctx.fillStyle = '#111417';
  ctx.fillRect(offsetX, floorY - 26, worldW, 26);

  // Ceiling slab + industrial pipes
  ctx.fillStyle = '#0b0d10';
  ctx.fillRect(offsetX, 0, worldW, ceilingY);
  ctx.strokeStyle = '#262b30';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(offsetX, ceilingY + 18);
  ctx.lineTo(offsetX + worldW, ceilingY + 18);
  ctx.stroke();
  ctx.strokeStyle = '#3b2b20';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(offsetX, ceilingY + 32);
  ctx.lineTo(offsetX + worldW, ceilingY + 32);
  ctx.stroke();

  // Overhead hanging office work light
  const lampX = offsetX + worldW * 0.5;
  ctx.strokeStyle = '#1a1c1e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lampX, 0);
  ctx.lineTo(lampX, ceilingY + 28);
  ctx.stroke();
  ctx.fillStyle = '#23282e';
  ctx.beginPath();
  ctx.moveTo(lampX - 28, ceilingY + 42);
  ctx.lineTo(lampX - 10, ceilingY + 24);
  ctx.lineTo(lampX + 10, ceilingY + 24);
  ctx.lineTo(lampX + 28, ceilingY + 42);
  ctx.closePath();
  ctx.fill();
  if (!powerOut) {
    ctx.fillStyle = '#ffe5ad';
    ctx.shadowColor = '#f2b84b';
    ctx.shadowBlur = 24 * flicker;
    ctx.beginPath();
    ctx.arc(lampX, ceilingY + 42, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Floor perspective checkerboard/concrete
  const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
  floorGrad.addColorStop(0, '#14171a');
  floorGrad.addColorStop(1, '#070809');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(offsetX, floorY, worldW, h - floorY);

  // Subtle floor grid seams radiating out
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1.5;
  for (let i = -5; i <= 5; i++) {
    ctx.beginPath();
    ctx.moveTo(offsetX + worldW * 0.5 + i * 95, floorY);
    ctx.lineTo(offsetX + worldW * 0.5 + i * 190, h);
    ctx.stroke();
  }

  // Hanging warning poster on front wall left of vent
  const posterX = offsetX + worldW * 0.34;
  const posterY = ceilingY + (floorY - ceilingY) * 0.18;
  const posterW = Math.min(110, worldW * 0.068);
  const posterH = posterW * 1.32;
  ctx.fillStyle = powerOut ? '#141414' : '#322b23';
  ctx.strokeStyle = '#1b1815';
  ctx.lineWidth = 3;
  ctx.fillRect(posterX, posterY, posterW, posterH);
  ctx.strokeRect(posterX, posterY, posterW, posterH);
  ctx.fillStyle = powerOut ? '#222' : '#9a7e4a';
  ctx.font = `700 ${Math.max(8, posterW * 0.13)}px "Oswald", sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('SETOR 04', posterX + posterW * 0.5, posterY + posterH * 0.24);
  ctx.fillStyle = powerOut ? '#1c1c1c' : '#b8b0a1';
  ctx.font = `500 ${Math.max(6.5, posterW * 0.095)}px "IBM Plex Mono", monospace`;
  ctx.fillText('USE A', posterX + posterW * 0.5, posterY + posterH * 0.5);
  ctx.fillText('LANTERNA', posterX + posterW * 0.5, posterY + posterH * 0.64);
  ctx.fillText('NO ESCURO', posterX + posterW * 0.5, posterY + posterH * 0.78);

  // Flashlight pointer coords
  const flX = office.pointerX * w;
  const flY = office.pointerY * h;
  const flActive = office.flashlightOn && !powerOut;
  const flRadius = Math.max(w, h) * 0.25 * (office.flashlightFlicker || 1);

  const monsterAtLeft = Object.values(monsters).find((m) => m.location === 'left');
  const monsterAtRight = Object.values(monsters).find((m) => m.location === 'right');
  const monsterAtVent = Object.values(monsters).find((m) => m.location === 'vent');

  // Helper to render each dark opening with flashlight-gated monster reveal!
  const drawOpening = (
    rect: Rect,
    entry: EntryPoint,
    monster: MonsterState | undefined,
    doorAnim: number,
    bangShake: number,
    title: string
  ) => {
    const isVent = entry === 'vent';
    // Outer steel frame
    ctx.fillStyle = '#1b1f23';
    ctx.strokeStyle = '#384047';
    ctx.lineWidth = 3;
    ctx.fillRect(rect.x - 12, rect.y - 12, rect.w + 24, rect.h + (isVent ? 24 : 12));
    ctx.strokeRect(rect.x - 12, rect.y - 12, rect.w + 24, rect.h + (isVent ? 24 : 12));

    // Inner corridor pitch darkness
    ctx.save();
    ctx.beginPath();
    ctx.rect(rect.x, rect.y, rect.w, rect.h);
    ctx.clip();

    ctx.fillStyle = '#010202';
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

    // Subtle corridor perspective geometry visible when flashlight illuminates it
    const cx = rect.x + rect.w * 0.5;
    const cy = rect.y + rect.h * 0.5;
    const dist = Math.hypot(flX - cx, flY - cy);
    const lightIntensity = flActive ? Math.max(0, Math.min(1, 1 - dist / (flRadius * 1.15))) : 0;

    if (lightIntensity > 0.04) {
      const corridorG = ctx.createRadialGradient(flX, flY, 10, cx, cy, rect.w * 1.2);
      corridorG.addColorStop(0, `rgba(110, 96, 72, ${lightIntensity * 0.65})`);
      corridorG.addColorStop(0.6, `rgba(42, 38, 32, ${lightIntensity * 0.45})`);
      corridorG.addColorStop(1, 'rgba(2, 3, 4, 0.96)');
      ctx.fillStyle = corridorG;
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

      // Corridor timber/duct depth lines
      ctx.strokeStyle = `rgba(160, 145, 118, ${lightIntensity * 0.25})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(rect.x + rect.w * 0.2, rect.y + rect.h * 0.14, rect.w * 0.6, rect.h * 0.72);
      ctx.beginPath();
      ctx.moveTo(rect.x, rect.y);
      ctx.lineTo(rect.x + rect.w * 0.2, rect.y + rect.h * 0.14);
      ctx.moveTo(rect.x + rect.w, rect.y);
      ctx.lineTo(rect.x + rect.w * 0.8, rect.y + rect.h * 0.14);
      ctx.moveTo(rect.x, rect.y + rect.h);
      ctx.lineTo(rect.x + rect.w * 0.2, rect.y + rect.h * 0.86);
      ctx.moveTo(rect.x + rect.w, rect.y + rect.h);
      ctx.lineTo(rect.x + rect.w * 0.8, rect.y + rect.h * 0.86);
      ctx.stroke();

      // REVEAL MONSTER INSIDE WHEN FLASHLIGHT (F) SHINES ON IT!
      if (monster) {
        const mScale = isVent
          ? Math.min(rect.w / 170, rect.h / 130)
          : Math.min(rect.w / 145, rect.h / 290);
        const mx = isVent ? cx : entry === 'left' ? cx - 6 : cx + 6;
        const my = isVent ? cy + 36 : rect.y + rect.h * 0.62;
        drawMonster(ctx, monster.id, {
          x: mx,
          y: my,
          scale: mScale,
          time,
          pose: isVent ? 'vent' : 'door',
          eyeFocusX: entry === 'left' ? 0.5 : entry === 'right' ? -0.5 : 0,
          eyeFocusY: 0.1,
          alpha: Math.min(1, lightIntensity * 1.4),
        });
      }
    } else if (monster && !powerOut && Math.sin(time * 2.5) > 0.25) {
      // Barely perceptible eerie eye glints ONLY a fraction, encouraging player to press F!
      ctx.fillStyle = 'rgba(255, 220, 140, 0.08)';
      ctx.beginPath();
      ctx.arc(cx - 12, isVent ? cy : rect.y + rect.h * 0.34, 2, 0, Math.PI * 2);
      ctx.arc(cx + 12, isVent ? cy : rect.y + rect.h * 0.34, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Vent slats rim silhouette when open
    if (isVent) {
      ctx.strokeStyle = 'rgba(25, 30, 34, 0.72)';
      ctx.lineWidth = 4;
      for (let i = 1; i <= 4; i++) {
        const sy = rect.y + (rect.h / 5) * i;
        ctx.beginPath();
        ctx.moveTo(rect.x, sy);
        ctx.lineTo(rect.x + rect.w, sy);
        ctx.stroke();
      }
    }

    // Steel blast door sliding down
    drawSteelBlastDoor(ctx, rect, doorAnim, bangShake, isVent);

    // Subtle label above frame
    ctx.restore();
    ctx.fillStyle = '#8b8d8f';
    ctx.font = `600 ${Math.max(9.5, Math.min(12, w * 0.0085))}px "IBM Plex Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(title, cx, rect.y - 22);

    // Subtle contextual flashlight hint when open & dark
    if (doorAnim < 0.2 && !flActive && !powerOut && office.hoverTarget === (isVent ? 'vent' : entry === 'left' ? 'left_door' : 'right_door')) {
      ctx.fillStyle = 'rgba(242, 184, 75, 0.85)';
      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillText('Aperte [F] para lanterna', cx, rect.y + rect.h * 0.5);
    }
  };

  drawOpening(L.leftDoor, 'left', monsterAtLeft, office.leftDoorAnim, office.doorBangLeft, 'PORTA ESQUERDA');
  drawOpening(L.rightDoor, 'right', monsterAtRight, office.rightDoorAnim, office.doorBangRight, 'PORTA DIREITA');
  drawOpening(L.vent, 'vent', monsterAtVent, office.ventAnim, office.doorBangVent, 'DUTO DE VENTILAÇÃO');

  // 3 Physical Close/Open Control Buttons right beside each opening!
  drawControlButton(
    ctx,
    L.leftButton,
    'PORTA',
    'Q',
    office.leftDoorClosed,
    office.hoverTarget === 'left_button',
    powerOut
  );
  drawControlButton(
    ctx,
    L.rightButton,
    'PORTA',
    'E',
    office.rightDoorClosed,
    office.hoverTarget === 'right_button',
    powerOut
  );
  drawControlButton(
    ctx,
    L.ventButton,
    'DUTO',
    'W',
    office.ventClosed,
    office.hoverTarget === 'vent_button',
    powerOut
  );

  // SECURITY DESK (front center)
  const d = L.desk;
  // Legs / under-desk darkness
  ctx.fillStyle = '#090a0c';
  ctx.fillRect(d.x + 14, d.y + 24, d.w - 28, h - d.y);
  ctx.fillStyle = '#1b1d20';
  ctx.fillRect(d.x + 8, d.y + 18, 22, h - d.y);
  ctx.fillRect(d.x + d.w - 30, d.y + 18, 22, h - d.y);

  // Desk surface bevel
  const deskGrad = ctx.createLinearGradient(0, d.y - 12, 0, d.y + 34);
  deskGrad.addColorStop(0, '#3e332a');
  deskGrad.addColorStop(0.55, '#2b231d');
  deskGrad.addColorStop(1, '#1a1511');
  ctx.fillStyle = deskGrad;
  ctx.beginPath();
  ctx.moveTo(d.x - 16, d.y + 26);
  ctx.lineTo(d.x + 12, d.y - 12);
  ctx.lineTo(d.x + d.w - 12, d.y - 12);
  ctx.lineTo(d.x + d.w + 16, d.y + 26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#14110e';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Desk CRT Computer Monitor (click to open Cameras!)
  const c = L.computer;
  const compHover = office.hoverTarget === 'computer';
  // Monitor base & neck
  ctx.fillStyle = '#1f2326';
  ctx.fillRect(c.x + c.w * 0.36, c.y + c.h * 0.92, c.w * 0.28, 16);
  ctx.fillRect(c.x + c.w * 0.22, c.y + c.h * 1.0, c.w * 0.56, 10);

  // CRT chassis
  ctx.fillStyle = '#2d3135';
  ctx.strokeStyle = compHover ? '#f2b84b' : '#4a5158';
  ctx.lineWidth = compHover ? 3 : 2;
  ctx.beginPath();
  ctx.roundRect(c.x, c.y, c.w, c.h * 0.92, 8);
  ctx.fill();
  ctx.stroke();

  // Glowing phosphor screen
  const sx = c.x + 11;
  const sy = c.y + 11;
  const sw = c.w - 22;
  const sh = c.h * 0.92 - 26;
  ctx.fillStyle = powerOut ? '#050706' : '#0b1c15';
  ctx.fillRect(sx, sy, sw, sh);

  if (!powerOut) {
    // Mini green camera preview lines
    ctx.strokeStyle = 'rgba(134, 239, 172, 0.32)';
    ctx.lineWidth = 1;
    for (let gy = sy + 10; gy < sy + sh; gy += 12) {
      ctx.beginPath();
      ctx.moveTo(sx, gy);
      ctx.lineTo(sx + sw, gy);
      ctx.stroke();
    }
    ctx.fillStyle = compHover ? '#fde68a' : '#86efac';
    ctx.font = `600 ${Math.max(9.5, c.w * 0.08)}px "IBM Plex Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('CÂMERAS', sx + sw * 0.5, sy + sh * 0.44);
    ctx.fillStyle = 'rgba(200, 240, 210, 0.72)';
    ctx.font = `500 ${Math.max(8, c.w * 0.058)}px "IBM Plex Mono", monospace`;
    ctx.fillText('Clique ou [C]', sx + sw * 0.5, sy + sh * 0.68);
  }

  // Spinning Desk Fan (Ventilador em cima da mesa!)
  const fc = L.fanCenter;
  // Base & stem
  ctx.fillStyle = '#1b1f22';
  ctx.beginPath();
  ctx.ellipse(fc.x, d.y + 6, fc.r * 0.52, fc.r * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a3036';
  ctx.fillRect(fc.x - 6, fc.y + fc.r * 0.2, 12, d.y - fc.y - fc.r * 0.12);

  // Back guard shadow
  ctx.strokeStyle = '#363d44';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(fc.x, fc.y, fc.r, 0, Math.PI * 2);
  ctx.stroke();

  // Rotating metallic fan blades
  ctx.save();
  ctx.translate(fc.x, fc.y);
  ctx.rotate(office.fanAngle);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI * 0.5);
    ctx.fillStyle = powerOut ? '#222629' : 'rgba(130, 140, 148, 0.68)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(fc.r * 0.35, -fc.r * 0.32, fc.r * 0.84, -fc.r * 0.12);
    ctx.quadraticCurveTo(fc.r * 0.9, fc.r * 0.18, fc.r * 0.42, fc.r * 0.24);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Front wire safety cage rings & spokes
  ctx.strokeStyle = '#4c545c';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(fc.x, fc.y, fc.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(fc.x, fc.y, fc.r * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(fc.x, fc.y);
    ctx.lineTo(fc.x + Math.cos(a) * fc.r, fc.y + Math.sin(a) * fc.r);
    ctx.stroke();
  }
  // Center hub badge
  ctx.fillStyle = '#202428';
  ctx.beginPath();
  ctx.arc(fc.x, fc.y, fc.r * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5c6670';
  ctx.stroke();

  // Small rusted coffee mug & yellow flashlight prop on desk
  const mugX = d.x + d.w * 0.54;
  ctx.fillStyle = '#7c2d23';
  ctx.fillRect(mugX, d.y - 22, 18, 22);
  ctx.strokeStyle = '#9ca3af';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(mugX + 18, d.y - 11, 6, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.stroke();

  // REAL-TIME FIRST-PERSON FLASHLIGHT BEAM OVERLAY
  if (flActive) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const cone = ctx.createRadialGradient(flX, flY, 12, flX, flY, flRadius);
    cone.addColorStop(0, 'rgba(255, 240, 200, 0.34)');
    cone.addColorStop(0.45, 'rgba(255, 212, 132, 0.15)');
    cone.addColorStop(1, 'rgba(255, 200, 110, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.arc(flX, flY, flRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Subtle floating dust motes inside the flashlight beam
    ctx.fillStyle = 'rgba(255, 244, 214, 0.32)';
    for (let i = 0; i < 12; i++) {
      const ang = i * 2.1 + time * 0.35;
      const rad = (i * 19 + Math.sin(time + i) * 24) % (flRadius * 0.65);
      const dx = flX + Math.cos(ang) * rad;
      const dy = flY + Math.sin(ang) * rad * 0.7;
      ctx.beginPath();
      ctx.arc(dx, dy, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Deeper atmospheric gloom when flashlight is off
    ctx.fillStyle = 'rgba(3, 4, 6, 0.28)';
    ctx.fillRect(0, 0, w, h);
  }

  // Subtle first-person edge vignette
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.26, w * 0.5, h * 0.5, w * 0.74);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, powerOut ? 'rgba(0,0,0,0.96)' : 'rgba(0,0,0,0.72)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // Subtle ambient red glow when a monster bangs on a closed door/vent
  if (office.doorBangLeft > 0.05) {
    ctx.fillStyle = `rgba(220, 38, 38, ${office.doorBangLeft * 0.14})`;
    ctx.fillRect(0, 0, w * 0.25, h);
  }
  if (office.doorBangRight > 0.05) {
    ctx.fillStyle = `rgba(220, 38, 38, ${office.doorBangRight * 0.14})`;
    ctx.fillRect(w * 0.75, 0, w * 0.25, h);
  }
  if (office.doorBangVent > 0.05) {
    ctx.fillStyle = `rgba(220, 38, 38, ${office.doorBangVent * 0.14})`;
    ctx.fillRect(0, 0, w, h * 0.25);
  }

  ctx.restore();
}
