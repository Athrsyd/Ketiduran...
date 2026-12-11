/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import supabase, { isSupabaseConfigured, supabaseKey, supabaseUrl } from '../utils/supabase';
import { GameRoomEntry, LeaderboardEntry } from '../types/game';
import { useGameStore } from '../store/gameStore';
import {
  ROOM_STALE_MS,
  JoinRoomValidationResult,
  isRoomStale,
  evaluateRoomJoinEligibility,
} from '../utils/roomGuards';

export { ROOM_STALE_MS, isRoomStale, evaluateRoomJoinEligibility };
export type { JoinRoomValidationResult };

const LOCAL_STORAGE_KEY = 'ketiduran_leaderboard_cache';

function mapRoomRow(row: any): GameRoomEntry {
  return {
    id: row.id?.toString(),
    roomCode: String(row.room_code || '').toUpperCase(),
    hostName: row.host_name || 'Siswa SMK',
    maxPlayers: Number(row.max_players) || 4,
    currentPlayers: Number(row.current_players) || 1,
    status: row.status === 'playing' || row.status === 'finished' ? row.status : 'waiting',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const DEFAULT_SCORES: LeaderboardEntry[] = [
  {
    playerName: 'Ahmad SIJA 1',
    roomCode: 'SMK-01',
    score: 100,
    timeSeconds: 245,
    mode: 'multiplayer',
    completedAt: '2026-11-14T08:30:00Z',
  },
  {
    playerName: 'Siti RPL 2',
    roomCode: 'SOLO',
    score: 100,
    timeSeconds: 310,
    mode: 'solo',
    completedAt: '2026-11-14T09:15:00Z',
  },
  {
    playerName: 'Rian TKJ 1',
    roomCode: 'SMK-77',
    score: 95,
    timeSeconds: 380,
    mode: 'multiplayer',
    completedAt: '2026-11-14T10:00:00Z',
  },
  {
    playerName: 'Dewi DKV 1',
    roomCode: 'SOLO',
    score: 90,
    timeSeconds: 420,
    mode: 'solo',
    completedAt: '2026-11-14T11:20:00Z',
  },
];

class SupabaseService {
  private isConnected: boolean = false;
  private healthCheckInFlight: Promise<boolean> | null = null;

  constructor() {
    this.checkHealth();
  }

  public async checkHealth(): Promise<boolean> {
    if (this.healthCheckInFlight) {
      return this.healthCheckInFlight;
    }

    this.healthCheckInFlight = this.runHealthCheck();
    try {
      return await this.healthCheckInFlight;
    } finally {
      this.healthCheckInFlight = null;
    }
  }

  private async runHealthCheck(): Promise<boolean> {
    try {
      if (!supabase) {
        this.isConnected = false;
        useGameStore.getState().setSupabaseConnected(false);
        return false;
      }
      // Unique channel topic avoids collision when health check overlaps with other mounts
      const topic = `supabase_health_check_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const testChannel = supabase.channel(topic);
      const status = await new Promise<string>((resolve) => {
        let settled = false;
        const timer = globalThis.setTimeout(() => {
          if (!settled) {
            settled = true;
            resolve('TIMEOUT');
          }
        }, 6000);
        testChannel.subscribe((st) => {
          if (
            !settled &&
            (st === 'SUBSCRIBED' || st === 'CHANNEL_ERROR' || st === 'TIMED_OUT')
          ) {
            settled = true;
            clearTimeout(timer);
            resolve(st);
          }
        });
      });
      try {
        await supabase.removeChannel(testChannel);
      } catch {
        testChannel.unsubscribe();
      }
      this.isConnected = status === 'SUBSCRIBED';
      useGameStore.getState().setSupabaseConnected(this.isConnected);
      return this.isConnected;
    } catch {
      this.isConnected = false;
      useGameStore.getState().setSupabaseConnected(false);
      return false;
    }
  }

  public getConnectedStatus(): boolean {
    return this.isConnected;
  }

  public setConnectedStatus(connected: boolean) {
    this.isConnected = connected;
  }

  /**
   * Saves a student game completion record to Supabase database.
   * If table doesn't exist yet in the Supabase schema, seamlessly saves to local cache.
   */
  public async saveGameResult(entry: LeaderboardEntry): Promise<{ success: boolean; isCloud: boolean }> {
    try {
      if (supabase) {
        const { error } = await supabase.from('game_leaderboard').insert([
          {
            player_name: entry.playerName,
            room_code: entry.roomCode,
            score: entry.score,
            time_seconds: entry.timeSeconds,
            mode: entry.mode,
            completed_at: entry.completedAt || new Date().toISOString(),
          },
        ]);

        if (!error) {
          this.saveToLocalCache(entry);
          return { success: true, isCloud: true };
        }
      }
    } catch (err) {
      console.warn('Supabase DB insert fallback:', err);
    }

    // Fallback to local cache
    this.saveToLocalCache(entry);
    return { success: true, isCloud: false };
  }

  /**
   * Fetches leaderboard scores from Supabase cloud database, with local fallback.
   */
  public async getLeaderboard(): Promise<{ entries: LeaderboardEntry[]; isCloud: boolean }> {
    try {
      if (supabase) {
        const { data, error } = await supabase
          .from('game_leaderboard')
          .select('*')
          .order('score', { ascending: false })
          .order('time_seconds', { ascending: true })
          .limit(25);

        if (!error && data && data.length > 0) {
          const cloudEntries: LeaderboardEntry[] = data.map((item: any) => ({
            id: item.id?.toString(),
            playerName: item.player_name || 'Siswa SMK',
            roomCode: item.room_code || 'SMK',
            score: Number(item.score) || 0,
            timeSeconds: Number(item.time_seconds) || 0,
            mode: item.mode === 'multiplayer' ? 'multiplayer' : 'solo',
            completedAt: item.completed_at || item.created_at,
          }));
          return { entries: cloudEntries, isCloud: true };
        }
      }
    } catch (err) {
      console.warn('Supabase DB select fallback:', err);
    }

    // Return local cached + default SMK scores
    return { entries: this.getLocalCache(), isCloud: false };
  }

  /**
   * Registers or resets a waiting room in Supabase game_rooms so teammates can discover and join it.
   */
  public async createOrResetRoom(
    roomCode: string,
    hostName: string,
    maxPlayers = 4
  ): Promise<{ success: boolean; isCloud: boolean }> {
    const normalizedCode = roomCode.trim().toUpperCase();
    if (!normalizedCode || !supabase) {
      return { success: false, isCloud: false };
    }

    try {
      const nowIso = new Date().toISOString();
      const { error } = await supabase.from('game_rooms').upsert(
        {
          room_code: normalizedCode,
          host_name: hostName.trim() || 'Siswa SMK',
          max_players: maxPlayers,
          current_players: 1,
          status: 'waiting',
          updated_at: nowIso,
        },
        { onConflict: 'room_code' }
      );

      if (!error) {
        this.notifyLobbyDirectoryChanged();
        return { success: true, isCloud: true };
      }
      console.warn('Supabase room upsert warning:', error);
    } catch (err) {
      console.warn('Supabase room upsert error:', err);
    }

    return { success: false, isCloud: false };
  }

  /**
   * Fetches currently active waiting rooms from Supabase game_rooms.
   */
  public async getWaitingRooms(): Promise<{ rooms: GameRoomEntry[]; isCloud: boolean }> {
    if (!supabase) {
      return { rooms: [], isCloud: false };
    }

    try {
      const cutoffIso = new Date(Date.now() - ROOM_STALE_MS).toISOString();
      const { data, error } = await supabase
        .from('game_rooms')
        .select('*')
        .eq('status', 'waiting')
        .gte('updated_at', cutoffIso)
        .order('updated_at', { ascending: false })
        .limit(20);

      if (!error && Array.isArray(data)) {
        return { rooms: data.map(mapRoomRow), isCloud: true };
      }
      if (error) {
        console.warn('Supabase fetch waiting rooms warning:', error);
      }
    } catch (err) {
      console.warn('Supabase fetch waiting rooms error:', err);
    }

    return { rooms: [], isCloud: false };
  }

  /**
   * Finds a specific room by its room code in Supabase game_rooms.
   */
  public async findRoomByCode(
    roomCode: string
  ): Promise<{ room: GameRoomEntry | null; isCloud: boolean; error: boolean }> {
    const normalizedCode = roomCode.trim().toUpperCase();
    if (!normalizedCode || !supabase) {
      return { room: null, isCloud: false, error: !supabase };
    }

    try {
      const { data, error } = await supabase
        .from('game_rooms')
        .select('*')
        .eq('room_code', normalizedCode)
        .maybeSingle();

      if (error) {
        console.warn('Supabase findRoomByCode warning:', error);
        return { room: null, isCloud: false, error: true };
      }

      return {
        room: data ? mapRoomRow(data) : null,
        isCloud: true,
        error: false,
      };
    } catch (err) {
      console.warn('Supabase findRoomByCode error:', err);
      return { room: null, isCloud: false, error: true };
    }
  }

  /**
   * Validates whether a guest can join the specified room code.
   * When Supabase is configured and reachable, prevents entering non-existent, started, or full rooms.
   */
  public async validateJoinRoom(roomCode: string): Promise<JoinRoomValidationResult> {
    const normalizedCode = roomCode.trim().toUpperCase();
    if (!normalizedCode) {
      return evaluateRoomJoinEligibility(normalizedCode, null);
    }

    if (isSupabaseConfigured) {
      const { room, error } = await this.findRoomByCode(normalizedCode);
      if (!error) {
        return evaluateRoomJoinEligibility(normalizedCode, room);
      }
    }

    return { allowed: true, normalizedCode, room: null };
  }

  /**
   * Updates waiting room player count, host name, or status in Supabase game_rooms.
   */
  public async updateRoomState(
    roomCode: string,
    updates: Partial<{
      currentPlayers: number;
      status: 'waiting' | 'playing' | 'finished';
      hostName: string;
    }>
  ): Promise<void> {
    const normalizedCode = roomCode.trim().toUpperCase();
    if (!normalizedCode || !supabase) return;

    const payload: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };
    if (typeof updates.currentPlayers === 'number') {
      payload.current_players = updates.currentPlayers;
    }
    if (updates.status) {
      payload.status = updates.status;
    }
    if (updates.hostName !== undefined) {
      payload.host_name = updates.hostName.trim() || 'Siswa SMK';
    }

    try {
      await supabase.from('game_rooms').update(payload).eq('room_code', normalizedCode);
      if (updates.status || typeof updates.currentPlayers === 'number') {
        this.notifyLobbyDirectoryChanged();
      }
    } catch (err) {
      console.warn('Supabase updateRoomState warning:', err);
    }
  }

  private async notifyLobbyDirectoryChanged(): Promise<void> {
    if (!supabase) return;
    const ch = supabase.channel('ketiduran_lobby_directory');
    try {
      await ch.httpSend('rooms_changed', { ts: Date.now() });
    } catch {
      // Best-effort instant refresh notification; polling remains active as fallback
    } finally {
      try {
        await supabase.removeChannel(ch);
      } catch {}
    }
  }

  /**
   * Best-effort keepalive PATCH when the host closes the browser tab/window.
   */
  public closeRoomOnUnload(roomCode: string) {
    const normalizedCode = roomCode.trim().toUpperCase();
    if (!normalizedCode || !supabaseUrl || !supabaseKey || typeof fetch === 'undefined') return;

    try {
      fetch(`${supabaseUrl}/rest/v1/game_rooms?room_code=eq.${encodeURIComponent(normalizedCode)}`, {
        method: 'PATCH',
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          status: 'finished',
          updated_at: new Date().toISOString(),
        }),
        keepalive: true,
      }).catch(() => {});
    } catch {}
  }

  /**
   * Subscribes to live changes on public.game_rooms for the lobby room list.
   */
  public subscribeToWaitingRooms(onChange: () => void): () => void {
    if (!supabase) return () => {};

    const sb = supabase;
    const dbChannel = sb
      .channel(`lobby_rooms_watch_${Date.now()}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'game_rooms' },
        () => {
          onChange();
        }
      )
      .subscribe();

    const broadcastChannel = sb
      .channel('ketiduran_lobby_directory')
      .on('broadcast', { event: 'rooms_changed' }, () => {
        onChange();
      })
      .subscribe();

    return () => {
      try {
        sb.removeChannel(dbChannel);
      } catch {
        dbChannel.unsubscribe();
      }
      try {
        sb.removeChannel(broadcastChannel);
      } catch {
        broadcastChannel.unsubscribe();
      }
    };
  }

  private saveToLocalCache(entry: LeaderboardEntry) {
    try {
      const current = this.getLocalCache();
      const updated = [entry, ...current].slice(0, 30);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
    } catch {}
  }

  private getLocalCache(): LeaderboardEntry[] {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {}
    return DEFAULT_SCORES;
  }
}

export const supabaseService = new SupabaseService();
