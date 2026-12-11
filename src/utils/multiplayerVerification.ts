/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import assert from 'node:assert/strict';
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';
import { createServer, resolveConfig } from 'vite';
import { evaluateRoomJoinEligibility, isRoomStale } from './roomGuards';
import type { GameRoomEntry, PlayerData } from '../types/game';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '../..');
const TSX_CLI_PATH = path.join(ROOT_DIR, 'node_modules', 'tsx', 'dist', 'cli.mjs');
const PEER_SCRIPT_PATH = path.join(__dirname, 'multiplayerTestPeer.ts');
const RPC_PREFIX = '__RPC__:';

export const AUTO_TEST_ROOM_CODE = 'AUTO-TEST-01';

export interface PeerSnapshot {
  myId: string;
  myName: string;
  status: string;
  roomCode: string;
  isHost: boolean;
  maxPlayers: number;
  isSupabaseConnected: boolean;
  currentFloor: number;
  teammates: Record<string, PlayerData>;
  floorDeskQuestions: Record<number, string[]>;
  solvedQuestionIds: string[];
  masterKeySpawnIndex: number;
}

class IsolatedPeerClient {
  private proc: ChildProcessWithoutNullStreams;
  private rl: readline.Interface;
  private nextId = 1;
  private pending = new Map<
    number,
    { resolve: (value: any) => void; reject: (reason: Error) => void }
  >();

  constructor() {
    this.proc = spawn(process.execPath, [TSX_CLI_PATH, PEER_SCRIPT_PATH], {
      cwd: ROOT_DIR,
      stdio: ['pipe', 'pipe', 'pipe'],
      env: process.env,
    });

    this.rl = readline.createInterface({ input: this.proc.stdout, crlfDelay: Infinity });
    this.rl.on('line', (line) => {
      if (!line.startsWith(RPC_PREFIX)) return;
      const msg = JSON.parse(line.slice(RPC_PREFIX.length));
      const entry = this.pending.get(msg.id);
      if (!entry) return;
      this.pending.delete(msg.id);
      if (msg.ok) {
        entry.resolve(msg.data);
      } else {
        entry.reject(new Error(msg.error || 'Peer RPC failed'));
      }
    });

    this.proc.on('exit', (code) => {
      for (const [, entry] of this.pending) {
        entry.reject(new Error(`Peer process exited unexpectedly with code ${code}`));
      }
      this.pending.clear();
    });
  }

  public call<T = any>(method: string, params: Record<string, any> = {}): Promise<T> {
    const id = this.nextId++;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.proc.stdin.write(`${JSON.stringify({ id, method, params })}\n`);
    });
  }

  public async close(): Promise<void> {
    try {
      if (this.proc.exitCode === null && !this.proc.killed) {
        await Promise.race([
          this.call('shutdown'),
          new Promise((res) => setTimeout(res, 1500)),
        ]);
      }
    } catch {}
    try {
      this.rl.close();
      this.proc.stdin.destroy();
      this.proc.stdout.destroy();
      this.proc.stderr.destroy();
    } catch {}
    if (this.proc.exitCode === null) {
      this.proc.kill('SIGKILL');
    }
  }
}

async function waitForCondition<T>(
  label: string,
  check: () => Promise<T | false | null | undefined>,
  timeoutMs = 8000,
  intervalMs = 150
): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const res = await check();
    if (res) return res;
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new Error(`Timed out after ${timeoutMs}ms waiting for: ${label}`);
}

/**
 * 1. Verifies that vite.config.ts actually exposes SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY
 *    into client import.meta.env (and does NOT leak GEMINI_API_KEY).
 */
