import { CameraId, MonsterId, MonsterState } from './types';
import { drawMonster } from './monsters';

export function renderCameraFeed(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  camera: CameraId,
  monsters: Record<MonsterId, MonsterState>,
  time: number,
  staticBurst: number
): void {
  ctx.save();

  // Slightly drifting handheld/mounted CCTV angle
  const driftX = Math.sin(time * 0.45) * 8;
  ctx.translate(driftX, 0);

  // Cold desaturated greenish-gray CRT base
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 30, w * 0.5, h * 0.5, w * 0.72);
  bg.addColorStop(0, '#2a332d');
  bg.addColorStop(0.65, '#131815');
  bg.addColorStop(1, '#070908');
  ctx.fillStyle = bg;
  ctx.fillRect(-30, 0, w + 60, h);

  const present = (Object.values(monsters) as MonsterState[]).filter(
    (m) => m.location === camera
  );

  if (camera === 'CAM1') {
    // SALA PRINCIPAL — All 3 monsters start standing here!
    // Back timber arches & concrete storage wall
    const floorY = h * 0.76;
    ctx.fillStyle = '#0e1310';
    ctx.fillRect(-30, floorY, w + 60, h - floorY);

    // Three wooden mining pillars
    for (const px of [0.16, 0.5, 0.84]) {
      ctx.fillStyle = '#1b201c';
      ctx.fillRect(w * px - 18, 0, 36, floorY);
    }

    // Old rail bumper + crates on sides
    ctx.fillStyle = '#232924';
    ctx.fillRect(w * 0.08, floorY - 58, 92, 58);
    ctx.fillRect(w * 0.82, floorY - 72, 108, 72);

    // Overhead swinging cage lamp illuminating the 3 monsters
    const lampSway = Math.sin(time * 1.1) * 14;
    ctx.strokeStyle = '#38423b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 0);
    ctx.lineTo(w * 0.5 + lampSway, h * 0.14);
    ctx.stroke();
    const lg = ctx.createRadialGradient(w * 0.5 + lampSway, h * 0.18, 8, w * 0.5, h * 0.52, w * 0.48);
    lg.addColorStop(0, 'rgba(205, 224, 208, 0.34)');
    lg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, w, h);

    // Draw each monster currently in Sala Principal at its dedicated spot
    const spots: Record<MonsterId, { x: number; y: number; s: number }> = {
      sorrisao: { x: w * 0.5, y: floorY - 125, s: Math.min(1.12, h / 620) },
      escavador: { x: w * 0.28, y: floorY - 96, s: Math.min(1.02, h / 650) },
      rastejante: { x: w * 0.72, y: floorY - 118, s: Math.min(0.98, h / 640) },
    };

    for (const m of present) {
      const sp = spots[m.id];
      drawMonster(ctx, m.id, {
        x: sp.x,
        y: sp.y,
        scale: sp.s,
        time: time + m.twitchSeed,
        pose: 'idle',
        eyeFocusX: Math.sin(time * 0.7 + m.twitchSeed) * 0.4,
        eyeFocusY: -0.1,
      });
    }

    // Floor label painted on concrete
    ctx.fillStyle = 'rgba(200, 220, 204, 0.22)';
    ctx.font = '600 13px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SETOR PRINCIPAL — ALOJAMENTO', w * 0.5, floorY + 34);
  } else if (camera === 'CAM2') {
    // CORREDOR DOS TRILHOS
    const cx = w * 0.5;
    const cy = h * 0.44;
    ctx.strokeStyle = 'rgba(180, 200, 184, 0.16)';
    ctx.lineWidth = 3;
    // Perspective tunnel frames
    for (let i = 0; i < 5; i++) {
      const p = 0.2 + i * 0.19;
      ctx.strokeRect(cx - w * p * 0.52, cy - h * p * 0.45, w * p * 1.04, h * p * 0.96);
    }
    // Rail tracks receding into dark center
    ctx.strokeStyle = 'rgba(190, 208, 194, 0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w * 0.32, h);
    ctx.lineTo(cx - 24, cy + 32);
    ctx.moveTo(w * 0.68, h);
    ctx.lineTo(cx + 24, cy + 32);
    ctx.stroke();

    // Rail ties
    ctx.lineWidth = 3;
    for (let i = 0; i < 9; i++) {
      const t = i / 9;
      const ty = cy + 40 + t * t * (h - cy - 40);
      const half = 28 + t * t * (w * 0.24);
      ctx.beginPath();
      ctx.moveTo(cx - half, ty);
      ctx.lineTo(cx + half, ty);
      ctx.stroke();
    }

    present.forEach((m, idx) => {
      drawMonster(ctx, m.id, {
        x: cx + (present.length > 1 ? (idx === 0 ? -90 : 90) : 0),
        y: h * 0.52,
        scale: Math.min(1.2, h / 580),
        time,
        pose: 'lurk',
        eyeFocusX: 0,
        eyeFocusY: 0.15,
      });
    });
  } else if (camera === 'CAM3') {
    // TÚNEL OESTE (approaching Porta Esquerda)
    const floorY = h * 0.8;
    ctx.fillStyle = '#0d120f';
    ctx.fillRect(-30, floorY, w + 60, h - floorY);
    // Steel frame approaching left door
    ctx.strokeStyle = 'rgba(170, 190, 174, 0.2)';
    ctx.lineWidth = 5;
    ctx.strokeRect(w * 0.18, h * 0.12, w * 0.64, h * 0.72);
    // Directional wall stencil
    ctx.fillStyle = 'rgba(205, 224, 208, 0.26)';
    ctx.font = '700 22px "Oswald", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('← PORTA ESQUERDA', w * 0.22, h * 0.24);

    present.forEach((m) => {
      drawMonster(ctx, m.id, {
        x: w * 0.52,
        y: h * 0.58,
        scale: Math.min(1.48, h / 460),
        time,
        pose: 'door',
        eyeFocusX: 0.15,
        eyeFocusY: 0,
      });
    });
  } else if (camera === 'CAM4') {
    // DEPÓSITO LESTE (approaching Porta Direita)
    const floorY = h * 0.82;
    ctx.fillStyle = '#0d120f';
    ctx.fillRect(-30, floorY, w + 60, h - floorY);

    // Industrial shelves on both sides
    ctx.fillStyle = '#1b221e';
    ctx.fillRect(w * 0.08, h * 0.18, 120, floorY - h * 0.18);
    ctx.fillRect(w * 0.76, h * 0.22, 136, floorY - h * 0.22);
    ctx.strokeStyle = 'rgba(180,200,185,0.18)';
    ctx.lineWidth = 3;
    for (let sy = h * 0.3; sy < floorY; sy += 66) {
      ctx.beginPath();
      ctx.moveTo(w * 0.08, sy);
      ctx.lineTo(w * 0.08 + 120, sy);
      ctx.moveTo(w * 0.76, sy);
      ctx.lineTo(w * 0.76 + 136, sy);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(205, 224, 208, 0.26)';
    ctx.font = '700 22px "Oswald", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('PORTA DIREITA →', w * 0.78, h * 0.24);

    present.forEach((m) => {
      drawMonster(ctx, m.id, {
        x: w * 0.48,
        y: h * 0.56,
        scale: Math.min(1.42, h / 480),
        time,
        pose: 'door',
        eyeFocusX: -0.15,
        eyeFocusY: 0,
      });
    });
  } else {
    // CAM5 — GALERIA DE VENTILAÇÃO
    const cx = w * 0.5;
    const cy = h * 0.5;
    // Metallic square duct rings
    ctx.strokeStyle = 'rgba(167, 243, 208, 0.18)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const p = 0.16 + i * 0.155;
      ctx.strokeRect(cx - w * p * 0.5, cy - h * p * 0.44, w * p, h * p * 0.88);
    }
    // Corner seam lines
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(cx - w * 0.08, cy - h * 0.07);
    ctx.moveTo(w, 0);
    ctx.lineTo(cx + w * 0.08, cy - h * 0.07);
    ctx.moveTo(0, h);
    ctx.lineTo(cx - w * 0.08, cy + h * 0.07);
    ctx.moveTo(w, h);
    ctx.lineTo(cx + w * 0.08, cy + h * 0.07);
    ctx.stroke();

    present.forEach((m) => {
      drawMonster(ctx, m.id, {
        x: cx,
        y: cy + 32,
        scale: Math.min(1.55, h / 440),
        time,
        pose: 'vent',
        eyeFocusX: 0,
        eyeFocusY: 0,
      });
    });
  }

  ctx.restore();

  // Slight phosphor monochrome tint
  ctx.fillStyle = 'rgba(110, 145, 118, 0.08)';
  ctx.fillRect(0, 0, w, h);

  // Subtle ambient TV noise snow + strong burst when switching/monster moves
  const noiseAlpha = 0.055 + staticBurst * 0.52;
  const barCount = Math.floor(24 + staticBurst * 160);
  for (let i = 0; i < barCount; i++) {
    const ny = Math.random() * h;
    const nw = 30 + Math.random() * (staticBurst > 0.2 ? w * 0.7 : 180);
    const nx = Math.random() * w;
    const bright = Math.floor(175 + Math.random() * 80);
    ctx.fillStyle = `rgba(${bright}, ${bright + 5}, ${bright}, ${noiseAlpha * (0.4 + Math.random() * 0.6)})`;
    ctx.fillRect(nx, ny, nw, staticBurst > 0.2 ? 3 + Math.random() * 5 : 1.5);
  }

  if (staticBurst > 0.45) {
    ctx.fillStyle = `rgba(220, 232, 224, ${(staticBurst - 0.45) * 0.22})`;
    ctx.fillRect(0, 0, w, h);
  }

  // Heavy CCTV vignette
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.2, w * 0.5, h * 0.5, w * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.88)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}
