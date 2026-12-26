import {
  CameraId,
  CutsceneState,
  EntryPoint,
  GamePhase,
  HudSnapshot,
  InteractiveTarget,
  MONSTER_DEFS,
  MONSTER_IDS,
  MonsterId,
  MonsterState,
  OfficeState,
} from './types';
import { HorrorAudio } from './audio';
import { createCutsceneState, renderCutscene, stepCutscene } from './cutscene';
import {
  hitTestOffice,
  isFlashlightIlluminatingEntry,
  renderOffice,
} from './office';
import { renderCameraFeed } from './cameras';
import { drawMonster } from './monsters';

const SHIFT_DURATION_SECONDS = 210; // 35s per hour (12 AM -> 6 AM)
const BEST_STORAGE_KEY = 'mina_do_sorriso_completed_v1';

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private audio = new HorrorAudio();
  private onSnapshot: (snap: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTs = 0;
  private elapsed = 0;
  private snapshotAccum = 0;

  private width = 1280;
  private height = 720;

  private phase: GamePhase = 'TITLE';
  private cutscene: CutsceneState = createCutsceneState();
  private cutsceneFlags = { vanished: false, chaseStarted: false, crashed: false };

  private blackoutTimer = 0;
  private wakeTimer = 0;
  private wakeHeartbeatStep = 0;
  private wakeOpenness = 0;

  private shiftElapsed = 0;
  private power = 100;
  private powerOut = false;

  private office: OfficeState = this.createInitialOffice();
  private monsters: Record<MonsterId, MonsterState> = this.createInitialMonsters();

  // Strict single-attacker AI pacing
  private activeAttacker: MonsterId | null = null;
  private lastAttacker: MonsterId | null = null;
  private attackCooldown = 8.5; // calm seconds before ANY monster starts moving
  private cameraAlertTimer = 0;
  private entryHintText: string | null = null;
  private entryHintTimer = 0;

  private jumpscareMonster: MonsterId | null = null;
  private jumpscareTimer = 0;
  private gameOverReason = '';
  private bestNightCompleted = false;

  private keysDown = new Set<string>();

  constructor(canvas: HTMLCanvasElement, onSnapshot: (snap: HudSnapshot) => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;
    this.onSnapshot = onSnapshot;

    try {
      this.bestNightCompleted = localStorage.getItem(BEST_STORAGE_KEY) === '1';
    } catch {
      this.bestNightCompleted = false;
    }

    this.handleResize();
    this.bindEvents();
    this.emitSnapshot();
  }

  private createInitialOffice(): OfficeState {
    return {
      pan: 0,
      targetPan: 0,
      leftDoorClosed: false,
      rightDoorClosed: false,
      ventClosed: false,
      leftDoorAnim: 0,
      rightDoorAnim: 0,
      ventAnim: 0,
      flashlightOn: false,
      flashlightFlicker: 1,
      fanAngle: 0,
      monitorOpen: false,
      monitorAnim: 0,
      activeCamera: 'CAM1',
      staticBurst: 0,
      hoverTarget: null,
      pointerX: 0.5,
      pointerY: 0.5,
      officeLightFlicker: 1,
      doorBangLeft: 0,
      doorBangRight: 0,
      doorBangVent: 0,
    };
  }

  private createInitialMonsters(): Record<MonsterId, MonsterState> {
    return {
      sorrisao: {
        id: 'sorrisao',
        location: 'CAM1',
        routeIndex: 0,
        state: 'idle',
        stepTimer: 0,
        entryWaitTimer: 0,
        entryWaitDuration: 9,
        blockedTimer: 0,
        seenAtEntry: false,
        twitchSeed: 0.3,
      },
      escavador: {
        id: 'escavador',
        location: 'CAM1',
        routeIndex: 0,
        state: 'idle',
        stepTimer: 0,
        entryWaitTimer: 0,
        entryWaitDuration: 9,
        blockedTimer: 0,
        seenAtEntry: false,
        twitchSeed: 2.1,
      },
      rastejante: {
        id: 'rastejante',
        location: 'CAM1',
        routeIndex: 0,
        state: 'idle',
        stepTimer: 0,
        entryWaitTimer: 0,
        entryWaitDuration: 9,
        blockedTimer: 0,
        seenAtEntry: false,
        twitchSeed: 4.4,
      },
    };
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTs = performance.now();
    const loop = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.audio.silenceLoops();
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
  }

  private handleResize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width);
    const py = (e.clientY - rect.top) / Math.max(1, rect.height);
    this.office.pointerX = Math.max(0, Math.min(1, px));
    this.office.pointerY = Math.max(0, Math.min(1, py));

    if (this.phase === 'OFFICE' && !this.office.monitorOpen) {
      // Map cursor X cleanly to panoramic look (-1 left door .. +1 right door)
      const centered = (this.office.pointerX - 0.5) * 2;
      const curved = Math.sign(centered) * Math.pow(Math.min(1, Math.abs(centered)), 1.15);
      this.office.targetPan = curved;

      const hit = hitTestOffice(
        e.clientX - rect.left,
        e.clientY - rect.top,
        this.width,
        this.height,
        this.office
      );
      this.office.hoverTarget = hit;
      const clickable: InteractiveTarget[] = ['left_button', 'right_button', 'vent_button', 'computer'];
      this.canvas.style.cursor = hit && clickable.includes(hit) ? 'pointer' : 'crosshair';
    } else {
      this.office.hoverTarget = null;
      this.canvas.style.cursor = 'default';
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.audio.unlock();
    if (this.phase !== 'OFFICE' || this.office.monitorOpen) return;
    const rect = this.canvas.getBoundingClientRect();
    const hit = hitTestOffice(
      e.clientX - rect.left,
      e.clientY - rect.top,
      this.width,
      this.height,
      this.office
    );
    if (hit === 'left_button') this.toggleEntryDoor('left');
    else if (hit === 'right_button') this.toggleEntryDoor('right');
    else if (hit === 'vent_button') this.toggleEntryDoor('vent');
    else if (hit === 'computer') this.toggleMonitor();
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const key = e.key.toLowerCase();
    this.keysDown.add(key);

    if (this.phase === 'CUTSCENE' && (key === 'enter' || key === 'escape')) {
      this.skipCutscene();
      return;
    }

    if (this.phase !== 'OFFICE') return;
    this.audio.unlock();

    if (e.repeat) return;

    if (key === 'f') {
      this.toggleFlashlight();
    } else if (key === 'c' || key === ' ' || key === 'tab') {
      e.preventDefault();
      this.toggleMonitor();
    } else if (key === 'q') {
      this.toggleEntryDoor('left');
    } else if (key === 'w') {
      this.toggleEntryDoor('vent');
    } else if (key === 'e') {
      this.toggleEntryDoor('right');
    } else if (this.office.monitorOpen && ['1', '2', '3', '4', '5'].includes(key)) {
      this.selectCamera(`CAM${key}` as CameraId);
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysDown.delete(e.key.toLowerCase());
  };

  // Public UI actions
  public startNewGame(withCutscene = true): void {
    this.audio.unlock();
    this.shiftElapsed = 0;
    this.power = 100;
    this.powerOut = false;
    this.office = this.createInitialOffice();
    this.monsters = this.createInitialMonsters();
    this.activeAttacker = null;
    this.lastAttacker = null;
    this.attackCooldown = 8.5; // generous calm start so player explores the room
    this.cameraAlertTimer = 0;
    this.entryHintText = null;
    this.entryHintTimer = 0;
    this.jumpscareMonster = null;
    this.jumpscareTimer = 0;
    this.gameOverReason = '';

    if (withCutscene) {
      this.cutscene = createCutsceneState();
      this.cutsceneFlags = { vanished: false, chaseStarted: false, crashed: false };
      this.phase = 'CUTSCENE';
    } else {
      this.beginWakeUp();
    }
    this.emitSnapshot();
  }

  public skipCutscene(): void {
    this.audio.unlock();
    if (this.phase !== 'CUTSCENE' && this.phase !== 'BLACKOUT') return;
    this.beginWakeUp();
    this.emitSnapshot();
  }

  private beginBlackout(): void {
    this.phase = 'BLACKOUT';
    this.blackoutTimer = 1.65;
    this.audio.setEnvironmentLevels({ drone: 0.08, fan: 0, cart: 0, ring: 0.06 });
    this.audio.playHeartbeat();
  }

  private beginWakeUp(): void {
    this.phase = 'WAKING_UP';
    this.wakeTimer = 0;
    this.wakeHeartbeatStep = 0;
    this.wakeOpenness = 0;
    this.office.pan = 0;
    this.office.targetPan = 0;
    this.audio.setEnvironmentLevels({ drone: 0.14, fan: 0.05, cart: 0, ring: 0.05 });
    this.emitSnapshot();
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.audio.toggleMute();
    this.emitSnapshot();
  }

  public toggleFlashlight(): void {
    if (this.phase !== 'OFFICE' || this.powerOut || this.office.monitorOpen) return;
    this.audio.unlock();
    this.office.flashlightOn = !this.office.flashlightOn;
    this.audio.playClick(this.office.flashlightOn ? 920 : 620);
    this.emitSnapshot();
  }

  public toggleMonitor(): void {
    if (this.phase !== 'OFFICE' || this.powerOut) return;
    this.audio.unlock();
    this.office.monitorOpen = !this.office.monitorOpen;
    if (this.office.monitorOpen) {
      this.office.flashlightOn = false;
      this.office.staticBurst = 0.72;
      this.audio.playCameraStatic(0.24);
    } else {
      this.audio.playClick(540);
    }
    this.emitSnapshot();
  }

  public selectCamera(cam: CameraId): void {
    if (this.phase !== 'OFFICE' || !this.office.monitorOpen) return;
    if (this.office.activeCamera === cam) return;
    this.audio.unlock();
    this.office.activeCamera = cam;
    this.office.staticBurst = 0.65;
    this.audio.playCameraStatic(0.16);
    this.emitSnapshot();
  }

  public toggleEntryDoor(entry: EntryPoint): void {
    if (this.phase !== 'OFFICE' || this.powerOut) return;
    this.audio.unlock();
    if (entry === 'left') {
      this.office.leftDoorClosed = !this.office.leftDoorClosed;
      this.audio.playDoorSlam(this.office.leftDoorClosed, false);
    } else if (entry === 'right') {
      this.office.rightDoorClosed = !this.office.rightDoorClosed;
      this.audio.playDoorSlam(this.office.rightDoorClosed, false);
    } else {
      this.office.ventClosed = !this.office.ventClosed;
      this.audio.playDoorSlam(this.office.ventClosed, true);
    }
    this.emitSnapshot();
  }

  public nudgePan(delta: number): void {
    if (this.phase !== 'OFFICE' || this.office.monitorOpen) return;
    this.office.targetPan = Math.max(-1, Math.min(1, this.office.targetPan + delta));
  }

  private isEntryClosed(entry: EntryPoint): boolean {
    if (entry === 'left') return this.office.leftDoorClosed;
    if (entry === 'right') return this.office.rightDoorClosed;
    return this.office.ventClosed;
  }

  private update(dt: number): void {
    this.elapsed += dt;

    if (this.phase === 'TITLE') {
      this.audio.silenceLoops();
      return;
    }

    if (this.phase === 'CUTSCENE') {
      this.audio.setEnvironmentLevels({
        drone: this.cutscene.monsterVisible ? 0.16 : 0.08,
        fan: 0,
        cart: this.cutscene.crashed ? 0 : 0.12 + this.cutscene.cartSpeed * 0.032,
        cartSpeed: Math.min(2, this.cutscene.cartSpeed * 0.25),
        ring: 0,
      });

      stepCutscene(
        this.cutscene,
        dt,
        {
          onVanish: () => {
            this.audio.playVanishGlitch();
          },
          onChaseStart: () => {
            this.audio.playMonsterRoar(0.85);
          },
          onCrash: () => {
            this.audio.playCrash();
          },
          onComplete: () => {
            this.beginBlackout();
          },
        },
        this.cutsceneFlags
      );
      this.snapshotAccum += dt;
      if (this.snapshotAccum >= 0.08) {
        this.snapshotAccum = 0;
        this.emitSnapshot();
      }
      return;
    }

    if (this.phase === 'BLACKOUT') {
      this.blackoutTimer -= dt;
      if (this.blackoutTimer <= 0) {
        this.beginWakeUp();
      }
      return;
    }

    if (this.phase === 'WAKING_UP') {
      this.wakeTimer += dt;
      const t = this.wakeTimer;
      // Realistic slow eyelid blink-open choreography!
      if (t < 0.7) this.wakeOpenness = Math.min(0.28, (t / 0.7) * 0.28);
      else if (t < 1.15) this.wakeOpenness = Math.max(0.03, 0.28 - ((t - 0.7) / 0.45) * 0.25);
      else if (t < 2.2) this.wakeOpenness = 0.03 + ((t - 1.15) / 1.05) * 0.52;
      else if (t < 2.55) this.wakeOpenness = Math.max(0.18, 0.55 - ((t - 2.2) / 0.35) * 0.37);
      else if (t < 3.65) this.wakeOpenness = Math.min(1, 0.18 + ((t - 2.55) / 1.1) * 0.82);
      else this.wakeOpenness = 1;

      if (t > 1.2 && this.wakeHeartbeatStep === 0) {
        this.wakeHeartbeatStep = 1;
        this.audio.playHeartbeat();
      }

      const ringLevel = Math.max(0, 0.055 * (1 - t / 3.2));
      this.audio.setEnvironmentLevels({
        drone: 0.14 + Math.min(0.08, t * 0.02),
        fan: 0.06 + Math.min(0.06, t * 0.02),
        cart: 0,
        ring: ringLevel,
      });

      this.office.fanAngle += dt * 16;

      if (t >= 3.85) {
        this.phase = 'OFFICE';
        this.wakeOpenness = 1;
      }
      this.snapshotAccum += dt;
      if (this.snapshotAccum >= 0.04) {
        this.snapshotAccum = 0;
        this.emitSnapshot();
      }
      return;
    }

    if (this.phase === 'OFFICE') {
      this.updateOffice(dt);
      this.updateMonsterAI(dt);

      this.snapshotAccum += dt;
      if (this.snapshotAccum >= 0.12) {
        this.snapshotAccum = 0;
        this.emitSnapshot();
      }
      return;
    }

    if (this.phase === 'JUMPSCARE') {
      this.jumpscareTimer += dt;
      if (this.jumpscareTimer >= 1.55) {
        this.phase = 'GAME_OVER';
        this.audio.silenceLoops();
        this.emitSnapshot();
      }
      return;
    }
  }

  private updateOffice(dt: number): void {
    // Shift clock (12 AM -> 6 AM)
    this.shiftElapsed += dt;
    if (this.shiftElapsed >= SHIFT_DURATION_SECONDS) {
      this.shiftElapsed = SHIFT_DURATION_SECONDS;
      this.phase = 'VICTORY';
      this.audio.silenceLoops();
      this.audio.playVictoryChime();
      this.bestNightCompleted = true;
      try {
        localStorage.setItem(BEST_STORAGE_KEY, '1');
      } catch {
        // ignore storage errors
      }
      this.emitSnapshot();
      return;
    }

    // Keyboard pan override (ArrowLeft/Right or A/D)
    if (!this.office.monitorOpen) {
      if (this.keysDown.has('arrowleft') || this.keysDown.has('a')) {
        this.office.targetPan = Math.max(-1, this.office.targetPan - dt * 1.9);
      }
      if (this.keysDown.has('arrowright') || this.keysDown.has('d')) {
        this.office.targetPan = Math.min(1, this.office.targetPan + dt * 1.9);
      }
    }

    // Smooth camera pan easing
    this.office.pan += (this.office.targetPan - this.office.pan) * Math.min(1, dt * 7.5);

    // Smooth door/vent mechanical animations
    const speed = 7.2;
    this.office.leftDoorAnim += ((this.office.leftDoorClosed ? 1 : 0) - this.office.leftDoorAnim) * Math.min(1, dt * speed);
    this.office.rightDoorAnim += ((this.office.rightDoorClosed ? 1 : 0) - this.office.rightDoorAnim) * Math.min(1, dt * speed);
    this.office.ventAnim += ((this.office.ventClosed ? 1 : 0) - this.office.ventAnim) * Math.min(1, dt * speed);

    // Fan spin
    if (!this.powerOut) {
      this.office.fanAngle += dt * 18;
    }

    // Decay visual bursts & bangs
    this.office.staticBurst = Math.max(0, this.office.staticBurst - dt * 2.2);
    this.office.doorBangLeft = Math.max(0, this.office.doorBangLeft - dt * 2.5);
    this.office.doorBangRight = Math.max(0, this.office.doorBangRight - dt * 2.5);
    this.office.doorBangVent = Math.max(0, this.office.doorBangVent - dt * 2.5);
    this.cameraAlertTimer = Math.max(0, this.cameraAlertTimer - dt);
    if (this.entryHintTimer > 0) {
      this.entryHintTimer -= dt;
      if (this.entryHintTimer <= 0) this.entryHintText = null;
    }

    // Flashlight subtle flicker when battery is low
    if (this.office.flashlightOn && this.power < 22) {
      this.office.flashlightFlicker = Math.sin(this.elapsed * 29) > -0.25 ? 1 : 0.4;
    } else {
      this.office.flashlightFlicker = 1;
    }

    // Power draw (tuned fairly so careful players comfortably finish the shift!)
    if (!this.powerOut) {
      let drain = 0.22; // gentle baseline office + fan
      if (this.office.leftDoorClosed) drain += 0.36;
      if (this.office.rightDoorClosed) drain += 0.36;
      if (this.office.ventClosed) drain += 0.3;
      if (this.office.flashlightOn) drain += 0.2;
      if (this.office.monitorOpen) drain += 0.24;

      this.power = Math.max(0, this.power - drain * dt);

      if (this.power <= 0) {
        this.powerOut = true;
        this.office.leftDoorClosed = false;
        this.office.rightDoorClosed = false;
        this.office.ventClosed = false;
        this.office.flashlightOn = false;
        this.office.monitorOpen = false;
        this.audio.playDoorSlam(false, false);
        this.audio.setEnvironmentLevels({ drone: 0.2, fan: 0, cart: 0, ring: 0 });
      } else {
        this.audio.setEnvironmentLevels({
          drone: 0.16,
          fan: this.office.monitorOpen ? 0.04 : 0.1,
          cart: 0,
          ring: 0,
        });
      }
    }

    // Check if the player just illuminated a monster at an open door or vent!
    if (!this.office.monitorOpen && this.office.flashlightOn && !this.powerOut) {
      for (const id of MONSTER_IDS) {
        const m = this.monsters[id];
        if (m.state === 'at_entry' && !m.seenAtEntry) {
          const entry = m.location as EntryPoint;
          if (!this.isEntryClosed(entry) && isFlashlightIlluminatingEntry(this.width, this.height, this.office, entry)) {
            m.seenAtEntry = true;
            this.audio.playSpotSting(entry);
            const name = MONSTER_DEFS[id].name;
            this.entryHintText =
              entry === 'left'
                ? `${name} está na porta esquerda — feche agora!`
                : entry === 'right'
                  ? `${name} está na porta direita — feche agora!`
                  : `${name} está no duto — feche agora!`;
            this.entryHintTimer = 3.2;
          }
        }
      }
    }
  }

  /**
   * STRICT SINGLE-ATTACKER AI:
   * - Only 1 monster may leave Sala Principal and attack at a time.
   * - After an attack is blocked and the monster returns to Sala Principal,
   *   there is a calm 8–13 second cooldown where NO monster moves or attacks.
   */
  private updateMonsterAI(dt: number): void {
    const progress = this.shiftElapsed / SHIFT_DURATION_SECONDS; // 0..1

    // Power-out penalty: monster arrives soon and jumpscares
    if (this.powerOut && this.activeAttacker === null) {
      this.attackCooldown -= dt * 1.8;
    }

    if (this.activeAttacker === null) {
      // Quiet calm window between attacks
      this.attackCooldown -= dt;
      if (this.attackCooldown <= 0) {
        // Choose ONE monster randomly (avoiding exact repeat when possible)
        const candidates = MONSTER_IDS.filter((id) => id !== this.lastAttacker);
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        this.activeAttacker = pick;
        this.lastAttacker = pick;

        const m = this.monsters[pick];
        m.state = 'approaching';
        m.routeIndex = 0;
        m.location = MONSTER_DEFS[pick].route[0];
        m.stepTimer = 4.6 + Math.random() * 2.0 - progress * 1.2;
        m.seenAtEntry = false;
        m.blockedTimer = 0;
      }
      return;
    }

    // Advance ONLY the active monster
    const m = this.monsters[this.activeAttacker];
    const def = MONSTER_DEFS[m.id];

    if (m.state === 'approaching') {
      m.stepTimer -= dt;
      if (m.stepTimer <= 0) {
        const oldLoc = m.location;
        m.routeIndex += 1;

        if (m.routeIndex < def.route.length) {
          m.location = def.route[m.routeIndex];
          m.stepTimer = Math.max(3.6, 5.2 + Math.random() * 1.8 - progress * 1.25);

          // Static burst on cameras if monster leaves/enters watched room
          if (this.office.monitorOpen && (this.office.activeCamera === oldLoc || this.office.activeCamera === m.location)) {
            this.office.staticBurst = Math.max(this.office.staticBurst, 0.88);
            this.audio.playCameraStatic(0.28);
          }
          this.cameraAlertTimer = 1.6;
          this.audio.playSpatialFootstep(def.entry, false);
        } else {
          // Arrived at the door or ventilation duct!
          m.location = def.entry;
          m.state = 'at_entry';
          m.entryWaitDuration = Math.max(6.8, 9.4 - progress * 2.1);
          m.entryWaitTimer = m.entryWaitDuration;
          m.blockedTimer = 0;
          m.seenAtEntry = false;

          if (this.office.monitorOpen && this.office.activeCamera === oldLoc) {
            this.office.staticBurst = Math.max(this.office.staticBurst, 0.92);
            this.audio.playCameraStatic(0.3);
          }
          this.cameraAlertTimer = 2.0;
          this.audio.playSpatialFootstep(def.entry, true);

          // Subtle directional sound cue so player knows to check with Flashlight (F)
          this.entryHintText =
            def.entry === 'left'
              ? 'Passos pesados à esquerda... use a lanterna [F]'
              : def.entry === 'right'
                ? 'Passos pesados à direita... use a lanterna [F]'
                : 'Ruído metálico no duto... use a lanterna [F]';
          this.entryHintTimer = 3.8;
        }
      }
      return;
    }

    if (m.state === 'at_entry') {
      const entry = m.location as EntryPoint;
      const closed = this.isEntryClosed(entry);

      if (closed) {
        m.blockedTimer += dt;
        // Player kept it sealed -> monster bangs loudly and retreats back to Sala Principal!
        if (m.blockedTimer >= 1.55) {
          this.repelMonster(m, entry);
        }
      } else {
        m.blockedTimer = Math.max(0, m.blockedTimer - dt * 0.6);
        m.entryWaitTimer -= dt;
        if (m.entryWaitTimer <= 0) {
          this.triggerJumpscare(m.id, entry);
        }
      }
    }
  }

  private repelMonster(m: MonsterState, entry: EntryPoint): void {
    this.audio.playBlockedBang(entry);
    if (entry === 'left') this.office.doorBangLeft = 1;
    else if (entry === 'right') this.office.doorBangRight = 1;
    else this.office.doorBangVent = 1;

    // Return to Sala Principal
    m.location = 'CAM1';
    m.routeIndex = 0;
    m.state = 'idle';
    m.stepTimer = 0;
    m.entryWaitTimer = 0;
    m.blockedTimer = 0;
    m.seenAtEntry = false;

    // Enforce generous quiet cooldown before ANY next monster attacks!
    this.activeAttacker = null;
    this.attackCooldown = 8.5 + Math.random() * 4.5; // 8.5s to 13s of calm!

    this.entryHintText = `${MONSTER_DEFS[m.id].name} recuou! Um momento de calma...`;
    this.entryHintTimer = 2.8;
    this.emitSnapshot();
  }

  private triggerJumpscare(id: MonsterId, entry: EntryPoint): void {
    this.office.monitorOpen = false;
    this.office.flashlightOn = false;
    this.jumpscareMonster = id;
    this.jumpscareTimer = 0;
    this.phase = 'JUMPSCARE';
    this.gameOverReason =
      entry === 'left'
        ? `${MONSTER_DEFS[id].name} entrou pela porta esquerda.`
        : entry === 'right'
          ? `${MONSTER_DEFS[id].name} entrou pela porta direita.`
          : `${MONSTER_DEFS[id].name} desceu pelo duto de ventilação.`;
    this.audio.silenceLoops();
    this.audio.playJumpscare();
    this.emitSnapshot();
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.clearRect(0, 0, w, h);

    if (this.phase === 'TITLE') {
      this.renderTitleBackdrop(ctx, w, h);
      return;
    }

    if (this.phase === 'CUTSCENE') {
      renderCutscene(ctx, w, h, this.cutscene, this.elapsed);
      return;
    }

    if (this.phase === 'BLACKOUT') {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, w, h);
      return;
    }

    if (this.phase === 'WAKING_UP' || this.phase === 'OFFICE') {
      if (this.office.monitorOpen && this.phase === 'OFFICE') {
        renderCameraFeed(
          ctx,
          w,
          h,
          this.office.activeCamera,
          this.monsters,
          this.elapsed,
          this.office.staticBurst
        );
      } else {
        renderOffice(
          ctx,
          w,
          h,
          this.office,
          this.monsters,
          this.elapsed,
          this.powerOut
        );
      }
      return;
    }

    if (this.phase === 'JUMPSCARE' && this.jumpscareMonster) {
      // Violent close-up jumpscare!
      ctx.save();
      const shake = 26 * Math.max(0.2, 1 - this.jumpscareTimer * 0.45);
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

      const flash = Math.sin(this.elapsed * 52) > 0.2;
      ctx.fillStyle = flash ? '#220909' : '#050304';
      ctx.fillRect(-40, -40, w + 80, h + 80);

      const zoom = 1.9 + Math.min(1.4, this.jumpscareTimer * 1.4);
      const scale = (h / 340) * zoom;
      drawMonster(ctx, this.jumpscareMonster, {
        x: w * 0.5,
        y: h * 0.72 + (this.jumpscareMonster === 'rastejante' ? -40 : 120),
        scale: Math.min(scale, h / 115),
        time: this.elapsed * 1.8,
        pose: 'jumpscare',
        eyeFocusX: 0,
        eyeFocusY: 0,
      });
      ctx.restore();
      return;
    }

    // Fallback dark backdrop for GAME_OVER / VICTORY
    ctx.fillStyle = '#070809';
    ctx.fillRect(0, 0, w, h);
  }

  private renderTitleBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const t = this.elapsed;
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#050608');
    bg.addColorStop(0.6, '#101418');
    bg.addColorStop(1, '#060708');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle perspective mine tunnel arches
    const cx = w * 0.52;
    const cy = h * 0.48;
    for (let i = 0; i < 6; i++) {
      const p = 0.22 + i * 0.16;
      ctx.strokeStyle = `rgba(52, 40, 30, ${0.22 + (1 - p) * 0.25})`;
      ctx.lineWidth = 6 + i * 2;
      ctx.strokeRect(cx - w * p * 0.55, cy - h * p * 0.48, w * p * 1.1, h * p * 0.96);
    }

    // Distant warm tungsten mine lantern glow
    const flick = 0.85 + Math.sin(t * 7.4) * 0.12 + (Math.sin(t * 23) > 0.96 ? -0.35 : 0);
    const lg = ctx.createRadialGradient(cx, cy, 8, cx, cy, w * 0.42);
    lg.addColorStop(0, `rgba(242, 184, 75, ${0.24 * flick})`);
    lg.addColorStop(0.4, `rgba(180, 118, 42, ${0.09 * flick})`);
    lg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, w, h);

    // Frightening silhouette of O Sorrisão lurking deep behind the right arch!
    const peek = Math.sin(t * 0.65) * 8;
    drawMonster(ctx, 'sorrisao', {
      x: w * 0.72 + peek,
      y: h * 0.56,
      scale: Math.min(1.18, h / 560),
      time: t,
      pose: 'lurk',
      eyeFocusX: -0.6,
      eyeFocusY: 0,
      alpha: 0.76 * flick,
    });

    // Rail tracks receding into shadow
    ctx.strokeStyle = 'rgba(130, 138, 145, 0.24)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.26, h);
    ctx.lineTo(cx - 28, cy + 44);
    ctx.moveTo(w * 0.78, h);
    ctx.lineTo(cx + 28, cy + 44);
    ctx.stroke();

    // Heavy left readability scrim for title typography
    const scrim = ctx.createLinearGradient(0, 0, w * 0.72, 0);
    scrim.addColorStop(0, 'rgba(5, 7, 9, 0.94)');
    scrim.addColorStop(0.55, 'rgba(5, 7, 9, 0.62)');
    scrim.addColorStop(1, 'rgba(5, 7, 9, 0)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, w, h);
  }

  private getHourLabel(): string {
    const hour = Math.min(6, Math.floor((this.shiftElapsed / SHIFT_DURATION_SECONDS) * 6));
    if (hour === 0) return '12:00 AM';
    return `0${hour}:00 AM`;
  }

  private emitSnapshot(): void {
    this.onSnapshot({
      phase: this.phase,
      hourLabel: this.getHourLabel(),
      progress: this.shiftElapsed / SHIFT_DURATION_SECONDS,
      power: Math.round(this.power),
      powerOut: this.powerOut,
      flashlightOn: this.office.flashlightOn,
      monitorOpen: this.office.monitorOpen,
      activeCamera: this.office.activeCamera,
      leftDoorClosed: this.office.leftDoorClosed,
      rightDoorClosed: this.office.rightDoorClosed,
      ventClosed: this.office.ventClosed,
      cutsceneCaption: this.cutscene.caption,
      cutsceneElapsed: this.cutscene.elapsed,
      wakeOpenness: this.wakeOpenness,
      jumpscareMonster: this.jumpscareMonster,
      gameOverReason: this.gameOverReason,
      muted: this.audio.isMuted(),
      monstersAtEntryHint: this.entryHintText,
      bestNightCompleted: this.bestNightCompleted,
      cameraAlert: this.cameraAlertTimer > 0,
    });
  }
}
