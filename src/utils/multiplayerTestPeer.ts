/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import readline from 'node:readline';
import { createServer, type ViteDevServer } from 'vite';

const RPC_PREFIX = '__RPC__:';

interface PeerContext {
  viteServer: ViteDevServer;
  supabaseMod: typeof import('../utils/supabase');
  supabaseServiceMod: typeof import('../services/supabaseService');
  multiplayerSyncMod: typeof import('../services/multiplayerSync');
  gameStoreMod: typeof import('../store/gameStore');
}

let ctx: PeerContext | null = null;

function sendResponse(id: number, ok: boolean, data?: unknown, error?: string) {
  const payload = JSON.stringify({ id, ok, data, error });
  process.stdout.write(`${RPC_PREFIX}${payload}\n`);
}

async function handleCommand(method: string, params: Record<string, any>): Promise<unknown> {
  if (method === 'init') {
    const viteServer = await createServer({
      server: { middlewareMode: true, hmr: false, watch: null },
      appType: 'custom',
      logLevel: 'silent',
    });
    const [supabaseMod, supabaseServiceMod, multiplayerSyncMod, gameStoreMod] = await Promise.all([
      viteServer.ssrLoadModule('/src/utils/supabase.ts'),
      viteServer.ssrLoadModule('/src/services/supabaseService.ts'),
      viteServer.ssrLoadModule('/src/services/multiplayerSync.ts'),
      viteServer.ssrLoadModule('/src/store/gameStore.ts'),
    ]);
    ctx = {
      viteServer,
      supabaseMod: supabaseMod as typeof import('../utils/supabase'),
      supabaseServiceMod: supabaseServiceMod as typeof import('../services/supabaseService'),
      multiplayerSyncMod: multiplayerSyncMod as typeof import('../services/multiplayerSync'),
      gameStoreMod: gameStoreMod as typeof import('../store/gameStore'),
    };
    const state = ctx.gameStoreMod.useGameStore.getState();
    return {
      myId: state.myId,
      isSupabaseConfigured: ctx.supabaseMod.isSupabaseConfigured,
    };
  }

  if (!ctx) {
    throw new Error('Peer runtime not initialized');
  }

  const { supabaseServiceMod, multiplayerSyncMod, gameStoreMod } = ctx;
  const store = gameStoreMod.useGameStore;

  switch (method) {
    case 'checkHealth': {
      const healthy = await supabaseServiceMod.supabaseService.checkHealth();
      return {
        healthy,
        isSupabaseConnected: store.getState().isSupabaseConnected,
      };
    }

    case 'createRoom': {
      const { roomCode, name, color, gender } = params;
      const roomRes = await supabaseServiceMod.supabaseService.createOrResetRoom(
        roomCode,
        name,
        4
      );
      store.getState().createWaitingRoom(roomCode, name, color || '#38bdf8', gender || 'male');
      multiplayerSyncMod.multiplayerSync.init(roomCode);
      return {
        roomRes,
        state: snapshotState(store.getState()),
      };
    }

    case 'getWaitingRooms': {
      return await supabaseServiceMod.supabaseService.getWaitingRooms();
    }

    case 'validateJoinRoom': {
      return await supabaseServiceMod.supabaseService.validateJoinRoom(params.roomCode);
    }

    case 'joinRoom': {
      const { roomCode, name, color, gender } = params;
      store.getState().joinWaitingRoom(roomCode, name, color || '#10b981', gender || 'female');
      multiplayerSyncMod.multiplayerSync.init(roomCode);
      return {
        state: snapshotState(store.getState()),
      };
    }

    case 'getState': {
      return snapshotState(store.getState());
    }

    case 'startGame': {
      store.getState().startMultiplayerGame(true);
      const s = store.getState();
      multiplayerSyncMod.multiplayerSync.send({
        type: 'GAME_START',
        senderId: s.myId,
        roomCode: s.roomCode,
        payload: {
          floorDeskQuestions: s.floorDeskQuestions,
          masterKeySpawnIndex: s.masterKeySpawnIndex,
        },
        timestamp: Date.now(),
      });
      await supabaseServiceMod.supabaseService.updateRoomState(s.roomCode, {
        status: 'playing',
        currentPlayers: 1 + Object.keys(s.teammates).length,
      });
      return snapshotState(store.getState());
    }

    case 'finishCutscene': {
      store.getState().finishCutscene();
      return snapshotState(store.getState());
    }

    case 'movePlayer': {
      const { position, yaw, inZone } = params;
      store.getState().setMyPosition(position, yaw, !!inZone);
      const s = store.getState();
      multiplayerSyncMod.multiplayerSync.send({
        type: 'PLAYER_MOVE',
        senderId: s.myId,
        roomCode: s.roomCode,
        payload: {
          position,
          yaw,
          isInGatheringZone: !!inZone,
        },
        timestamp: Date.now(),
      });
      return snapshotState(store.getState());
    }

    case 'solveFirstQuestion': {
      const s = store.getState();
      const floorIds = s.floorDeskQuestions[s.currentFloor] || [];
      const firstId = floorIds[0];
      if (!firstId) {
        throw new Error(`No question found for floor ${s.currentFloor}`);
      }
      s.solveQuestion(firstId);
      multiplayerSyncMod.multiplayerSync.send({
        type: 'QUESTION_SOLVED',
        senderId: s.myId,
        roomCode: s.roomCode,
        payload: { questionId: firstId },
        timestamp: Date.now(),
      });
      return {
        solvedQuestionId: firstId,
        state: snapshotState(store.getState()),
      };
    }

    case 'leaveRoom': {
      const s = store.getState();
      if (s.isHost && s.roomCode) {
        await supabaseServiceMod.supabaseService.updateRoomState(s.roomCode, {
          status: 'finished',
        });
      }
      multiplayerSyncMod.multiplayerSync.disconnect();
      s.leaveWaitingRoom();
      return snapshotState(store.getState());
    }

    case 'markRoomFinished': {
      await supabaseServiceMod.supabaseService.updateRoomState(params.roomCode, {
        status: 'finished',
      });
      return { ok: true };
    }

    case 'shutdown': {
      try {
        multiplayerSyncMod.multiplayerSync.disconnect();
      } catch {}
      try {
        const sb = ctx.supabaseMod.default;
        if (sb) {
          await sb.removeAllChannels();
          await sb.realtime?.disconnect();
        }
      } catch {}
      await ctx.viteServer.close();
      ctx = null;
      return { ok: true };
    }

    default:
      throw new Error(`Unknown RPC method: ${method}`);
  }
}

function snapshotState(s: ReturnType<PeerContext['gameStoreMod']['useGameStore']['getState']>) {
  return {
    myId: s.myId,
    myName: s.myName,
    status: s.status,
    roomCode: s.roomCode,
    isHost: s.isHost,
    maxPlayers: s.maxPlayers,
    isSupabaseConnected: s.isSupabaseConnected,
    currentFloor: s.currentFloor,
    teammates: s.teammates,
    floorDeskQuestions: s.floorDeskQuestions,
    solvedQuestionIds: s.solvedQuestionIds,
    masterKeySpawnIndex: s.masterKeySpawnIndex,
  };
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });

rl.on('line', async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let parsed: { id: number; method: string; params?: Record<string, any> };
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return;
  }

  try {
    const result = await handleCommand(parsed.method, parsed.params || {});
    sendResponse(parsed.id, true, result);
    if (parsed.method === 'shutdown') {
      rl.close();
      process.exit(0);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    sendResponse(parsed.id, false, undefined, message);
  }
});

rl.on('close', async () => {
  if (ctx) {
    try {
      ctx.multiplayerSyncMod.multiplayerSync.disconnect();
      await ctx.viteServer.close();
    } catch {}
  }
  process.exit(0);
});
