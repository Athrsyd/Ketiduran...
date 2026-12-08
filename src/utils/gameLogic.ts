/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Question } from '../types/game';

export function validateMultipleChoice(
  selectedOptionId: string | null,
  correctOptionId: string
): boolean {
  return selectedOptionId === correctOptionId;
}

export function validateWordArrange(
  currentOrder: string[],
  correctOrder: string[]
): boolean {
  if (currentOrder.length !== correctOrder.length) return false;
  return currentOrder.every((id, idx) => id === correctOrder[idx]);
}

export function validateMatchPairs(
  matches: Record<string, string>, // leftId -> rightId
  pairs: { id: string; left: string; right: string }[]
): boolean {
  if (Object.keys(matches).length !== pairs.length) return false;
  return pairs.every((pair) => matches[pair.id] === pair.id);
}

export function validateCategorySort(
  placements: Record<string, string>, // itemId -> categoryId
  items: { id: string; correctCategoryId: string }[]
): boolean {
  if (Object.keys(placements).length !== items.length) return false;
  return items.every((item) => placements[item.id] === item.correctCategoryId);
}

export interface BoundingBox2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export function isPointInZone(x: number, z: number, zone: BoundingBox2D): boolean {
  return x >= zone.minX && x <= zone.maxX && z >= zone.minZ && z <= zone.maxZ;
}

export function checkAllPlayersInGatheringZone(
  playersInZone: boolean[]
): { allInZone: boolean; inZoneCount: number; totalCount: number } {
  const totalCount = playersInZone.length;
  if (totalCount === 0) {
    return { allInZone: false, inZoneCount: 0, totalCount: 0 };
  }
  const inZoneCount = playersInZone.filter(Boolean).length;
  return {
    allInZone: inZoneCount === totalCount,
    inZoneCount,
    totalCount,
  };
}

export function getFloorSpawnPosition(floor: number): [number, number, number] {
  switch (floor) {
    case 4:
    case 3:
    case 2:
      // Spawns at north end of spacious 88m corridor facing south
      return [0, 1.6, 10.0];
    case 1:
      // Spawns inside ground floor school entrance lobby facing outdoor yard
      return [0, 1.6, 10.0];
    default:
      return [0, 1.6, 10.0];
  }
}

export function canTeamEscape(teammates: { currentFloor: number; isStunned?: boolean }[]): boolean {
  return !teammates.some((tm) => tm.currentFloor === 1 && tm.isStunned);
}

export function isTeamWiped(
  myStunned: boolean,
  teammatesOnFloor: { isStunned?: boolean }[]
): boolean {
  if (!myStunned) return false;
  if (teammatesOnFloor.length === 0) return true;
  return teammatesOnFloor.every((tm) => !!tm.isStunned);
}

/**
 * Builds the initial 5 active question IDs per upper floor (4, 3, 2) using primary questions first.
 */
export function createInitialFloorDeskQuestions(allQuestions: Question[]): Record<number, string[]> {
  const result: Record<number, string[]> = { 4: [], 3: [], 2: [] };
  for (const floor of [4, 3, 2]) {
    const primary = allQuestions.filter((q) => q.floor === floor && !q.isBackup);
    const pool = primary.length >= 5 ? primary : allQuestions.filter((q) => q.floor === floor);
    result[floor] = pool.slice(0, 5).map((q) => q.id);
  }
  return result;
}

/**
 * Selects a replacement question ID on the same floor when a player answers wrongly.
 * Prefers unused, unsolved, and unattempted backup questions first, falling back cleanly
 * if all backup questions on the floor have already been seen.
 */
export function pickReplacementQuestionId(
  floor: number,
  currentQuestionId: string,
  activeDeskIds: string[],
  solvedIds: string[],
  failedIds: string[],
  allQuestions: Question[],
  rng: () => number = Math.random
): string | null {
  const floorPool = allQuestions.filter((q) => q.floor === floor);

  // Tier 1: Same floor, not currently on any desk, not solved, not recently failed
  const tier1 = floorPool.filter(
    (q) =>
      q.id !== currentQuestionId &&
      !activeDeskIds.includes(q.id) &&
      !solvedIds.includes(q.id) &&
      !failedIds.includes(q.id)
  );
  if (tier1.length > 0) {
    return tier1[Math.floor(rng() * tier1.length)].id;
  }

  // Tier 2: Same floor, not currently on any desk, not solved (recycle previously failed ones)
  const tier2 = floorPool.filter(
    (q) =>
      q.id !== currentQuestionId &&
      !activeDeskIds.includes(q.id) &&
      !solvedIds.includes(q.id)
  );
  if (tier2.length > 0) {
    return tier2[Math.floor(rng() * tier2.length)].id;
  }

  // Tier 3: Any unsolved question on that floor different from current
  const tier3 = floorPool.filter((q) => q.id !== currentQuestionId && !solvedIds.includes(q.id));
  if (tier3.length > 0) {
    return tier3[Math.floor(rng() * tier3.length)].id;
  }

  return null;
}

/**
 * Computes signed shortest angular difference (in [-PI, PI]) from currentAngle to targetAngle.
 */
export function shortestAngleDiff(currentAngle: number, targetAngle: number): number {
  const diff = targetAngle - currentAngle;
  return Math.atan2(Math.sin(diff), Math.cos(diff));
}

export interface DirectionGuideResult {
  distance: number;
  directionLabel: 'Depan' | 'Depan-Kanan' | 'Kanan' | 'Belakang-Kanan' | 'Belakang' | 'Belakang-Kiri' | 'Kiri' | 'Depan-Kiri';
  arrow: string;
}

/**
 * Computes distance and player-relative direction (Depan/Kiri/Kanan/Belakang)
 * from the player's position & yaw toward a target 3D position.
 * Uses camera forward = (-sin(yaw), -cos(yaw)), right = (cos(yaw), -sin(yaw)).
 */
export function getRelativeDirectionGuide(
  playerPos: [number, number, number],
  playerYaw: number,
  targetPos: [number, number, number]
): DirectionGuideResult {
  const dx = targetPos[0] - playerPos[0];
  const dz = targetPos[2] - playerPos[2];
  const distance = Math.round(Math.hypot(dx, dz));

  const sinY = Math.sin(playerYaw);
  const cosY = Math.cos(playerYaw);

  // Dot with forward (-sinY, -cosY) and right (cosY, -sinY)
  const forwardDot = dx * -sinY + dz * -cosY;
  const rightDot = dx * cosY + dz * -sinY;

  // Angle from player's forward vector: 0 = forward, +PI/2 = right, -PI/2 = left
  const relAngle = Math.atan2(rightDot, forwardDot);
  const deg = (relAngle * 180) / Math.PI;

  if (deg >= -25 && deg <= 25) return { distance, directionLabel: 'Depan', arrow: '⬆' };
  if (deg > 25 && deg < 70) return { distance, directionLabel: 'Depan-Kanan', arrow: '↗' };
  if (deg >= 70 && deg <= 115) return { distance, directionLabel: 'Kanan', arrow: '➡' };
  if (deg > 115 && deg < 155) return { distance, directionLabel: 'Belakang-Kanan', arrow: '↘' };
  if (deg >= -70 && deg < -25) return { distance, directionLabel: 'Depan-Kiri', arrow: '↖' };
  if (deg >= -115 && deg <= -70) return { distance, directionLabel: 'Kiri', arrow: '⬅' };
  if (deg > -155 && deg < -115) return { distance, directionLabel: 'Belakang-Kiri', arrow: '↙' };
  return { distance, directionLabel: 'Belakang', arrow: '⬇' };
}
