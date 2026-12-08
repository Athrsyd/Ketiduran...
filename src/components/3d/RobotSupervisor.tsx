/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/gameStore';
import { sound } from '../../services/soundEngine';
import { multiplayerSync } from '../../services/multiplayerSync';
import { shortestAngleDiff } from '../../utils/gameLogic';

// Solo Floor 1 patrol waypoints across 96m x 96m school courtyard (avoiding Pos Satpam & Flagpole)
const SOLO_PATROL_WAYPOINTS: [number, number][] = [
  [0, -22],
  [16, -32],
  [24, -56],
  [14, -84],
  [0, -96],
  [-14, -84],
  [-24, -58],
  [-20, -30],
  [0, -48],
  [0, -20],
];

// Multiplayer Floor 1 patrol waypoints across expansive 140m x 140m courtyard
const MULTI_PATROL_WAYPOINTS: [number, number][] = [
  [0, -22],
  [22, -40],
  [36, -78],
  [22, -120],
  [0, -140],
  [-26, -124],
  [-30, -84],
  [-28, -50],
  [-16, -26],
  [0, -48],
];

export const RobotSupervisor: React.FC = () => {
  const groupRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const eyeLeftRef = useRef<THREE.Mesh>(null);
  const eyeRightRef = useRef<THREE.Mesh>(null);
  const spotlightRef = useRef<THREE.SpotLight>(null);
  const spotTargetRef = useRef<THREE.Object3D>(null);

  // Clean up audio when unmounting / leaving Floor 1
  useEffect(() => {
    return () => {
      sound.setRobotAlarm(false);
      sound.stopRobotWalk();
    };
  }, []);

  // Mutable internal state (NO useState in useFrame!)
  const stateRef = useRef({
    currentWaypointIndex: 0,
    speed: 4.1,
    chaseSpeed: 6.9,
    isChasing: false,
    chaseMemoryTimer: 0,
    isRecharging: false,
    rechargeTimer: 0,
    lastRechargeSec: 0,
    lastJumpscareTime: 0,
    syncThrottle: 0,
  });

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const store = useGameStore.getState();
    if (store.status !== 'playing' || store.currentFloor !== 1) {
      sound.stopRobotWalk();
      return;
    }

    const clampedDelta = Math.min(delta, 0.1);
    const s = stateRef.current;
    const robotPos = group.position;
    const isMultiplayer = store.maxPlayers > 1 || Object.keys(store.teammates).length > 0;
    const waypoints = isMultiplayer ? MULTI_PATROL_WAYPOINTS : SOLO_PATROL_WAYPOINTS;
    const canEngageInViewer = !store.isMapViewer || store.testRobotInViewer;

    // Distance to local player for spatial robot footsteps
    const distToLocal = Math.hypot(
      store.myPosition[0] - robotPos.x,
      store.myPosition[2] - robotPos.z
    );

    // Determine AI authority: Solo -> always self; Viewer Test -> self;
    // Multiplayer -> Host runs AI, or if no active Host on Floor 1, deterministic fallback by lowest player ID.
    let isAuthoritative = true;
    if (isMultiplayer && !store.isMapViewer) {
      if (store.isHost) {
        isAuthoritative = true;
      } else {
        const hostOnFloor1 = Object.values(store.teammates).some(
          (tm) => tm.currentFloor === 1 && tm.isHost
        );
        if (hostOnFloor1) {
          isAuthoritative = false;
        } else {
          const floorIds = [
            store.myId,
            ...Object.values(store.teammates)
              .filter((tm) => tm.currentFloor === 1)
              .map((tm) => tm.id),
          ].sort();
          isAuthoritative = floorIds[0] === store.myId;
        }
      }
    }

    // -----------------------------------------------------------------------
    // NON-AUTHORITATIVE FOLLOWER CLIENT: Smoothly follow Host's Robot State
    // -----------------------------------------------------------------------
    if (!isAuthoritative) {
      const rs = store.robotState;
      robotPos.x = THREE.MathUtils.damp(robotPos.x, rs.x, 10, clampedDelta);
      robotPos.z = THREE.MathUtils.damp(robotPos.z, rs.z, 10, clampedDelta);

      const angleDiff = shortestAngleDiff(group.rotation.y, rs.rotation || 0);
      group.rotation.y += angleDiff * Math.min(1, 10 * clampedDelta);

      const chasing = !!rs.isChasing;
      const recharging = !!rs.isRecharging;

      if (chasing !== s.isChasing) {
        s.isChasing = chasing;
        sound.setRobotAlarm(chasing && canEngageInViewer);
        if (chasing && Date.now() - s.lastJumpscareTime > 4500 && distToLocal < 28) {
          s.lastJumpscareTime = Date.now();
          sound.playJumpscare();
        }
      }

      sound.updateRobotWalk(!recharging, distToLocal);
      updateRobotVisuals(
        robotPos.x,
        robotPos.z,
        group.rotation.y,
        chasing,
        recharging,
        headRef.current,
        eyeLeftRef.current,
        eyeRightRef.current,
        spotlightRef.current,
        spotTargetRef.current
      );
      return;
    }

    // -----------------------------------------------------------------------
    // AUTHORITATIVE AI LOOP (Solo, Host, or Preview Test AI)
    // -----------------------------------------------------------------------

    // --- RECHARGING STATE (3 SECONDS AFTER CATCHING A PLAYER IN MULTIPLAYER) ---
    if (s.isRecharging) {
      sound.stopRobotWalk();
      s.rechargeTimer -= clampedDelta;
      const secLeft = Math.max(0, Math.ceil(s.rechargeTimer));
      if (s.lastRechargeSec !== secLeft) {
        s.lastRechargeSec = secLeft;
        store.setRobotState({
          x: robotPos.x,
          z: robotPos.z,
          isChasing: false,
          isRecharging: true,
          rechargeSecondsLeft: secLeft,
        });
        if (isMultiplayer) {
          multiplayerSync.send({
            type: 'ROBOT_STATE',
            senderId: store.myId,
            roomCode: store.roomCode,
            payload: {
              x: robotPos.x,
              z: robotPos.z,
              rotation: group.rotation.y,
              isChasing: false,
              isRecharging: true,
              rechargeSecondsLeft: secLeft,
            },
            timestamp: Date.now(),
          });
        }
      }

      updateRobotVisuals(
        robotPos.x,
        robotPos.z,
        group.rotation.y,
        false,
        true,
        headRef.current,
        eyeLeftRef.current,
        eyeRightRef.current,
        spotlightRef.current,
        spotTargetRef.current
      );

      if (s.rechargeTimer <= 0) {
        // 3 seconds elapsed: Respawn at a random patrol waypoint far from origin!
        s.isRecharging = false;
        s.chaseMemoryTimer = 0;
        const randomWpIndex = Math.floor(Math.random() * waypoints.length);
        s.currentWaypointIndex = randomWpIndex;
        const [randX, randZ] = waypoints[randomWpIndex];
        robotPos.x = randX;
        robotPos.z = randZ;

        store.setRobotState({
          x: randX,
          z: randZ,
          rotation: group.rotation.y,
          isChasing: false,
          isRecharging: false,
          rechargeSecondsLeft: 0,
        });

        if (isMultiplayer) {
          multiplayerSync.send({
            type: 'ROBOT_STATE',
            senderId: store.myId,
            roomCode: store.roomCode,
            payload: {
              x: randX,
              z: randZ,
              rotation: group.rotation.y,
              isChasing: false,
              isRecharging: false,
              rechargeSecondsLeft: 0,
            },
            timestamp: Date.now(),
          });
        }
      }
      return;
    }

    // 1. Gather all ACTIVE player positions on Floor 1 (ignoring already stunned players)
    const players: { id: string; x: number; z: number }[] = [];
    if (!store.isStunned) {
      players.push({
        id: store.myId,
        x: store.myPosition[0],
        z: store.myPosition[2],
      });
    }

    Object.values(store.teammates).forEach((tm) => {
      if (tm.currentFloor === 1 && !tm.isStunned) {
        players.push({
          id: tm.id,
          x: tm.position[0],
          z: tm.position[2],
        });
      }
    });

    // 2. Find nearest active player
    let nearestPlayer: { id: string; x: number; z: number } | null = null;
    let minDistance = Infinity;

    for (const p of players) {
      const dx = p.x - robotPos.x;
      const dz = p.z - robotPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < minDistance) {
        minDistance = dist;
        nearestPlayer = p;
      }
    }

    // 3. Catch check! (Skip catch game-over if viewer mode just testing chase, or allow stun toast!)
    if (minDistance < 1.45 && canEngageInViewer && nearestPlayer) {
      if (store.isMapViewer && store.testRobotInViewer) {
        // Safe preview test mode: triggers jumpscare & 3s recharge instead of kicking out of viewer!
        sound.playJumpscare();
        store.showTopRightToast('Tertangkap oleh Robot (Mode Preview)! Robot recharge 3 detik.');
        s.isRecharging = true;
        s.rechargeTimer = 3.0;
        s.lastRechargeSec = 3;
        s.isChasing = false;
        s.chaseMemoryTimer = 0;
        sound.setRobotAlarm(false);
        store.setRobotState({
          x: robotPos.x,
          z: robotPos.z,
          isChasing: false,
          isRecharging: true,
          rechargeSecondsLeft: 3,
        });
        return;
      }

      if (!isMultiplayer) {
        // Solo mode: immediate Game Over
        sound.setRobotAlarm(false);
        sound.stopRobotWalk();
        store.triggerGameOver('Siswa tertangkap oleh Robot Pengawas Sekolah!');
        return;
      }

      // Multiplayer mode: Stun caught player!
      if (nearestPlayer.id === store.myId) {
        store.stunLocalPlayer();
      } else {
        store.stunTeammate(nearestPlayer.id);
      }

      multiplayerSync.send({
        type: 'PLAYER_STUNNED',
        senderId: store.myId,
        roomCode: store.roomCode,
        payload: { playerId: nearestPlayer.id },
        timestamp: Date.now(),
      });

      // Check if ALL players on Floor 1 are now stunned
      const myStunned = nearestPlayer.id === store.myId ? true : store.isStunned;
      const teammatesOnFloor = Object.values(store.teammates).filter((tm) => tm.currentFloor === 1);
      const allTeammatesStunned = teammatesOnFloor.every((tm) =>
        tm.id === nearestPlayer.id ? true : !!tm.isStunned
      );
      const allStunned = myStunned && (teammatesOnFloor.length === 0 || allTeammatesStunned);

      if (allStunned) {
        sound.setRobotAlarm(false);
        sound.stopRobotWalk();
        store.triggerGameOver('Seluruh anggota tim tertangkap oleh Robot Pengawas!');
        multiplayerSync.send({
          type: 'GAME_OVER',
          senderId: store.myId,
          roomCode: store.roomCode,
          payload: { reason: 'Seluruh anggota tim tertangkap oleh Robot Pengawas!' },
          timestamp: Date.now(),
        });
        return;
      }

      // Someone is still active! Robot recharges for 3 seconds then spawns randomly
      s.isRecharging = true;
      s.rechargeTimer = 3.0;
      s.lastRechargeSec = 3;
      s.isChasing = false;
      s.chaseMemoryTimer = 0;
      sound.setRobotAlarm(false);
      sound.stopRobotWalk();

      store.setRobotState({
        x: robotPos.x,
        z: robotPos.z,
        isChasing: false,
        isRecharging: true,
        rechargeSecondsLeft: 3,
      });

      multiplayerSync.send({
        type: 'ROBOT_STATE',
        senderId: store.myId,
        roomCode: store.roomCode,
        payload: {
          x: robotPos.x,
          z: robotPos.z,
          rotation: group.rotation.y,
          isChasing: false,
          isRecharging: true,
          rechargeSecondsLeft: 3,
        },
        timestamp: Date.now(),
      });
      return;
    }

    // 4. Expanded Vision, Proximity Sensor & Chase Memory Logic
    let targetX = 0;
    let targetZ = 0;
    let detectedNow = false;

    if (nearestPlayer && canEngageInViewer) {
      // Only ignore players deep inside the north starting hallway (Z > -14.5) while spawning
      const playerOutsideBuilding = nearestPlayer.z <= -14.5;
      if (playerOutsideBuilding || minDistance < 12.0) {
        const dx = nearestPlayer.x - robotPos.x;
        const dz = nearestPlayer.z - robotPos.z;
        const angleToPlayer = Math.atan2(dx, dz);
        const angleDiff = Math.abs(shortestAngleDiff(group.rotation.y, angleToPlayer));
        const maxSightDist = store.flashlightOn ? 32.0 : 26.0;

        // 360-degree proximity alert < 10.5m OR wide forward cone (~130 deg) up to 26-32m
        if (minDistance < 10.5 || (minDistance < maxSightDist && angleDiff < 1.15)) {
          detectedNow = true;
          s.chaseMemoryTimer = 3.5; // Persist chase for 3.5s even if weaving briefly out of cone
        }
      }
    }

    if (!detectedNow && s.chaseMemoryTimer > 0) {
      s.chaseMemoryTimer -= clampedDelta;
    }

    const shouldChase = canEngageInViewer && !!nearestPlayer && (detectedNow || s.chaseMemoryTimer > 0);

    if (shouldChase && nearestPlayer) {
      targetX = nearestPlayer.x;
      targetZ = nearestPlayer.z;
    }

    // 5. Update alarm, jumpscare cue, and chase state
    if (shouldChase !== s.isChasing) {
      s.isChasing = shouldChase;
      sound.setRobotAlarm(shouldChase);
      if (shouldChase && Date.now() - s.lastJumpscareTime > 4500) {
        s.lastJumpscareTime = Date.now();
        sound.playJumpscare();
      }
      store.setRobotState({ isChasing: shouldChase });
    }

    // 6. Patrol waypoint fallback when not chasing
    if (!shouldChase) {
      const wp = waypoints[s.currentWaypointIndex % waypoints.length];
      targetX = wp[0];
      targetZ = wp[1];

      const toWpDist = Math.hypot(targetX - robotPos.x, targetZ - robotPos.z);
      if (toWpDist < 1.8) {
        s.currentWaypointIndex = (s.currentWaypointIndex + 1) % waypoints.length;
      }
    }

    // 7. Smooth movement with shortest-angle rotation
    const moveDx = targetX - robotPos.x;
    const moveDz = targetZ - robotPos.z;
    const moveDist = Math.hypot(moveDx, moveDz);

    if (moveDist > 0.1) {
      const targetAngle = Math.atan2(moveDx, moveDz);
      const angDelta = shortestAngleDiff(group.rotation.y, targetAngle);
      const turnRate = shouldChase ? 11 : 6;
      group.rotation.y += angDelta * Math.min(1, turnRate * clampedDelta);

      const moveSpeed = (shouldChase ? s.chaseSpeed : s.speed) * clampedDelta;
      const step = Math.min(moveSpeed, moveDist);
      let nextX = robotPos.x + (moveDx / moveDist) * step;
      let nextZ = robotPos.z + (moveDz / moveDist) * step;

      // Soft obstacle avoidance around Pos Satpam / Central Fountain so robot never snags cleanly
      if (isMultiplayer) {
        // Fountain at [0, -68], radius 8.2m
        const fDx = nextX - 0;
        const fDz = nextZ - (-68);
        const fDist = Math.hypot(fDx, fDz);
        if (fDist < 8.4 && fDist > 0.01) {
          nextX = (fDx / fDist) * 8.4;
          nextZ = -68 + (fDz / fDist) * 8.4;
        }
      }

      // Clamp to yard bounds
      const yardHalfW = isMultiplayer ? 68 : 46;
      const yardMinZ = isMultiplayer ? -152 : -105;
      robotPos.x = Math.max(-yardHalfW, Math.min(yardHalfW, nextX));
      robotPos.z = Math.max(yardMinZ, Math.min(-17.5, nextZ));
    }

    sound.updateRobotWalk(true, distToLocal);

    updateRobotVisuals(
      robotPos.x,
      robotPos.z,
      group.rotation.y,
      shouldChase,
      false,
      headRef.current,
      eyeLeftRef.current,
      eyeRightRef.current,
      spotlightRef.current,
      spotTargetRef.current
    );

    // 8. Frequent state sync in multiplayer (10Hz for responsive remote sync)
    s.syncThrottle += clampedDelta;
    if (s.syncThrottle > 0.1) {
      s.syncThrottle = 0;
      store.setRobotState({
        x: robotPos.x,
        z: robotPos.z,
        rotation: group.rotation.y,
        isChasing: shouldChase,
        isRecharging: false,
        rechargeSecondsLeft: 0,
      });

      if (isMultiplayer) {
        multiplayerSync.send({
          type: 'ROBOT_STATE',
          senderId: store.myId,
          roomCode: store.roomCode,
          payload: {
            x: robotPos.x,
            z: robotPos.z,
            rotation: group.rotation.y,
            isChasing: shouldChase,
            isRecharging: false,
            rechargeSecondsLeft: 0,
          },
          timestamp: Date.now(),
        });
      }
    }
  });

  return (
    <>
      <object3D ref={spotTargetRef} />
      <group ref={groupRef} position={[0, 0, -32]}>
        {/* Track Base / Tank treads */}
        <mesh position={[0, 0.25, 0]}>
          <boxGeometry args={[1.1, 0.45, 1.3]} />
          <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.3} />
        </mesh>
        <mesh position={[-0.6, 0.22, 0]}>
          <boxGeometry args={[0.22, 0.42, 1.35]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.4} />
        </mesh>
        <mesh position={[0.6, 0.22, 0]}>
          <boxGeometry args={[0.22, 0.42, 1.35]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.4} />
        </mesh>

        {/* Heavy Torso */}
        <mesh position={[0, 0.95, 0]}>
          <boxGeometry args={[0.9, 0.9, 0.8]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
        </mesh>

        {/* Hazard warning stripes on torso */}
        <mesh position={[0, 0.95, 0.41]}>
          <planeGeometry args={[0.8, 0.4]} />
          <meshBasicMaterial color="#eab308" />
        </mesh>
        <mesh position={[0, 0.95, 0.42]}>
          <planeGeometry args={[0.7, 0.3]} />
          <meshBasicMaterial color="#000000" wireframe />
        </mesh>

        {/* Mechanical Arms */}
        <mesh position={[-0.55, 0.95, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 0.6]} />
          <meshStandardMaterial color="#475569" metalness={0.8} />
        </mesh>
        <mesh position={[0.55, 0.95, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 0.6]} />
          <meshStandardMaterial color="#475569" metalness={0.8} />
        </mesh>

        {/* Swiveling Head */}
        <group ref={headRef} position={[0, 1.65, 0]}>
          <mesh>
            <boxGeometry args={[0.65, 0.45, 0.55]} />
            <meshStandardMaterial color="#090d16" metalness={0.9} roughness={0.2} />
          </mesh>

          {/* Glowing Red Sensor Eyes */}
          <mesh ref={eyeLeftRef} position={[-0.16, 0.02, 0.28]}>
            <sphereGeometry args={[0.08, 16, 16]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
          <mesh ref={eyeRightRef} position={[0.16, 0.02, 0.28]}>
            <sphereGeometry args={[0.08, 16, 16]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>

          {/* Siren light on top with rotating beam */}
          <mesh position={[0, 0.32, 0]}>
            <cylinderGeometry args={[0.1, 0.12, 0.18, 12]} />
            <meshBasicMaterial color="#ff0000" />
          </mesh>
          <pointLight position={[0, 0.4, 0]} color="#ef4444" intensity={2.8} distance={7} />

          {/* Forward Red Spotlight */}
          <spotLight
            ref={spotlightRef}
            position={[0, 0.1, 0.3]}
            color="#ff1111"
            intensity={5.0}
            angle={Math.PI / 4.2}
            penumbra={0.4}
            distance={26}
          />
        </group>
      </group>
    </>
  );
};

function updateRobotVisuals(
  x: number,
  z: number,
  rotY: number,
  isChasing: boolean,
  isRecharging: boolean,
  head: THREE.Group | null,
  eyeLeft: THREE.Mesh | null,
  eyeRight: THREE.Mesh | null,
  spotlight: THREE.SpotLight | null,
  spotTarget: THREE.Object3D | null
) {
  if (head) {
    head.rotation.y = isChasing ? 0 : Math.sin(Date.now() * 0.003) * 0.5;
  }

  if (eyeLeft && eyeRight) {
    const matL = eyeLeft.material as THREE.MeshBasicMaterial;
    const matR = eyeRight.material as THREE.MeshBasicMaterial;
    if (isRecharging) {
      const flicker = Math.sin(Date.now() * 0.03) > 0 ? '#f59e0b' : '#38bdf8';
      matL.color.set(flicker);
      matR.color.set(flicker);
    } else if (isChasing) {
      const flicker = Math.sin(Date.now() * 0.025) > 0 ? '#ff0000' : '#ff6666';
      matL.color.set(flicker);
      matR.color.set(flicker);
    } else {
      matL.color.set('#f43f5e');
      matR.color.set('#f43f5e');
    }
  }

  if (spotlight) {
    if (isRecharging) {
      spotlight.color.set('#f59e0b');
      spotlight.intensity = 2.0 + Math.sin(Date.now() * 0.02) * 1.5;
    } else if (isChasing) {
      spotlight.color.set('#ff0000');
      spotlight.intensity = 6.5;
    } else {
      spotlight.color.set('#ff2222');
      spotlight.intensity = 4.5;
    }
  }

  if (spotlight && spotTarget) {
    const lookDist = isChasing ? 9 : 6;
    spotTarget.position.set(x + Math.sin(rotY) * lookDist, 0, z + Math.cos(rotY) * lookDist);
    spotlight.target = spotTarget;
  }
}
