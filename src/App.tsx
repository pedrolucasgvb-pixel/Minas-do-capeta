import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Flashlight,
  FlashlightOff,
  RotateCcw,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GameEngine } from './game/engine';
import { CAMERAS, HudSnapshot } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'TITLE',
  hourLabel: '12:00 AM',
  progress: 0,
  power: 100,
  powerOut: false,
  flashlightOn: false,
  monitorOpen: false,
  activeCamera: 'CAM1',
  leftDoorClosed: false,
  rightDoorClosed: false,
  ventClosed: false,
  cutsceneCaption: '',
  cutsceneElapsed: 0,
  wakeOpenness: 0,
  jumpscareMonster: null,
  gameOverReason: '',
  muted: false,
  monstersAtEntryHint: null,
  bestNightCompleted: false,
  cameraAlert: false,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new GameEngine(canvas, (snap) => setHud(snap));
    engineRef.current = engine;
    engine.start();
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const currentCam = CAMERAS.find((c) => c.id === hud.activeCamera) || CAMERAS[0];
  const eyelidPct = Math.max(0, Math.min(50, (1 - hud.wakeOpenness) * 52));
  const wakeBlurPx = Math.max(0, (1 - hud.wakeOpenness) * 10);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#07090b] text-[#e5e2dc]">
      {/* Main Full-Viewport Game Canvas */}
      <canvas
        ref={canvasRef}
        className="block w-full h-full touch-none"
        style={
          hud.phase === 'WAKING_UP' && wakeBlurPx > 0.2
            ? { filter: `blur(${wakeBlurPx.toFixed(1)}px)` }
            : undefined
        }
      />

      {/* TITLE SCREEN */}
      {hud.phase === 'TITLE' && (
        <div className="absolute inset-0 flex flex-col justify-between p-8 md:p-14 lg:p-16 pointer-events-none">
          <div className="flex items-center justify-between">
            <div className="text-xs font-mono-hud tracking-widest text-[#b3aea4] uppercase">
              Setor 04 · Mina Abandonada
            </div>
            <button
              onClick={() => engineRef.current?.toggleMute()}
              className="pointer-events-auto inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#d8d3c8] bg-black/45 hover:bg-black/70 border border-white/15 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
              aria-label={hud.muted ? 'Ativar som' : 'Silenciar som'}
            >
              {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>{hud.muted ? 'Som desligado' : 'Som ligado'}</span>
            </button>
          </div>

          <div className="max-w-xl">
            <p className="text-xs font-mono-hud text-[#f2b84b] tracking-widest mb-3">
              Noite 1 · 12:00 AM – 06:00 AM
              {hud.bestNightCompleted ? ' · Concluída' : ''}
            </p>
            <h1 className="font-display text-6xl sm:text-7xl md:text-8xl font-bold tracking-tight text-[#f4efe6] leading-[0.95] text-balance">
              Mina do Sorriso
            </h1>
            <p className="mt-5 text-sm sm:text-base text-[#b8b2a6] leading-relaxed max-w-md">
              Algo longo e sorridente seguiu você pelos trilhos. Vigie as câmeras, acenda a
              lanterna no escuro e feche as portas e o duto antes que ele entre.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3 pointer-events-auto">
              <button
                onClick={() => engineRef.current?.startNewGame(true)}
                className="px-7 py-3 text-sm font-semibold text-[#0b0d0f] bg-[#f2b84b] hover:bg-[#ffd075] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2b84b]"
              >
                Jogar
              </button>
              <button
                onClick={() => engineRef.current?.startNewGame(false)}
                className="px-5 py-3 text-sm font-medium text-[#e5e0d6] bg-white/8 hover:bg-white/15 border border-white/15 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
              >
                Pular cutscene
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono-hud text-[#8f8b82]">
            <span>F · Lanterna</span>
            <span aria-hidden="true">·</span>
            <span>C · Câmeras</span>
            <span aria-hidden="true">·</span>
            <span>Q / W / E · Portas e Duto</span>
            <span aria-hidden="true">·</span>
            <span>Mouse · Olhar ao redor</span>
          </div>
        </div>
      )}

      {/* 2D MINECART CUTSCENE OVERLAY */}
      {hud.phase === 'CUTSCENE' && (
        <div className="absolute inset-0 pointer-events-none flex flex-col justify-between">
          {/* Cinematic Letterbox Top */}
          <div className="h-[10vh] bg-black flex items-center justify-end px-6">
            <button
              onClick={() => engineRef.current?.skipCutscene()}
              className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#d8d3c8] hover:text-white bg-white/10 hover:bg-white/20 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Pular cutscene</span>
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Cinematic Letterbox Bottom with Subtitles */}
          <div className="h-[12vh] bg-black flex items-center justify-center px-6 text-center">
            {hud.cutsceneCaption && (
              <p className="text-sm sm:text-base md:text-lg font-medium text-[#f2ece0] tracking-wide max-w-2xl">
                {hud.cutsceneCaption}
              </p>
            )}
          </div>
        </div>
      )}

      {/* WAKING UP — FIRST-PERSON EYELID OPENING ANIMATION */}
      {hud.phase === 'WAKING_UP' && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div
            className="absolute inset-x-0 top-0 bg-black will-change-transform"
            style={{
              height: `${eyelidPct + 4}%`,
              borderBottomLeftRadius: '50% 24px',
              borderBottomRightRadius: '50% 24px',
              boxShadow: '0 24px 48px rgba(0,0,0,0.95)',
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0 bg-black will-change-transform"
            style={{
              height: `${eyelidPct + 4}%`,
              borderTopLeftRadius: '50% 24px',
              borderTopRightRadius: '50% 24px',
              boxShadow: '0 -24px 48px rgba(0,0,0,0.95)',
            }}
          />
          <div
            className="absolute inset-0 flex items-end justify-center pb-14 transition-opacity duration-300"
            style={{ opacity: Math.min(1, hud.wakeOpenness) * (1 - Math.max(0, hud.wakeOpenness - 0.7) * 3) }}
          >
            <p className="text-sm font-medium text-[#e5dfd3]/85 tracking-wide">
              Onde eu estou...?
            </p>
          </div>
        </div>
      )}

      {/* CCTV CAMERA MONITOR OVERLAY */}
      {hud.phase === 'OFFICE' && hud.monitorOpen && (
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute inset-0 crt-scanlines opacity-80" />
          <div className="absolute inset-0 crt-vignette" />
          <div className="absolute inset-4 border border-[#a9c2af]/30 rounded-sm">
            {/* Top-left camera info */}
            <div className="absolute top-4 left-5 flex flex-col gap-0.5 text-[#dce8de] font-mono-hud animate-crt-flicker">
              <div className="flex items-center gap-2 text-sm font-semibold tracking-wider">
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-red-600" aria-hidden="true" />
                <span>{currentCam.shortLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{currentCam.name}</span>
              </div>
              <div className="text-xs text-[#9eb5a3]">{currentCam.subtitle}</div>
            </div>

            {/* Bottom-right interactive mine floorplan minimap */}
            <div className="pointer-events-auto absolute bottom-5 right-5 w-[260px] sm:w-[300px] bg-black/75 border border-[#8fa895]/45 p-3 rounded-sm backdrop-blur-[2px]">
              <div className="flex items-center justify-between text-[11px] font-mono-hud text-[#c8dccb] mb-2">
                <span>Mapa das Câmeras</span>
                <span className="text-[#8ea693]">Teclas 1–5</span>
              </div>

              <div className="relative h-[168px] border border-[#6e8574]/30 bg-[#0b110d]/85">
                {/* Connecting corridor lines */}
                <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                  <line x1="50" y1="16" x2="50" y2="66" stroke="rgba(167,201,176,0.38)" strokeWidth="1.2" />
                  <line x1="50" y1="66" x2="18" y2="78" stroke="rgba(167,201,176,0.38)" strokeWidth="1.2" />
                  <line x1="50" y1="66" x2="82" y2="78" stroke="rgba(167,201,176,0.38)" strokeWidth="1.2" />
                  <line x1="18" y1="78" x2="40" y2="92" stroke="rgba(242,184,75,0.4)" strokeWidth="1" strokeDasharray="2 2" />
                  <line x1="82" y1="78" x2="60" y2="92" stroke="rgba(242,184,75,0.4)" strokeWidth="1" strokeDasharray="2 2" />
                  <line x1="50" y1="42" x2="50" y2="88" stroke="rgba(167,243,208,0.25)" strokeWidth="1" strokeDasharray="2 2" />
                </svg>

                {/* Office indicator box */}
                <div className="absolute left-1/2 -translate-x-1/2 bottom-1 px-2.5 py-0.5 text-[9px] font-mono-hud text-[#f2b84b] border border-[#f2b84b]/60 bg-black/80 whitespace-nowrap">
                  SALA (VOCÊ)
                </div>

                {/* Clickable camera nodes */}
                {CAMERAS.map((cam) => {
                  const active = cam.id === hud.activeCamera;
                  return (
                    <button
                      key={cam.id}
                      onClick={() => engineRef.current?.selectCamera(cam.id)}
                      style={{ left: `${cam.mapX}%`, top: `${cam.mapY}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 px-2 py-1 text-[10px] font-mono-hud font-semibold rounded-[2px] border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#2f6e44] text-white border-[#bbf7d0]'
                          : 'bg-[#121914] text-[#b9cebe] border-[#6d8573]/70 hover:bg-[#1e2b21]'
                      }`}
                    >
                      {cam.shortLabel.replace('CAM 0', 'C')}
                    </button>
                  );
                })}
              </div>

              <div className="mt-2 flex items-center justify-between text-[10px] font-mono-hud text-[#99b09e]">
                <span>C1: Sala Principal</span>
                <span>C5: Duto</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ACTIVE OFFICE HUD */}
      {hud.phase === 'OFFICE' && (
        <>
          {/* Top Bar HUD (minimal, unboxed typography) */}
          <div className="absolute top-0 inset-x-0 flex items-start justify-between p-5 md:p-6 pointer-events-none">
            <div className="flex items-center gap-4">
              <div className="font-mono-hud text-sm sm:text-base font-semibold">
                <span className={hud.power <= 20 ? 'text-red-400' : 'text-[#f4efe6]'}>
                  Energia: {hud.power}%
                </span>
              </div>
              <button
                onClick={() => engineRef.current?.toggleMute()}
                className="pointer-events-auto p-2 text-[#c9c3b8] hover:text-white bg-black/45 hover:bg-black/70 border border-white/12 rounded-md transition-colors cursor-pointer"
                aria-label={hud.muted ? 'Ativar som' : 'Silenciar som'}
              >
                {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>

            <div className="text-right font-mono-hud">
              <div className="text-lg sm:text-2xl font-semibold text-[#f4efe6] leading-none">
                {hud.hourLabel}
              </div>
              <div className="mt-1 text-xs text-[#a59f94]">Noite 1 · Turno da Mina</div>
            </div>
          </div>

          {/* Subtle directional audio / discovery caption */}
          {hud.monstersAtEntryHint && (
            <div className="absolute top-16 inset-x-0 flex justify-center pointer-events-none px-4">
              <div className="px-4 py-1.5 bg-black/75 border border-[#f2b84b]/35 rounded-md text-xs sm:text-sm font-medium text-[#f5e3bf] text-center">
                {hud.monstersAtEntryHint}
              </div>
            </div>
          )}

          {/* Power Out Warning */}
          {hud.powerOut && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <p className="font-mono-hud text-sm sm:text-base text-red-400 tracking-wide bg-black/70 px-4 py-2 rounded-md">
                Energia esgotada... as portas abriram.
              </p>
            </div>
          )}

          {/* Side Pan Buttons for touch / narrow viewports */}
          {!hud.monitorOpen && (
            <>
              <button
                onClick={() => engineRef.current?.nudgePan(-0.65)}
                className="md:hidden absolute left-2 top-1/2 -translate-y-1/2 p-2.5 bg-black/45 border border-white/15 rounded-md text-[#e5dfd3]"
                aria-label="Olhar para a esquerda"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => engineRef.current?.nudgePan(0.65)}
                className="md:hidden absolute right-2 top-1/2 -translate-y-1/2 p-2.5 bg-black/45 border border-white/15 rounded-md text-[#e5dfd3]"
                aria-label="Olhar para a direita"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          {/* Bottom Interactive Action Bar */}
          <div className="absolute bottom-4 inset-x-0 flex flex-col items-center gap-2 pointer-events-none px-4">
            <div className="pointer-events-auto flex items-center gap-2.5">
              {!hud.monitorOpen && (
                <button
                  onClick={() => engineRef.current?.toggleFlashlight()}
                  disabled={hud.powerOut}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 ${
                    hud.flashlightOn
                      ? 'bg-[#f2b84b] text-[#0b0d0f] border-[#ffe3a3]'
                      : 'bg-black/70 text-[#e5e0d6] border-white/20 hover:bg-black/85'
                  }`}
                >
                  {hud.flashlightOn ? (
                    <Flashlight className="w-4 h-4" />
                  ) : (
                    <FlashlightOff className="w-4 h-4" />
                  )}
                  <span>Lanterna {hud.flashlightOn ? 'ligada' : 'desligada'} [F]</span>
                </button>
              )}

              <button
                onClick={() => engineRef.current?.toggleMonitor()}
                disabled={hud.powerOut}
                className={`inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 ${
                  hud.monitorOpen
                    ? 'bg-[#254f34] text-[#eefcf2] border-[#86efac]/70'
                    : 'bg-black/70 text-[#e5e0d6] border-white/20 hover:bg-black/85'
                }`}
              >
                <Camera className="w-4 h-4" />
                <span>{hud.monitorOpen ? 'Fechar câmeras [C]' : 'Câmeras [C]'}</span>
                {!hud.monitorOpen && hud.cameraAlert && (
                  <span className="text-[11px] font-mono-hud text-[#f2b84b]">· Movimento</span>
                )}
              </button>
            </div>

            {!hud.monitorOpen && (
              <div className="text-[11px] font-mono-hud text-[#9e998f] hidden sm:block">
                Clique nos botões na parede ou use Q (Esq) · W (Duto) · E (Dir)
              </div>
            )}
          </div>
        </>
      )}

      {/* GAME OVER SCREEN */}
      {hud.phase === 'GAME_OVER' && (
        <div className="absolute inset-0 bg-black/92 flex flex-col items-center justify-center p-8 text-center">
          <p className="font-mono-hud text-xs tracking-widest text-red-400 uppercase mb-3">
            Fim de Turno · {hud.hourLabel}
          </p>
          <h2 className="font-display text-5xl sm:text-6xl font-bold text-[#f4efe6] tracking-tight">
            Você foi pego
          </h2>
          <p className="mt-4 text-sm sm:text-base text-[#b8b2a6] max-w-md">
            {hud.gameOverReason || 'As luzes se apagaram na mina.'}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => engineRef.current?.startNewGame(false)}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#0b0d0f] bg-[#f2b84b] hover:bg-[#ffd075] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Jogar novamente</span>
            </button>
            <button
              onClick={() => engineRef.current?.startNewGame(true)}
              className="px-5 py-3 text-sm font-medium text-[#e5e0d6] bg-white/8 hover:bg-white/15 border border-white/15 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Rever cutscene
            </button>
          </div>
        </div>
      )}

      {/* VICTORY SCREEN (06:00 AM) */}
      {hud.phase === 'VICTORY' && (
        <div className="absolute inset-0 bg-[#090d10]/95 flex flex-col items-center justify-center p-8 text-center">
          <p className="font-mono-hud text-xs tracking-widest text-[#f2b84b] uppercase mb-3">
            Noite 1 Concluída
          </p>
          <h2 className="font-display text-6xl sm:text-7xl font-bold text-[#f6f1e7] tracking-tight font-mono-hud">
            06:00 AM
          </h2>
          <p className="mt-4 text-sm sm:text-base text-[#c4bfb3] max-w-md">
            O apito da mina tocou. Os três recuaram para o fundo do túnel... por enquanto.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => engineRef.current?.startNewGame(false)}
              className="px-6 py-3 text-sm font-semibold text-[#0b0d0f] bg-[#f2b84b] hover:bg-[#ffd075] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Jogar novamente
            </button>
            <button
              onClick={() => engineRef.current?.startNewGame(true)}
              className="px-5 py-3 text-sm font-medium text-[#e5e0d6] bg-white/8 hover:bg-white/15 border border-white/15 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Rever cutscene
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