export async function verifyViteClientEnvExposure(): Promise<{
  supabaseUrlConfigured: boolean;
  supabaseKeyConfigured: boolean;
  geminiKeyHidden: boolean;
}> {
  const config = await resolveConfig({ mode: 'production', configFile: path.join(ROOT_DIR, 'vite.config.ts') }, 'build');
  const supabaseUrl = String(config.env?.SUPABASE_URL || config.env?.VITE_SUPABASE_URL || '');
  const supabaseKey = String(
    config.env?.SUPABASE_PUBLISHABLE_KEY || config.env?.VITE_SUPABASE_PUBLISHABLE_KEY || ''
  );
  const geminiKey = config.env?.GEMINI_API_KEY;

  assert.ok(
    supabaseUrl.startsWith('https://'),
    'vite.config.ts must expose SUPABASE_URL to client import.meta.env'
  );
  assert.ok(
    supabaseKey.length > 10,
    'vite.config.ts must expose SUPABASE_PUBLISHABLE_KEY to client import.meta.env'
  );
  assert.strictEqual(
    geminiKey,
    undefined,
    'vite.config.ts must NOT expose private GEMINI_API_KEY to client import.meta.env'
  );

  // Also verify build-time process.env injection without .env file (Vercel/Netlify/Cloudflare deploys)
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  const prevGemini = process.env.GEMINI_API_KEY;
  try {
    process.env.SUPABASE_URL = 'https://deploy-check.supabase.co';
    process.env.SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_deploy_check';
    process.env.GEMINI_API_KEY = 'secret_should_stay_hidden';

    const deployCfg = await resolveConfig(
      {
        mode: 'production',
        configFile: path.join(ROOT_DIR, 'vite.config.ts'),
        envDir: path.join(ROOT_DIR, 'public'),
      },
      'build'
    );
    assert.strictEqual(deployCfg.env?.SUPABASE_URL, 'https://deploy-check.supabase.co');
    assert.strictEqual(deployCfg.env?.SUPABASE_PUBLISHABLE_KEY, 'sb_publishable_deploy_check');
    assert.strictEqual(deployCfg.env?.GEMINI_API_KEY, undefined);
  } finally {
    if (prevUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = prevUrl;
    if (prevKey === undefined) delete process.env.SUPABASE_PUBLISHABLE_KEY;
    else process.env.SUPABASE_PUBLISHABLE_KEY = prevKey;
    if (prevGemini === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prevGemini;
  }

  return {
    supabaseUrlConfigured: true,
    supabaseKeyConfigured: true,
    geminiKeyHidden: true,
  };
}

/**
 * 2. Verifies pure room join eligibility & staleness guards so joining invalid,
 *    closed, started, full, or expired rooms is blocked instead of creating a phantom room.
 */
export function verifyRoomGuardsUnit(): void {
  const now = Date.now();
  const activeRoom: GameRoomEntry = {
    roomCode: 'SMK-77',
    hostName: 'Host',
    maxPlayers: 4,
    currentPlayers: 1,
    status: 'waiting',
    updatedAt: new Date(now - 10_000).toISOString(),
  };

  assert.strictEqual(isRoomStale(activeRoom, now), false);
  assert.strictEqual(evaluateRoomJoinEligibility('SMK-77', activeRoom, now).allowed, true);

  // Empty code rejected
  assert.strictEqual(evaluateRoomJoinEligibility('', activeRoom, now).allowed, false);

  // Non-existent room rejected (prevents silently creating a new 1-player room)
  assert.strictEqual(evaluateRoomJoinEligibility('SMK-99', null, now).allowed, false);

  // Finished room rejected
  assert.strictEqual(
    evaluateRoomJoinEligibility('SMK-77', { ...activeRoom, status: 'finished' }, now).allowed,
    false
  );

  // Already playing room rejected
  assert.strictEqual(
    evaluateRoomJoinEligibility('SMK-77', { ...activeRoom, status: 'playing' }, now).allowed,
    false
  );

  // Full room rejected
  assert.strictEqual(
    evaluateRoomJoinEligibility('SMK-77', { ...activeRoom, currentPlayers: 4 }, now).allowed,
    false
  );

  // Stale (>5 min old) room rejected
  const staleRoom: GameRoomEntry = {
    ...activeRoom,
    updatedAt: new Date(now - 6 * 60_000).toISOString(),
  };
  assert.strictEqual(isRoomStale(staleRoom, now), true);
  assert.strictEqual(evaluateRoomJoinEligibility('SMK-77', staleRoom, now).allowed, false);
}

/**
 * 3. Verifies same-device / offline BroadcastChannel synchronization across threads
 *    using the real multiplayerSync and gameStore modules loaded via Vite.
 */
export async function verifyLocalBroadcastChannelSync(): Promise<void> {
  const roomCode = 'LOCAL-BC-VERIFY';
  const viteServer = await createServer({
    server: { middlewareMode: true, hmr: false, watch: null },
    appType: 'custom',
    logLevel: 'silent',
  });

  let worker: Worker | null = null;
  let multiplayerSyncMod: typeof import('../services/multiplayerSync') | null = null;
  let supabaseMod: typeof import('../utils/supabase') | null = null;

  try {
    const [syncMod, storeMod, sbMod] = await Promise.all([
      viteServer.ssrLoadModule('/src/services/multiplayerSync.ts'),
      viteServer.ssrLoadModule('/src/store/gameStore.ts'),
      viteServer.ssrLoadModule('/src/utils/supabase.ts'),
    ]);
    multiplayerSyncMod = syncMod as typeof import('../services/multiplayerSync');
    supabaseMod = sbMod as typeof import('../utils/supabase');
    const gameStoreMod = storeMod as typeof import('../store/gameStore');

    const store = gameStoreMod.useGameStore;
    store.getState().joinWaitingRoom(roomCode, 'Guest Lokal', '#10b981', 'female');
    multiplayerSyncMod.multiplayerSync.init(roomCode);

    // Spawn a second same-process thread simulating another local tab on the same browser
    worker = new Worker(
      `
      const { parentPort, workerData } = require('node:worker_threads');
      const bc = new BroadcastChannel('ketiduran_' + workerData.roomCode);
      const hostId = 'p_local_host';
      bc.onmessage = (ev) => {
        const msg = ev.data;
        if (msg && msg.type === 'PLAYER_JOIN' && msg.senderId !== hostId) {
          bc.postMessage({
            type: 'PLAYER_JOIN',
            senderId: hostId,
            roomCode: workerData.roomCode,
            payload: {
              name: 'Host Lokal',
              color: '#38bdf8',
              gender: 'male',
              position: [0, 1.6, 10],
              yaw: 0,
              currentFloor: 4,
              isInGatheringZone: false,
              isHost: true,
              isReady: true,
            },
            timestamp: Date.now(),
          });
        }
      };
      parentPort.on('message', (cmd) => {
        if (cmd.type === 'start') {
          bc.postMessage({
            type: 'GAME_START',
            senderId: hostId,
            roomCode: workerData.roomCode,
            payload: { floorDeskQuestions: cmd.floorDeskQuestions, masterKeySpawnIndex: 2 },
            timestamp: Date.now(),
          });
        } else if (cmd.type === 'leave') {
          bc.postMessage({
            type: 'PLAYER_LEAVE',
            senderId: hostId,
            roomCode: workerData.roomCode,
            timestamp: Date.now(),
          });
          bc.close();
          process.exit(0);
        }
      });
      `,
      { eval: true, workerData: { roomCode } }
    );

    // Re-announce so worker hears PLAYER_JOIN once its listener is attached
    await new Promise((r) => setTimeout(r, 150));
    multiplayerSyncMod.multiplayerSync.send({
      type: 'PLAYER_JOIN',
      senderId: store.getState().myId,
      roomCode,
      payload: {
        name: 'Guest Lokal',
        color: '#10b981',
        gender: 'female',
        position: [0, 1.6, 10],
        yaw: 0,
        currentFloor: 4,
        isInGatheringZone: false,
        isHost: false,
        isReady: false,
      },
      timestamp: Date.now(),
    });

    await waitForCondition('Guest sees local Host via BroadcastChannel', async () => {
      const tm = store.getState().teammates['p_local_host'];
      return tm && tm.isHost ? tm : false;
    });

    const syncedDesks = { 4: ['q4_1', 'q4_2', 'q4_3', 'q4_4', 'q4_5'] };
    worker.postMessage({ type: 'start', floorDeskQuestions: syncedDesks });

    await waitForCondition('Guest transitions to cutscene on local GAME_START', async () => {
      const s = store.getState();
      return s.status === 'cutscene' && s.masterKeySpawnIndex === 2 ? s : false;
    });

    worker.postMessage({ type: 'leave' });
    await waitForCondition('Guest removes local Host on PLAYER_LEAVE', async () => {
      return !store.getState().teammates['p_local_host'];
    });
  } finally {
    try {
      multiplayerSyncMod?.multiplayerSync.disconnect();
    } catch {}
    try {
      const sb = supabaseMod?.default;
      if (sb) {
        await sb.removeAllChannels();
        await sb.realtime?.disconnect();
      }
    } catch {}
    if (worker) {
      await worker.terminate();
    }
    await viteServer.close();
  }
}

/**
 * 4. End-to-End Cross-Origin Cloud Multiplayer Verification:
 *    Runs two completely isolated OS processes (Host & Guest) with zero shared memory and zero
 *    BroadcastChannel bridge, exercising the real Vite env injection, Supabase game_rooms
 *    directory & validation, Supabase Realtime Presence + Broadcast, waiting-room sync,
 *    GAME_START seed sync, in-game co-op state sync, and room cleanup.
 */
export async function verifyCrossOriginCloudMultiplayerFlow(): Promise<{
  roomCode: string;
  hostId: string;
  guestId: string;
  syncedQuestionId: string;
}> {
  const host = new IsolatedPeerClient();
  const guest = new IsolatedPeerClient();
  const roomCode = AUTO_TEST_ROOM_CODE;

  try {
    const [hostInit, guestInit] = await Promise.all([host.call('init'), guest.call('init')]);
    assert.strictEqual(hostInit.isSupabaseConfigured, true, 'Host must have Supabase configured');
    assert.strictEqual(guestInit.isSupabaseConfigured, true, 'Guest must have Supabase configured');
    assert.notStrictEqual(hostInit.myId, guestInit.myId, 'Host and Guest must have distinct IDs');

    // Phase A: Health Check on both peers
    const [hostHealth, guestHealth] = await Promise.all([
      host.call('checkHealth'),
      guest.call('checkHealth'),
    ]);
    assert.strictEqual(hostHealth.healthy, true, 'Host Supabase realtime health check must pass');
    assert.strictEqual(guestHealth.healthy, true, 'Guest Supabase realtime health check must pass');
    assert.strictEqual(hostHealth.isSupabaseConnected, true);
    assert.strictEqual(guestHealth.isSupabaseConnected, true);

    // Phase B: Non-existent room join must be rejected (no phantom room created!)
    const nonExistentValidation = await guest.call('validateJoinRoom', {
      roomCode: 'NONEXIST-999',
    });
    assert.strictEqual(
      nonExistentValidation.allowed,
      false,
      'Joining a non-existent room must be blocked instead of creating a phantom room'
    );

    // Phase C: Host creates room
    const created = await host.call('createRoom', {
      roomCode,
      name: 'Host Uji',
      color: '#38bdf8',
      gender: 'male',
    });
    assert.strictEqual(created.roomRes.success, true, 'Room must register in Supabase game_rooms');
    assert.strictEqual(created.state.status, 'waiting_room');
    assert.strictEqual(created.state.isHost, true);

    // Phase D: Guest discovers active room in directory ("Daftar Room Aktif")
    const directory = await waitForCondition('Guest discovers AUTO-TEST-01 in game_rooms', async () => {
      const res = await guest.call('getWaitingRooms');
      const found = (res.rooms || []).find((r: GameRoomEntry) => r.roomCode === roomCode);
      return found ? res : false;
    });
    assert.strictEqual(directory.isCloud, true);

    // Phase E: Guest validates & joins Host's room
    const joinValidation = await guest.call('validateJoinRoom', { roomCode });
    assert.strictEqual(joinValidation.allowed, true, 'Valid waiting room must allow Guest to join');

    await guest.call('joinRoom', {
      roomCode,
      name: 'Guest Uji',
      color: '#10b981',
      gender: 'female',
    });

    // Phase F: Mutual Waiting Room visibility (both see 2 players instead of 1 Bergabung!)
    const hostPeerSeen = await waitForCondition<PeerSnapshot>(
      'Host sees Guest in Waiting Room',
      async () => {
        const st: PeerSnapshot = await host.call('getState');
        return st.teammates[guestInit.myId] ? st : false;
      }
    );
    const guestPeerSeen = await waitForCondition<PeerSnapshot>(
      'Guest sees Host in Waiting Room',
      async () => {
        const st: PeerSnapshot = await guest.call('getState');
        return st.teammates[hostInit.myId] ? st : false;
      }
    );

    assert.strictEqual(hostPeerSeen.teammates[guestInit.myId].name, 'Guest Uji');
    assert.strictEqual(hostPeerSeen.teammates[guestInit.myId].isHost, false);
    assert.strictEqual(1 + Object.keys(hostPeerSeen.teammates).length, 2);

    assert.strictEqual(guestPeerSeen.teammates[hostInit.myId].name, 'Host Uji');
    assert.strictEqual(guestPeerSeen.teammates[hostInit.myId].isHost, true);
    assert.strictEqual(1 + Object.keys(guestPeerSeen.teammates).length, 2);

    // Phase G: Host starts game & Guest syncs exact question set + master key spawn
    const hostStarted: PeerSnapshot = await host.call('startGame');
    assert.strictEqual(hostStarted.status, 'cutscene');

    const guestStarted = await waitForCondition<PeerSnapshot>(
      'Guest transitions to cutscene with Host question layout',
      async () => {
        const st: PeerSnapshot = await guest.call('getState');
        return st.status === 'cutscene' ? st : false;
      }
    );
    assert.deepStrictEqual(
      guestStarted.floorDeskQuestions,
      hostStarted.floorDeskQuestions,
      'Guest must receive exact same floorDeskQuestions as Host'
    );
    assert.strictEqual(
      guestStarted.masterKeySpawnIndex,
      hostStarted.masterKeySpawnIndex,
      'Guest must receive exact same masterKeySpawnIndex as Host'
    );

    // Late join must be rejected while game is playing
    const lateJoinValidation = await guest.call('validateJoinRoom', { roomCode });
    assert.strictEqual(
      lateJoinValidation.allowed,
      false,
      'Room with status=playing must reject late join attempts'
    );

    // Phase H: In-game movement + question solve synchronization
    await Promise.all([host.call('finishCutscene'), guest.call('finishCutscene')]);
    await guest.call('movePlayer', {
      position: [5.5, 1.6, -12.0],
      yaw: 1.25,
      inZone: false,
    });
    const solveResult = await guest.call('solveFirstQuestion');
    const solvedId: string = solveResult.solvedQuestionId;

    const hostAfterCoop = await waitForCondition<PeerSnapshot>(
      'Host receives Guest movement and solved question',
      async () => {
        const st: PeerSnapshot = await host.call('getState');
        const tm = st.teammates[guestInit.myId];
        const moved = tm && Math.abs(tm.position[0] - 5.5) < 0.01;
        const solved = st.solvedQuestionIds.includes(solvedId);
        return moved && solved ? st : false;
      }
    );
    assert.ok(hostAfterCoop.solvedQuestionIds.includes(solvedId));

    // Phase I: Host leaves & room disappears from waiting directory
    await host.call('leaveRoom');
    await waitForCondition('Guest removes Host after Host leaves', async () => {
      const st: PeerSnapshot = await guest.call('getState');
      return !st.teammates[hostInit.myId];
    });

    const directoryAfterClose = await guest.call('getWaitingRooms');
    assert.strictEqual(
      (directoryAfterClose.rooms || []).some((r: GameRoomEntry) => r.roomCode === roomCode),
      false,
      'Closed room must no longer appear in active waiting rooms'
    );

    return {
      roomCode,
      hostId: hostInit.myId,
      guestId: guestInit.myId,
      syncedQuestionId: solvedId,
    };
  } finally {
    try {
      await host.call('markRoomFinished', { roomCode });
    } catch {}
    await Promise.all([host.close(), guest.close()]);
  }
}

/**
 * Master verification function: if this completes without throwing,
 * the entire multiplayer pipeline (Vite env -> Supabase Cloud -> Room Join Guard ->
 * Waiting Room Presence/Broadcast -> Game Start -> In-Game Co-op -> Local Fallback) is working.
 */
export async function runMultiplayerVerification() {
  const env = await verifyViteClientEnvExposure();
  verifyRoomGuardsUnit();
  await verifyLocalBroadcastChannelSync();
  const cloud = await verifyCrossOriginCloudMultiplayerFlow();
  return {
    passed: true,
    env,
    cloud,
  };
}
