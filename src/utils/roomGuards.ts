/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { GameRoomEntry } from '../types/game';

export const ROOM_STALE_MS = 5 * 60 * 1000;

export interface JoinRoomValidationResult {
  allowed: boolean;
  normalizedCode: string;
  reason?: string;
  room?: GameRoomEntry | null;
}

export function isRoomStale(room: GameRoomEntry, now = Date.now()): boolean {
  const refTime = room.updatedAt || room.createdAt;
  if (!refTime) return false;
  const parsed = Date.parse(refTime);
  if (Number.isNaN(parsed)) return false;
  return now - parsed > ROOM_STALE_MS;
}

export function evaluateRoomJoinEligibility(
  normalizedCode: string,
  room: GameRoomEntry | null,
  now = Date.now()
): JoinRoomValidationResult {
  if (!normalizedCode) {
    return {
      allowed: false,
      normalizedCode,
      reason: 'Masukkan kode room teman atau pilih room dari daftar di bawah.',
    };
  }
  if (!room || room.status === 'finished' || isRoomStale(room, now)) {
    return {
      allowed: false,
      normalizedCode,
      reason: `Room "${normalizedCode}" tidak ditemukan atau sudah ditutup. Pastikan temanmu sudah membuat room.`,
      room,
    };
  }
  if (room.status === 'playing') {
    return {
      allowed: false,
      normalizedCode,
      reason: `Permainan di room "${normalizedCode}" sudah dimulai.`,
      room,
    };
  }
  if (room.currentPlayers >= room.maxPlayers) {
    return {
      allowed: false,
      normalizedCode,
      reason: `Room "${normalizedCode}" sudah penuh (${room.currentPlayers}/${room.maxPlayers} pemain).`,
      room,
    };
  }
  return { allowed: true, normalizedCode, room };
}
