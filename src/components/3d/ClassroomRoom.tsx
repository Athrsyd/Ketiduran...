/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import * as THREE from 'three';
import { Text } from '@react-three/drei';
import { useGameStore } from '../../store/gameStore';
import { RoomInterior, RoomVariant } from './RoomInteriors';

interface ClassroomRoomProps {
  roomName: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  isLeftSide: boolean; // true = room is west of corridor (X < 0), false = east (X > 0)
  roomType?: RoomVariant;
  hasExamDesk?: boolean;
  isExamSolved?: boolean;
  examSpotSide?: 'left' | 'right';
  examDeskElement?: React.ReactNode;
}

export const ClassroomRoom = React.memo<ClassroomRoomProps>(({
  roomName,
  position,
  rotation,
  isLeftSide,
  roomType = 'classroom',
  hasExamDesk = false,
  isExamSolved = false,
  examSpotSide = 'left',
  examDeskElement,
}) => {
  const graphicsQuality = useGameStore((s) => s.graphicsQuality);
  const isMobile = graphicsQuality === 'mobile';

  const width = 12.0;
  const depth = 11.0;
  const wallH = 3.8;
  const halfW = width / 2; // 6.0
  const halfD = depth / 2; // 5.5

  // Corridor wall X coordinate in local room space:
  const corridorWallX = isLeftSide ? halfW : -halfW;
  const outerWallX = isLeftSide ? -halfW : halfW;

  // Doorway opening in the corridor wall (local Z = -1.2, width = 2.4, height = 2.8)
  const doorZ = -1.2;
  const doorW = 2.4;
  const doorH = 2.8;

  return (
    <group position={position} rotation={rotation}>
      {/* ========================================================
          1. CLASSROOM FLOOR & CEILING
          ======================================================== */}
      {/* Ceramic Tile Floor */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.4} metalness={0.05} />
      </mesh>

      {/* Ceiling */}
      <mesh position={[0, wallH, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial color="#334155" roughness={0.85} />
      </mesh>

      {/* Glowing Emissive Tube Fixtures (Optimized for 60fps on mobile) */}
      {(isMobile ? [0] : [-2.8, 2.8]).map((lx) =>
        (isMobile ? [0] : [-2.0, 2.5]).map((lz) => (
          <mesh key={`c_light_${lx}_${lz}`} position={[lx, wallH - 0.08, lz]}>
            <boxGeometry args={[1.8, 0.08, 0.35]} />
            <meshStandardMaterial color="#ffffff" emissive="#f8fafc" emissiveIntensity={1.2} />
          </mesh>
        ))
      )}

      {/* Single Soft Accent Light only in rooms with exam desk on desktop */}
      {hasExamDesk && !isMobile && (
        <pointLight position={[0, wallH - 0.4, 0]} color="#f8fafc" intensity={1.35} distance={16} decay={1.8} />
      )}

      {/* ========================================================
          2. FRONT WALL & BACK WALL (WAINSCOTING INDONESIA)
          ======================================================== */}
      {/* Front Wall */}
      <mesh position={[0, wallH / 2, -halfD]}>
        <boxGeometry args={[width, wallH, 0.25]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.8} />
      </mesh>
      {/* Lower Green Wainscoting on Front Wall */}
      <mesh position={[0, 0.65, -halfD + 0.14]}>
        <boxGeometry args={[width, 1.3, 0.04]} />
        <meshStandardMaterial color="#15803d" roughness={0.7} />
      </mesh>

      {/* Back Wall */}
      <mesh position={[0, wallH / 2, halfD]}>
        <boxGeometry args={[width, wallH, 0.25]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.8} />
      </mesh>
      {/* Lower Green Wainscoting on Back Wall */}
      <mesh position={[0, 0.65, halfD - 0.14]}>
        <boxGeometry args={[width, 1.3, 0.04]} />
        <meshStandardMaterial color="#15803d" roughness={0.7} />
      </mesh>

      {/* ========================================================
          3. OUTER WALL WITH 3 CLEAN WINDOWS
          ======================================================== */}
      <group position={[outerWallX, 0, 0]}>
        {/* Wall bottom (under windows) */}
        <mesh position={[0, 0.55, 0]}>
          <boxGeometry args={[0.25, 1.1, depth]} />
          <meshStandardMaterial color="#15803d" roughness={0.7} />
        </mesh>
        {/* Wall top (above windows) */}
        <mesh position={[0, 3.3, 0]}>
          <boxGeometry args={[0.25, 1.0, depth]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.8} />
        </mesh>
        {/* Pillars between windows */}
        {[-halfD + 0.5, -1.8, 1.8, halfD - 0.5].map((pz, pi) => (
          <mesh key={`win_pillar_${pi}`} position={[0, 1.95, pz]}>
            <boxGeometry args={[0.27, 1.7, 0.7]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.8} />
          </mesh>
        ))}

        {/* 3 Low-Poly Window Openings */}
        {[-3.6, 0, 3.6].map((wz, wi) => (
          <group key={`clean_win_${wi}`} position={[0, 1.95, wz]}>
            {/* Wooden Frame */}
            <mesh>
              <boxGeometry args={[0.22, 1.6, 2.2]} />
              <meshStandardMaterial color="#78350f" roughness={0.6} />
            </mesh>
            {/* Glass panel */}
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[0.04, 1.48, 2.08]} />
              <meshStandardMaterial color="#020617" roughness={0.1} metalness={0.9} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ========================================================
          4. CORRIDOR WALL WITH DOOR FRAME & OPEN DOOR LEAF
          ======================================================== */}
      <group position={[corridorWallX, 0, 0]}>
        {/* Left wall segment */}
        <group position={[0, 0, -3.95]}>
          <mesh position={[0, wallH / 2, 0]}>
            <boxGeometry args={[0.25, wallH, 3.1]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.65, 0]}>
            <boxGeometry args={[0.27, 1.3, 3.1]} />
            <meshStandardMaterial color="#15803d" roughness={0.7} />
          </mesh>
        </group>

        {/* Right wall segment */}
        <group position={[0, 0, 2.75]}>
          <mesh position={[0, wallH / 2, 0]}>
            <boxGeometry args={[0.25, wallH, 5.5]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.65, 0]}>
            <boxGeometry args={[0.27, 1.3, 5.5]} />
            <meshStandardMaterial color="#15803d" roughness={0.7} />
          </mesh>
        </group>

        {/* Lintel wall above doorway */}
        <mesh position={[0, (wallH + doorH) / 2, doorZ]}>
          <boxGeometry args={[0.25, wallH - doorH, doorW]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.8} />
        </mesh>

        {/* Door Jambs */}
        <mesh position={[0, doorH / 2, doorZ - doorW / 2]}>
          <boxGeometry args={[0.28, doorH, 0.12]} />
          <meshStandardMaterial color="#78350f" roughness={0.6} />
        </mesh>
        <mesh position={[0, doorH / 2, doorZ + doorW / 2]}>
          <boxGeometry args={[0.28, doorH, 0.12]} />
          <meshStandardMaterial color="#78350f" roughness={0.6} />
        </mesh>

        {/* Open Door Leaf Swung into Classroom */}
        <group
          position={[
            isLeftSide ? -0.15 : 0.15,
            0,
            doorZ - doorW / 2 + 0.08,
          ]}
          rotation={[0, isLeftSide ? -Math.PI * 0.45 : Math.PI * 0.45, 0]}
        >
          <mesh position={[0, 1.3, 0.55]}>
            <boxGeometry args={[0.06, 2.55, 1.15]} />
            <meshStandardMaterial color="#92400e" roughness={0.7} />
          </mesh>
        </group>

        {/* Classroom Sign Plaque over Doorway (Sleek Framed High-Contrast Signage) */}
        {(() => {
          const borderHex = hasExamDesk
            ? isExamSolved
              ? '#22c55e'
              : '#f59e0b'
            : '#475569';
          const statusBgHex = hasExamDesk
            ? isExamSolved
              ? '#14532d'
              : '#78350f'
            : '#1e293b';
          const statusTextHex = hasExamDesk
            ? isExamSolved
              ? '#4ade80'
              : '#fde047'
            : '#94a3b8';
          const titleFontSize =
            roomName.length > 28 ? 0.115 : roomName.length > 22 ? 0.13 : 0.145;

          return (
            <group position={[isLeftSide ? 0.17 : -0.17, 3.24, doorZ]}>
              {/* Outer Glowing Accent Frame */}
              <mesh>
                <boxGeometry args={[0.04, 0.66, 2.75]} />
                <meshStandardMaterial
                  color={borderHex}
                  emissive={borderHex}
                  emissiveIntensity={hasExamDesk ? (isExamSolved ? 0.5 : 0.75) : 0.2}
                  roughness={0.35}
                />
              </mesh>
              {/* Inner Deep Dark Charcoal Backing Plate */}
              <mesh>
                <boxGeometry args={[0.055, 0.56, 2.63]} />
                <meshStandardMaterial color="#090d16" roughness={0.4} metalness={0.2} />
              </mesh>

              {/* Corridor-Facing Sign Content */}
              <group
                position={[isLeftSide ? 0.032 : -0.032, 0, 0]}
                rotation={[0, isLeftSide ? Math.PI / 2 : -Math.PI / 2, 0]}
              >
                {/* Thin Accent Divider */}
                <mesh position={[0, -0.015, 0.002]}>
                  <planeGeometry args={[2.35, 0.014]} />
                  <meshBasicMaterial color={borderHex} />
                </mesh>

                {/* Status Pill Background Strip */}
                <mesh position={[0, -0.145, 0.002]}>
                  <planeGeometry args={[2.35, 0.2]} />
                  <meshBasicMaterial color={statusBgHex} />
                </mesh>

                {/* Room Name (Centered cleanly, auto-sized to prevent line wrap collisions) */}
                <Text
                  position={[0, 0.125, 0.008]}
                  fontSize={titleFontSize}
                  color="#ffffff"
                  anchorX="center"
                  anchorY="middle"
                  textAlign="center"
                  lineHeight={1.1}
                  maxWidth={2.45}
                >
                  {roomName}
                </Text>

                {/* Status Badge Text */}
                <Text
                  position={[0, -0.145, 0.008]}
                  fontSize={0.11}
                  color={statusTextHex}
                  anchorX="center"
                  anchorY="middle"
                  textAlign="center"
                  maxWidth={2.25}
                >
                  {hasExamDesk
                    ? isExamSolved
                      ? '✓ SOAL SELESAI'
                      : '★ ADA SOAL PAI ★'
                    : roomType === 'classroom'
                    ? 'RUANG KELAS (TANPA SOAL)'
                    : 'FASILITAS SEKOLAH'}
                </Text>
              </group>
            </group>
          );
        })()}

        {/* Doorway Floor Beacon Marker Facing Corridor (Instant Visual Cue from Afar) */}
        {hasExamDesk && (
          <group position={[isLeftSide ? 0.65 : -0.65, 0.02, doorZ]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[1.1, 2.1]} />
              <meshBasicMaterial
                color={isExamSolved ? '#22c55e' : '#facc15'}
                transparent
                opacity={isExamSolved ? 0.3 : 0.65}
                depthWrite={false}
              />
            </mesh>
            {!isExamSolved && (
              <mesh position={[isLeftSide ? 0.48 : -0.48, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.18, 0.28, 16]} />
                <meshBasicMaterial color="#fef08a" side={THREE.DoubleSide} />
              </mesh>
            )}
          </group>
        )}
      </group>

      {/* ========================================================
          5. SPECIALIZED INTERIOR FURNISHINGS BASED ON ROOM TYPE
          ======================================================== */}
      <RoomInterior
        roomType={roomType}
        isLeftSide={isLeftSide}
        hasExamDesk={hasExamDesk}
        examSpotSide={examSpotSide}
        isMobile={isMobile}
      />

      {/* Render Active Exam Desk */}
      {examDeskElement}
    </group>
  );
});
