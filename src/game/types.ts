export type GamePhase =
  | 'TITLE'
  | 'CUTSCENE'
  | 'BLACKOUT'
  | 'WAKING_UP'
  | 'OFFICE'
  | 'JUMPSCARE'
  | 'GAME_OVER'
  | 'VICTORY';

export type MonsterId = 'sorrisao' | 'escavador' | 'rastejante';

export type CameraId = 'CAM1' | 'CAM2' | 'CAM3' | 'CAM4' | 'CAM5';

export type EntryPoint = 'left' | 'right' | 'vent';

export type MonsterLocation = CameraId | EntryPoint;

export interface CameraDef {
  id: CameraId;
  shortLabel: string;
  name: string;
  subtitle: string;
  mapX: number; // percentage 0..100 inside minimap
  mapY: number;
}

export interface MonsterDef {
  id: MonsterId;
  name: string;
  entry: EntryPoint;
  route: CameraId[]; // starts at CAM1 and moves step-by-step to the end, then enters `entry`
  accentColor: string;
  eyeColor: string;
}

export interface MonsterState {
  id: MonsterId;
  location: MonsterLocation;
  routeIndex: number; // index inside route, or route.length when at door/vent
  state: 'idle' | 'approaching' | 'at_entry';
  stepTimer: number;
  entryWaitTimer: number;
  entryWaitDuration: number;
  blockedTimer: number; // how long player kept door/vent closed while monster tries to force in
  seenAtEntry: boolean; // whether player shone flashlight on them at this entry
  twitchSeed: number;
}

export interface CutsceneState {
  elapsed: number;
  duration: number;
  caption: string;
  captionOpacity: number;
  friendPresent: boolean;
  monsterVisible: boolean;
  chasing: boolean;
  blackFlash: number;
  impactFlash: number;
  shake: number;
  cartSpeed: number;
  cartX: number;
  wheelAngle: number;
  friendHatDropped: boolean;
  friendHatTime: number;
  crashed: boolean;
}

export interface OfficeState {
  pan: number; // -1 (left door) .. 0 (desk/vent/computer) .. +1 (right door)
  targetPan: number;
  leftDoorClosed: boolean;
  rightDoorClosed: boolean;
  ventClosed: boolean;
  leftDoorAnim: number; // 0 open .. 1 closed
  rightDoorAnim: number;
  ventAnim: number;
  flashlightOn: boolean;
  flashlightFlicker: number;
  fanAngle: number;
  monitorOpen: boolean;
  monitorAnim: number; // 0 down .. 1 up
  activeCamera: CameraId;
  staticBurst: number; // 0..1 interference burst
  hoverTarget: InteractiveTarget | null;
  pointerX: number; // normalized 0..1 viewport
  pointerY: number; // normalized 0..1 viewport
  officeLightFlicker: number;
  doorBangLeft: number; // visual shake/flash on blocked slam
  doorBangRight: number;
  doorBangVent: number;
}

export type InteractiveTarget =
  | 'left_button'
  | 'right_button'
  | 'vent_button'
  | 'computer'
  | 'left_door'
  | 'right_door'
  | 'vent';

export interface HudSnapshot {
  phase: GamePhase;
  hourLabel: string;
  progress: number; // 0..1 shift progress
  power: number; // 0..100
  powerOut: boolean;
  flashlightOn: boolean;
  monitorOpen: boolean;
  activeCamera: CameraId;
  leftDoorClosed: boolean;
  rightDoorClosed: boolean;
  ventClosed: boolean;
  cutsceneCaption: string;
  cutsceneElapsed: number;
  wakeOpenness: number; // 0 closed .. 1 fully open
  jumpscareMonster: MonsterId | null;
  gameOverReason: string;
  muted: boolean;
  monstersAtEntryHint: string | null; // subtle directional sound caption e.g. "Passos à esquerda"
  bestNightCompleted: boolean;
  cameraAlert: boolean; // brief visual static indicator when movement occurs on cams
}

export const CAMERAS: CameraDef[] = [
  { id: 'CAM1', shortLabel: 'CAM 01', name: 'Sala Principal', subtitle: 'Alojamento dos Três', mapX: 50, mapY: 16 },
  { id: 'CAM5', shortLabel: 'CAM 05', name: 'Galeria de Ventilação', subtitle: 'Acesso ao Duto', mapX: 50, mapY: 42 },
  { id: 'CAM2', shortLabel: 'CAM 02', name: 'Corredor dos Trilhos', subtitle: 'Eixo Central', mapX: 50, mapY: 66 },
  { id: 'CAM3', shortLabel: 'CAM 03', name: 'Túnel Oeste', subtitle: 'Porta Esquerda', mapX: 18, mapY: 78 },
  { id: 'CAM4', shortLabel: 'CAM 04', name: 'Depósito Leste', subtitle: 'Porta Direita', mapX: 82, mapY: 78 },
];

export const MONSTER_DEFS: Record<MonsterId, MonsterDef> = {
  sorrisao: {
    id: 'sorrisao',
    name: 'O Sorrisão',
    entry: 'left',
    route: ['CAM1', 'CAM2', 'CAM3'],
    accentColor: '#d9d0c1',
    eyeColor: '#ffe082',
  },
  escavador: {
    id: 'escavador',
    name: 'O Escavador',
    entry: 'right',
    route: ['CAM1', 'CAM2', 'CAM4'],
    accentColor: '#b59d84',
    eyeColor: '#ff7a59',
  },
  rastejante: {
    id: 'rastejante',
    name: 'O Rastejante',
    entry: 'vent',
    route: ['CAM1', 'CAM5'],
    accentColor: '#aab5b0',
    eyeColor: '#a7f3d0',
  },
};

export const MONSTER_IDS: MonsterId[] = ['sorrisao', 'escavador', 'rastejante'];
