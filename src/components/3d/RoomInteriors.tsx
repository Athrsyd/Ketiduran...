/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Text } from '@react-three/drei';

export type RoomVariant =
  | 'classroom'
  | 'library'
  | 'computer_lab'
  | 'network_lab'
  | 'server_lab'
  | 'multimedia_lab'
  | 'design_lab'
  | 'pai_room'
  | 'audiovisual'
  | 'counseling'
  | 'osis';

export interface RoomInteriorProps {
  roomType: RoomVariant;
  isLeftSide: boolean;
  hasExamDesk: boolean;
  examSpotSide: 'left' | 'right';
  isMobile: boolean;
}

const WIDTH = 12.0;
const DEPTH = 11.0;
const HALF_W = WIDTH / 2; // 6.0
const HALF_D = DEPTH / 2; // 5.5

/** Reusable PC Workstation (monitor + keyboard + PC case) positioned relative to table top */
const PcStation: React.FC<{
  position: [number, number, number];
  screenColor?: string;
  rotationY?: number;
}> = ({ position, screenColor = '#0ea5e9', rotationY = 0 }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {/* Monitor Stand & Base */}
    <mesh position={[0, 0.04, -0.1]}>
      <boxGeometry args={[0.16, 0.08, 0.12]} />
      <meshStandardMaterial color="#1e293b" metalness={0.6} />
    </mesh>
    {/* Monitor Frame */}
    <mesh position={[0, 0.24, -0.1]}>
      <boxGeometry args={[0.56, 0.34, 0.04]} />
      <meshStandardMaterial color="#0f172a" roughness={0.4} />
    </mesh>
    {/* Glowing Screen */}
    <mesh position={[0, 0.24, -0.075]}>
      <planeGeometry args={[0.5, 0.28]} />
      <meshBasicMaterial color={screenColor} />
    </mesh>
    {/* Keyboard */}
    <mesh position={[0, 0.02, 0.14]}>
      <boxGeometry args={[0.38, 0.02, 0.13]} />
      <meshStandardMaterial color="#334155" />
    </mesh>
    {/* Mouse */}
    <mesh position={[0.26, 0.02, 0.14]}>
      <boxGeometry args={[0.06, 0.02, 0.09]} />
      <meshStandardMaterial color="#475569" />
    </mesh>
    {/* Desktop Tower Case */}
    <mesh position={[0.42, 0.18, -0.02]}>
      <boxGeometry args={[0.16, 0.36, 0.34]} />
      <meshStandardMaterial color="#1e293b" metalness={0.5} />
    </mesh>
    <mesh position={[0.42, 0.28, 0.155]}>
      <boxGeometry args={[0.04, 0.08, 0.01]} />
      <meshBasicMaterial color="#22d3ee" />
    </mesh>
  </group>
);

/** Reusable Lab/Office Chair */
const SimpleChair: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  seatColor?: string;
}> = ({ position, rotationY = 0, seatColor = '#1e293b' }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[0, 0.44, 0]}>
      <boxGeometry args={[0.44, 0.06, 0.42]} />
      <meshStandardMaterial color={seatColor} roughness={0.7} />
    </mesh>
    <mesh position={[0, 0.22, 0]}>
      <cylinderGeometry args={[0.04, 0.04, 0.42, 8]} />
      <meshStandardMaterial color="#475569" metalness={0.8} />
    </mesh>
    <mesh position={[0, 0.03, 0]}>
      <cylinderGeometry args={[0.24, 0.24, 0.04, 8]} />
      <meshStandardMaterial color="#334155" metalness={0.8} />
    </mesh>
    <mesh position={[0, 0.74, 0.19]}>
      <boxGeometry args={[0.42, 0.38, 0.05]} />
      <meshStandardMaterial color={seatColor} roughness={0.7} />
    </mesh>
  </group>
);

/** Tall Server Rack Cabinet with glowing telemetry LEDs */
const ServerRack: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  ledColor?: string;
}> = ({ position, rotationY = 0, ledColor = '#22c55e' }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {/* Main Cabinet */}
    <mesh position={[0, 1.15, 0]}>
      <boxGeometry args={[0.95, 2.3, 0.9]} />
      <meshStandardMaterial color="#090d16" metalness={0.85} roughness={0.3} />
    </mesh>
    {/* Rack Front Trim */}
    <mesh position={[0, 1.15, 0.455]}>
      <boxGeometry args={[0.82, 2.1, 0.02]} />
      <meshStandardMaterial color="#1e293b" metalness={0.7} />
    </mesh>
    {/* Blinking Blade Server Strips */}
    {[0.4, 0.75, 1.1, 1.45, 1.8, 2.05].map((ry, idx) => (
      <group key={`blade_${idx}`} position={[0, ry, 0.47]}>
        <mesh position={[-0.2, 0, 0]}>
          <planeGeometry args={[0.3, 0.06]} />
          <meshBasicMaterial color={idx % 2 === 0 ? ledColor : '#38bdf8'} />
        </mesh>
        <mesh position={[0.2, 0, 0]}>
          <planeGeometry args={[0.18, 0.04]} />
          <meshBasicMaterial color="#0284c7" />
        </mesh>
      </group>
    ))}
  </group>
);

/** Wooden Library Bookshelf filled with colorful books */
const LibraryBookshelf: React.FC<{
  position: [number, number, number];
  rotationY?: number;
}> = ({ position, rotationY = 0 }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[0, 1.3, 0]}>
      <boxGeometry args={[2.2, 2.6, 0.52]} />
      <meshStandardMaterial color="#78350f" roughness={0.75} />
    </mesh>
    {[0.45, 1.0, 1.55, 2.1].map((sy, si) => (
      <group key={`bs_row_${si}`} position={[0, sy, 0]}>
        <mesh position={[-0.5, 0, 0.06]}>
          <boxGeometry args={[0.85, 0.34, 0.42]} />
          <meshStandardMaterial color={si % 2 === 0 ? '#1e3a8a' : '#b45309'} roughness={0.8} />
        </mesh>
        <mesh position={[0.45, 0, 0.06]}>
          <boxGeometry args={[0.85, 0.3, 0.42]} />
          <meshStandardMaterial color={si % 2 === 0 ? '#15803d' : '#991b1b'} roughness={0.8} />
        </mesh>
      </group>
    ))}
  </group>
);

/** Helper to avoid colliding with exam desk spot inside the room */
function getSafeOppositeX(hasExamDesk: boolean, examSpotSide: 'left' | 'right', defaultX: number): number {
  if (!hasExamDesk) return defaultX;
  return examSpotSide === 'left' ? Math.abs(defaultX) : -Math.abs(defaultX);
}

/**
 * 1. STANDARD CLASSROOM INTERIOR (KELAS XI RPL / TKJ / MM / DKV / OTKP)
 */
const ClassroomInterior: React.FC<RoomInteriorProps> = ({
  isLeftSide,
  hasExamDesk,
  examSpotSide,
  isMobile,
}) => {
  const outerWallX = isLeftSide ? -HALF_W : HALF_W;
  const corridorWallX = isLeftSide ? HALF_W : -HALF_W;
  const examColIdx = examSpotSide === 'left' ? 0 : 1;

  return (
    <group>
      {/* Green Blackboard & Garuda Pancasila */}
      <group position={[0, 2.0, -HALF_D + 0.16]}>
        <mesh>
          <boxGeometry args={[6.6, 1.9, 0.06]} />
          <meshStandardMaterial color="#78350f" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <boxGeometry args={[6.4, 1.75, 0.04]} />
          <meshStandardMaterial color="#14532d" roughness={0.9} />
        </mesh>
      </group>
      <mesh position={[0, 3.25, -HALF_D + 0.14]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.32, 0.32, 0.04, 12]} />
        <meshStandardMaterial color="#d97706" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* Meja Guru */}
      <group position={[isLeftSide ? 3.6 : -3.6, 0, -HALF_D + 1.8]}>
        <mesh position={[0, 0.75, 0]}>
          <boxGeometry args={[1.9, 0.08, 0.95]} />
          <meshStandardMaterial color="#78350f" roughness={0.6} />
        </mesh>
        <mesh position={[0.5, 0.36, 0]}>
          <boxGeometry args={[0.7, 0.68, 0.85]} />
          <meshStandardMaterial color="#92400e" roughness={0.7} />
        </mesh>
        <mesh position={[-0.75, 0.36, 0]}>
          <boxGeometry args={[0.1, 0.68, 0.85]} />
          <meshStandardMaterial color="#78350f" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.45, -0.65]}>
          <boxGeometry args={[0.6, 0.08, 0.5]} />
          <meshStandardMaterial color="#78350f" />
        </mesh>
        <mesh position={[0, 0.85, -0.88]}>
          <boxGeometry args={[0.56, 0.7, 0.08]} />
          <meshStandardMaterial color="#78350f" />
        </mesh>
      </group>

      {/* Student Desks & Chairs */}
      {(!isMobile || hasExamDesk) &&
        [-2.4, 2.4].map((colX, colIdx) =>
          (isMobile ? [1.8] : [-0.5, 1.8, 4.0]).map((rowZ, rowIdx) => {
            const isExamSpot =
              hasExamDesk && colIdx === examColIdx && (isMobile ? true : rowIdx === 1);
            if (isExamSpot) return null;

            return (
              <group key={`s_desk_${colIdx}_${rowIdx}`} position={[colX, 0, rowZ]}>
                <mesh position={[0, 0.68, 0]}>
                  <boxGeometry args={[1.4, 0.16, 0.65]} />
                  <meshStandardMaterial color="#b45309" roughness={0.7} />
                </mesh>
                <mesh position={[-0.62, 0.32, 0]}>
                  <boxGeometry args={[0.06, 0.64, 0.55]} />
                  <meshStandardMaterial color="#334155" metalness={0.7} />
                </mesh>
                <mesh position={[0.62, 0.32, 0]}>
                  <boxGeometry args={[0.06, 0.64, 0.55]} />
                  <meshStandardMaterial color="#334155" metalness={0.7} />
                </mesh>
                {(isMobile ? [0] : [-0.35, 0.35]).map((chairX, chairI) => (
                  <group key={`chair_${chairI}`} position={[chairX, 0, 0.62]}>
                    <mesh position={[0, 0.42, 0]}>
                      <boxGeometry args={[0.42, 0.04, 0.4]} />
                      <meshStandardMaterial color="#78350f" roughness={0.8} />
                    </mesh>
                    {!isMobile && (
                      <mesh position={[0, 0.21, 0]}>
                        <boxGeometry args={[0.38, 0.42, 0.35]} />
                        <meshStandardMaterial color="#1e293b" />
                      </mesh>
                    )}
                    <mesh position={[0, 0.72, 0.18]}>
                      <boxGeometry args={[0.4, 0.24, 0.04]} />
                      <meshStandardMaterial color="#78350f" roughness={0.8} />
                    </mesh>
                  </group>
                ))}
              </group>
            );
          })
        )}

      {/* Classroom corner shelf & trash bin */}
      {(!isMobile || hasExamDesk) && (
        <group position={[outerWallX + (isLeftSide ? 1.4 : -1.4), 0, HALF_D - 0.7]}>
          <mesh position={[0, 1.45, 0]}>
            <boxGeometry args={[2.0, 2.9, 0.65]} />
            <meshStandardMaterial color="#78350f" roughness={0.7} />
          </mesh>
          {[0.6, 1.3, 2.1].map((sy, si) => (
            <mesh key={`shelf_${si}`} position={[0, sy, 0.12]}>
              <boxGeometry args={[1.8, 0.32, 0.5]} />
              <meshStandardMaterial color={si % 2 === 0 ? '#1e3a8a' : '#14532d'} roughness={0.8} />
            </mesh>
          ))}
        </group>
      )}
      {!isMobile && (
        <mesh position={[corridorWallX + (isLeftSide ? -0.5 : 0.5), 0.28, -1.2 + 1.8]}>
          <cylinderGeometry args={[0.22, 0.18, 0.56, 8]} />
          <meshStandardMaterial color="#0284c7" roughness={0.5} />
        </mesh>
      )}
    </group>
  );
};

/**
 * 2. SCHOOL LIBRARY INTERIOR (PERPUSTAKAAN)
 */
const LibraryInterior: React.FC<RoomInteriorProps> = ({
  isLeftSide,
  hasExamDesk,
  examSpotSide,
}) => {
  const outerWallX = isLeftSide ? -HALF_W : HALF_W;
  const readTableX = getSafeOppositeX(hasExamDesk, examSpotSide, 2.3);
  const shelfSideX = outerWallX + (isLeftSide ? 0.55 : -0.55);

  return (
    <group>
      {/* Cozy Library Maroon Carpet */}
      <mesh position={[0, 0.015, 0.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[7.8, 7.6]} />
        <meshStandardMaterial color="#7f1d1d" roughness={0.95} />
      </mesh>

      {/* Library Directory Banner on North Wall (replaces chalkboard) */}
      <group position={[0, 2.3, -HALF_D + 0.16]}>
        <mesh>
          <boxGeometry args={[5.4, 1.2, 0.08]} />
          <meshStandardMaterial color="#78350f" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <planeGeometry args={[5.1, 0.95]} />
          <meshBasicMaterial color="#0f172a" />
        </mesh>
        <Text position={[0, 0.14, 0.06]} fontSize={0.3} color="#facc15" anchorX="center" anchorY="middle" textAlign="center">
          PERPUSTAKAAN SEKOLAH
        </Text>
        <Text position={[0, -0.2, 0.06]} fontSize={0.16} color="#cbd5e1" anchorX="center" anchorY="middle" textAlign="center">
          Harap Tenang • Budaya Literasi & Ilmu Pengetahuan
        </Text>
      </group>

      {/* Tall Wooden Bookshelves lining North, Back, and Outer walls */}
      <LibraryBookshelf position={[-3.2, 0, -HALF_D + 0.45]} />
      <LibraryBookshelf position={[3.2, 0, -HALF_D + 0.45]} />
      <LibraryBookshelf position={[-2.4, 0, HALF_D - 0.45]} rotationY={Math.PI} />
      <LibraryBookshelf position={[2.4, 0, HALF_D - 0.45]} rotationY={Math.PI} />
      <LibraryBookshelf position={[shelfSideX, 0, -1.6]} rotationY={isLeftSide ? Math.PI / 2 : -Math.PI / 2} />
      <LibraryBookshelf position={[shelfSideX, 0, 1.6]} rotationY={isLeftSide ? Math.PI / 2 : -Math.PI / 2} />

      {/* Librarian Circulation Counter Desk near entrance side */}
      <group position={[isLeftSide ? 3.2 : -3.2, 0, -HALF_D + 2.2]}>
        <mesh position={[0, 0.52, 0]}>
          <boxGeometry args={[2.5, 1.04, 0.85]} />
          <meshStandardMaterial color="#92400e" roughness={0.65} />
        </mesh>
        {/* Book Return Box & Desk Lamp */}
        <mesh position={[-0.7, 1.18, 0]}>
          <boxGeometry args={[0.45, 0.25, 0.4]} />
          <meshStandardMaterial color="#15803d" />
        </mesh>
        <PcStation position={[0.4, 1.04, 0]} screenColor="#38bdf8" rotationY={Math.PI} />
      </group>

      {/* Long Reading Table + Book Stacks & Green Bankers Lamp (on safe side opposite exam desk) */}
      <group position={[readTableX, 0, 1.4]}>
        <mesh position={[0, 0.75, 0]}>
          <boxGeometry args={[2.2, 0.08, 3.6]} />
          <meshStandardMaterial color="#b45309" roughness={0.55} />
        </mesh>
        {[-0.85, 0.85].map((lx) =>
          [-1.5, 1.5].map((lz) => (
            <mesh key={`lib_leg_${lx}_${lz}`} position={[lx, 0.36, lz]}>
              <boxGeometry args={[0.1, 0.72, 0.1]} />
              <meshStandardMaterial color="#451a03" />
            </mesh>
          ))
        )}
        {/* Book stacks on table */}
        <mesh position={[-0.3, 0.88, -0.8]}>
          <boxGeometry args={[0.35, 0.18, 0.26]} />
          <meshStandardMaterial color="#1d4ed8" />
        </mesh>
        <mesh position={[0.4, 0.85, 0.9]}>
          <boxGeometry args={[0.32, 0.12, 0.24]} />
          <meshStandardMaterial color="#dc2626" />
        </mesh>
        {/* Classic Green Library Reading Lamp */}
        <mesh position={[0, 0.95, 0]}>
          <cylinderGeometry args={[0.04, 0.12, 0.32, 8]} />
          <meshStandardMaterial color="#d97706" metalness={0.8} />
        </mesh>
        <mesh position={[0, 1.15, 0]}>
          <boxGeometry args={[0.36, 0.14, 0.2]} />
          <meshBasicMaterial color="#4ade80" />
        </mesh>
        {/* Reading chairs around table */}
        {[-0.9, 0.9].map((cz) => (
          <SimpleChair key={`lc_left_${cz}`} position={[-1.4, 0, cz]} rotationY={Math.PI / 2} seatColor="#78350f" />
        ))}
        {[-0.9, 0.9].map((cz) => (
          <SimpleChair key={`lc_right_${cz}`} position={[1.4, 0, cz]} rotationY={-Math.PI / 2} seatColor="#78350f" />
        ))}
      </group>
    </group>
  );
};

/**
 * 3. COMPUTER & DESIGN LAB INTERIOR (LAB KOMPUTER / LAB DESAIN & ANIMASI)
 */
const ComputerLabInterior: React.FC<RoomInteriorProps & { isDesignVariant?: boolean }> = ({
  isLeftSide,
  hasExamDesk,
  examSpotSide,
  isDesignVariant = false,
}) => {
  const safeBenchX = getSafeOppositeX(hasExamDesk, examSpotSide, 2.4);

  return (
    <group>
      {/* Anti-Static Tech Lab Vinyl Accent Strip */}
      <mesh position={[0, 0.012, 0.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[8.4, 8.2]} />
        <meshStandardMaterial color={isDesignVariant ? '#312e81' : '#1e293b'} roughness={0.4} metalness={0.15} />
      </mesh>

      {/* Large Projector Screen at Front Wall */}
      <group position={[0, 2.2, -HALF_D + 0.16]}>
        <mesh>
          <boxGeometry args={[5.2, 2.1, 0.06]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0, 0, 0.04]}>
          <planeGeometry args={[4.8, 1.8]} />
          <meshBasicMaterial color={isDesignVariant ? '#fdf4ff' : '#f0f9ff'} />
        </mesh>
        <Text position={[0, 0.25, 0.05]} fontSize={0.26} color="#0f172a" anchorX="center" anchorY="middle" textAlign="center">
          {isDesignVariant ? 'STUDIO DESAIN GRAFIS & 3D' : 'LABORATORIUM KOMPUTER SIJA'}
        </Text>
        <Text position={[0, -0.15, 0.05]} fontSize={0.15} color="#0284c7" anchorX="center" anchorY="middle" textAlign="center">
          {isDesignVariant ? 'Blender 3D • Adobe Creative Suite • UI/UX' : 'Workstation Praktik & Uji Kompetensi'}
        </Text>
      </group>

      {/* Instructor / Lab Operator Workstation */}
      <group position={[isLeftSide ? 3.2 : -3.2, 0, -HALF_D + 1.9]}>
        <mesh position={[0, 0.74, 0]}>
          <boxGeometry args={[2.1, 0.08, 0.95]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
        <mesh position={[-0.9, 0.36, 0]}>
          <boxGeometry args={[0.1, 0.72, 0.8]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <mesh position={[0.9, 0.36, 0]}>
          <boxGeometry args={[0.1, 0.72, 0.8]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <PcStation position={[0, 0.78, 0]} screenColor={isDesignVariant ? '#e879f9' : '#38bdf8'} rotationY={Math.PI} />
      </group>

      {/* Two Long PC Workstation Rows (opposite half + back half clear of exam spot) */}
      {[-0.6, 2.6].map((rz, ri) => (
        <group key={`pc_row_${ri}`} position={[safeBenchX, 0, rz]}>
          <mesh position={[0, 0.74, 0]}>
            <boxGeometry args={[3.4, 0.08, 0.9]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.35} />
          </mesh>
          <mesh position={[-1.55, 0.36, 0]}>
            <boxGeometry args={[0.08, 0.72, 0.75]} />
            <meshStandardMaterial color="#334155" metalness={0.7} />
          </mesh>
          <mesh position={[1.55, 0.36, 0]}>
            <boxGeometry args={[0.08, 0.72, 0.75]} />
            <meshStandardMaterial color="#334155" metalness={0.7} />
          </mesh>
          <PcStation position={[-0.85, 0.78, 0]} screenColor={isDesignVariant ? '#f472b6' : '#38bdf8'} />
          <PcStation position={[0.85, 0.78, 0]} screenColor={isDesignVariant ? '#34d399' : '#22d3ee'} />
          <SimpleChair position={[-0.85, 0, 0.65]} seatColor="#0284c7" />
          <SimpleChair position={[0.85, 0, 0.65]} seatColor="#0284c7" />
        </group>
      ))}

      {/* Back Corner Tech Prop: 3D Printer / Network Switch Cabinet */}
      <group position={[isLeftSide ? -4.5 : 4.5, 0, -HALF_D + 1.8]}>
        <mesh position={[0, 0.6, 0]}>
          <boxGeometry args={[1.1, 1.2, 0.9]} />
          <meshStandardMaterial color="#1e293b" metalness={0.6} />
        </mesh>
        <mesh position={[0, 1.45, 0]}>
          <boxGeometry args={[0.7, 0.5, 0.7]} />
          <meshStandardMaterial color="#090d16" />
        </mesh>
        <mesh position={[0, 1.45, 0.36]}>
          <planeGeometry args={[0.45, 0.32]} />
          <meshBasicMaterial color={isDesignVariant ? '#f472b6' : '#22c55e'} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * 4. NETWORK & SERVER DATA CENTER LAB INTERIOR (LAB JARINGAN / LAB SERVER)
 */
const NetworkServerLabInterior: React.FC<RoomInteriorProps & { isServerFocus?: boolean }> = ({
  isLeftSide,
  hasExamDesk,
  examSpotSide,
  isServerFocus = false,
}) => {
  const safeSideX = getSafeOppositeX(hasExamDesk, examSpotSide, 2.7);
  const outerWallX = isLeftSide ? -HALF_W : HALF_W;

  return (
    <group>
      {/* Data Center Perforated Raised Floor Tile Look */}
      <mesh position={[0, 0.012, 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9.2, 8.8]} />
        <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.4} />
      </mesh>

      {/* Wall-Mounted Network Operations Center (NOC) Dashboard Display */}
      <group position={[0, 2.2, -HALF_D + 0.16]}>
        <mesh>
          <boxGeometry args={[5.8, 2.0, 0.08]} />
          <meshStandardMaterial color="#020617" metalness={0.8} />
        </mesh>
        <mesh position={[-1.4, 0, 0.05]}>
          <planeGeometry args={[2.5, 1.65]} />
          <meshBasicMaterial color="#082f49" />
        </mesh>
        <mesh position={[1.4, 0, 0.05]}>
          <planeGeometry args={[2.5, 1.65]} />
          <meshBasicMaterial color="#064e3b" />
        </mesh>
        <Text position={[-1.4, 0.15, 0.06]} fontSize={0.2} color="#38bdf8" anchorX="center" anchorY="middle" textAlign="center">
          {isServerFocus ? 'SERVER CLUSTER: ONLINE' : 'CLOUD TOPOLOGY MONITOR'}
        </Text>
        <Text position={[1.4, 0.15, 0.06]} fontSize={0.2} color="#4ade80" anchorX="center" anchorY="middle" textAlign="center">
          LATENCY: 4ms • 10 Gbps
        </Text>
      </group>

      {/* Row of Glowing Data Center Server Cabinets along safe side */}
      <ServerRack position={[safeSideX - 0.8, 0, -1.8]} ledColor="#22c55e" />
      <ServerRack position={[safeSideX + 0.8, 0, -1.8]} ledColor="#38bdf8" />
      <ServerRack position={[safeSideX - 0.8, 0, 2.4]} rotationY={Math.PI} ledColor="#f59e0b" />
      <ServerRack position={[safeSideX + 0.8, 0, 2.4]} rotationY={Math.PI} ledColor="#22c55e" />

      {/* Outer Wall Rack + Cooling Unit */}
      <ServerRack
        position={[outerWallX + (isLeftSide ? 0.8 : -0.8), 0, -3.5]}
        rotationY={isLeftSide ? Math.PI / 2 : -Math.PI / 2}
        ledColor="#38bdf8"
      />

      {/* Network Testing Bench with Router/Switch Hardware */}
      <group position={[isLeftSide ? 2.6 : -2.6, 0, -HALF_D + 1.9]}>
        <mesh position={[0, 0.74, 0]}>
          <boxGeometry args={[2.4, 0.08, 0.95]} />
          <meshStandardMaterial color="#334155" metalness={0.5} />
        </mesh>
        <PcStation position={[-0.4, 0.78, 0]} screenColor="#38bdf8" />
        {/* Router Box with dual antennas */}
        <group position={[0.75, 0.84, 0]}>
          <mesh>
            <boxGeometry args={[0.42, 0.1, 0.28]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
          <mesh position={[-0.14, 0.16, -0.08]}>
            <cylinderGeometry args={[0.012, 0.012, 0.24, 6]} />
            <meshStandardMaterial color="#64748b" />
          </mesh>
          <mesh position={[0.14, 0.16, -0.08]}>
            <cylinderGeometry args={[0.012, 0.012, 0.24, 6]} />
            <meshStandardMaterial color="#64748b" />
          </mesh>
        </group>
      </group>
    </group>
  );
};

/**
 * 5. MULTIMEDIA & AUDIO PRODUCTION STUDIO (LAB MULTIMEDIA & AUDIO)
 */
const MultimediaStudioInterior: React.FC<RoomInteriorProps> = ({
  hasExamDesk,
  examSpotSide,
}) => {
  const safeSideX = getSafeOppositeX(hasExamDesk, examSpotSide, 2.6);

  return (
    <group>
      {/* Acoustic Studio Dark Blue Floor Mat */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[8.5, 8.2]} />
        <meshStandardMaterial color="#172554" roughness={0.9} />
      </mesh>

      {/* Acoustic Foam Wall Panels along front wall */}
      {[-3.6, -1.2, 1.2, 3.6].map((ax, i) => (
        <mesh key={`foam_${i}`} position={[ax, 2.0, -HALF_D + 0.15]}>
          <boxGeometry args={[1.6, 2.4, 0.08]} />
          <meshStandardMaterial color={i % 2 === 0 ? '#1e293b' : '#0f172a'} roughness={0.95} />
        </mesh>
      ))}

      {/* Giant Chroma Key GREEN SCREEN Backdrop (North-Safe Corner) */}
      <group position={[safeSideX, 0, -HALF_D + 0.55]}>
        <mesh position={[0, 1.65, 0]}>
          <boxGeometry args={[3.8, 2.9, 0.08]} />
          <meshBasicMaterial color="#16a34a" />
        </mesh>
        {/* Floor green screen extension */}
        <mesh position={[0, 0.025, 1.1]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.8, 2.2]} />
          <meshBasicMaterial color="#16a34a" />
        </mesh>
      </group>

      {/* Studio Softbox Tripods & Video Camera facing Green Screen */}
      {[-1.5, 1.5].map((sx, idx) => (
        <group key={`softbox_${idx}`} position={[safeSideX + sx, 0, -HALF_D + 3.2]}>
          <mesh position={[0, 1.1, 0]}>
            <cylinderGeometry args={[0.03, 0.05, 2.2, 6]} />
            <meshStandardMaterial color="#1e293b" metalness={0.8} />
          </mesh>
          <mesh position={[0, 2.2, -0.05]} rotation={[0.25, 0, 0]}>
            <boxGeometry args={[0.7, 0.5, 0.2]} />
            <meshBasicMaterial color="#fef9c3" />
          </mesh>
        </group>
      ))}
      <group position={[safeSideX, 0, -HALF_D + 3.8]}>
        <mesh position={[0, 0.75, 0]}>
          <cylinderGeometry args={[0.04, 0.35, 1.5, 6]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0, 1.55, 0]}>
          <boxGeometry args={[0.25, 0.25, 0.48]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} />
        </mesh>
      </group>

      {/* Audio Mixing Desk & Tall Studio Speaker Monitors */}
      <group position={[safeSideX, 0, 2.4]}>
        <mesh position={[0, 0.75, 0]}>
          <boxGeometry args={[3.0, 0.1, 1.0]} />
          <meshStandardMaterial color="#0f172a" metalness={0.5} />
        </mesh>
        {/* Mixer Board */}
        <mesh position={[0, 0.84, 0.1]}>
          <boxGeometry args={[1.3, 0.08, 0.55]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
        <mesh position={[0, 0.89, 0.1]}>
          <planeGeometry args={[1.1, 0.4]} />
          <meshBasicMaterial color="#38bdf8" wireframe />
        </mesh>
        {/* Studio Speaker Left & Right */}
        <mesh position={[-1.15, 1.15, -0.25]}>
          <boxGeometry args={[0.36, 0.6, 0.36]} />
          <meshStandardMaterial color="#090d16" />
        </mesh>
        <mesh position={[1.15, 1.15, -0.25]}>
          <boxGeometry args={[0.36, 0.6, 0.36]} />
          <meshStandardMaterial color="#090d16" />
        </mesh>
        <SimpleChair position={[0, 0, 0.8]} seatColor="#0284c7" />
      </group>
    </group>
  );
};

/**
 * 6. RUANG PAI & KARAKTER (MUSHOLLA / PEMBINAAN AKHLAK & KARAKTER)
 */
const PaiCharacterRoomInterior: React.FC<RoomInteriorProps> = ({
  isLeftSide,
  hasExamDesk,
  examSpotSide,
}) => {
  const safeSideX = getSafeOppositeX(hasExamDesk, examSpotSide, 2.2);
  const outerWallX = isLeftSide ? -HALF_W : HALF_W;

  return (
    <group>
      {/* Emerald Islamic Sajadah Carpet */}
      <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[8.4, 8.2]} />
        <meshStandardMaterial color="#065f46" roughness={0.95} />
      </mesh>
      {/* Gold Saf Prayer Lines on Carpet */}
      {[-2.2, 0, 2.2].map((sz, i) => (
        <mesh key={`saf_${i}`} position={[0, 0.024, sz]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[7.8, 0.08]} />
          <meshBasicMaterial color="#facc15" />
        </mesh>
      ))}

      {/* Front Mihrab Ornament Panel + Digital Jadwal Sholat */}
      <group position={[0, 2.2, -HALF_D + 0.16]}>
        <mesh>
          <boxGeometry args={[4.8, 1.8, 0.08]} />
          <meshStandardMaterial color="#064e3b" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <planeGeometry args={[4.4, 1.45]} />
          <meshBasicMaterial color="#022c22" />
        </mesh>
        <Text position={[0, 0.28, 0.06]} fontSize={0.26} color="#fde047" anchorX="center" anchorY="middle" textAlign="center">
          RUANG PAI & PEMBINAAN KARAKTER
        </Text>
        <Text position={[0, -0.18, 0.06]} fontSize={0.14} color="#a7f3d0" anchorX="center" anchorY="middle" textAlign="center">
          Subuh 04:30 • Dzuhur 11:55 • Ashar 15:15 • Maghrib 17:58 • Isya 19:08
        </Text>
      </group>

      {/* Wooden Mimbar / Podium on Front Right */}
      <group position={[safeSideX, 0, -HALF_D + 1.6]}>
        <mesh position={[0, 0.65, 0]}>
          <boxGeometry args={[1.1, 1.3, 0.9]} />
          <meshStandardMaterial color="#78350f" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.35, -0.15]} rotation={[0.25, 0, 0]}>
          <boxGeometry args={[1.05, 0.06, 0.7]} />
          <meshStandardMaterial color="#92400e" />
        </mesh>
      </group>

      {/* Low Wooden Quran Reading Tables (Meja Rehal Lesehan) on Safe Side */}
      {[-0.2, 2.4].map((rz, i) => (
        <group key={`rehal_${i}`} position={[safeSideX, 0, rz]}>
          <mesh position={[0, 0.34, 0]}>
            <boxGeometry args={[2.2, 0.06, 0.9]} />
            <meshStandardMaterial color="#b45309" roughness={0.6} />
          </mesh>
          {[-0.95, 0.95].map((lx) => (
            <mesh key={`rleg_${lx}`} position={[lx, 0.16, 0]}>
              <boxGeometry args={[0.08, 0.32, 0.8]} />
              <meshStandardMaterial color="#78350f" />
            </mesh>
          ))}
          {/* Open Mushaf Al-Quran */}
          <mesh position={[0, 0.4, 0]} rotation={[-0.1, 0, 0]}>
            <boxGeometry args={[0.48, 0.05, 0.34]} />
            <meshStandardMaterial color="#fef9c3" />
          </mesh>
        </group>
      ))}

      {/* Rak Kitab / Lemari Al-Quran along Outer Wall */}
      <LibraryBookshelf
        position={[outerWallX + (isLeftSide ? 0.6 : -0.6), 0, -1.8]}
        rotationY={isLeftSide ? Math.PI / 2 : -Math.PI / 2}
      />
    </group>
  );
};

/**
 * 7. RUANG AUDIO VISUAL (MINI BIOSKOP / RUANG PEMUTARAN MATERI SEKOLAH)
 */
const AudioVisualInterior: React.FC<RoomInteriorProps> = ({
  isLeftSide,
  hasExamDesk,
  examSpotSide,
}) => {
  const safeSideX = getSafeOppositeX(hasExamDesk, examSpotSide, 2.0);

  return (
    <group>
      {/* Theater Dark Indigo Carpet */}
      <mesh position={[0, 0.015, 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9.4, 9.0]} />
        <meshStandardMaterial color="#1e1b4b" roughness={0.95} />
      </mesh>

      {/* Giant Illuminated Projector Cinema Screen on Front Wall */}
      <group position={[0, 2.05, -HALF_D + 0.18]}>
        <mesh>
          <boxGeometry args={[7.4, 2.6, 0.08]} />
          <meshStandardMaterial color="#090d16" />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <planeGeometry args={[7.0, 2.3]} />
          <meshBasicMaterial color="#e0f2fe" />
        </mesh>
        <Text position={[0, 0.2, 0.06]} fontSize={0.28} color="#0f172a" anchorX="center" anchorY="middle" textAlign="center">
          RUANG AUDIO VISUAL (MINI TEATER)
        </Text>
        <Text position={[0, -0.25, 0.06]} fontSize={0.16} color="#0369a1" anchorX="center" anchorY="middle" textAlign="center">
          Presentasi Multimedia & Pemutaran Film Edukasi PAI
        </Text>
      </group>

      {/* Flanking Tall Floor-Standing Auditorium Speaker Towers */}
      {[-4.4, 4.4].map((sx, idx) => (
        <group key={`av_spk_${idx}`} position={[sx, 0, -HALF_D + 0.8]}>
          <mesh position={[0, 1.05, 0]}>
            <boxGeometry args={[0.7, 2.1, 0.65]} />
            <meshStandardMaterial color="#090d16" metalness={0.4} />
          </mesh>
          <mesh position={[0, 1.45, 0.34]}>
            <circleGeometry args={[0.2, 16]} />
            <meshBasicMaterial color="#334155" />
          </mesh>
          <mesh position={[0, 0.75, 0.34]}>
            <circleGeometry args={[0.25, 16]} />
            <meshBasicMaterial color="#1e293b" />
          </mesh>
        </group>
      ))}

      {/* Ceiling Mounted Projector Unit */}
      <group position={[0, 3.35, -0.5]}>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.45, 8]} />
          <meshStandardMaterial color="#475569" metalness={0.8} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.5, 0.2, 0.6]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
        <mesh position={[0, 0, -0.32]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 0.06, 12]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>
      </group>

      {/* Rows of Red Theater Seating (placed neatly in middle & back avoiding QuestionDesk at [-2.0, +1.8]) */}
      {[-1.5, 0.1].map((tz, rowIdx) =>
        [-2.8, -1.6, 1.4, 2.6].map((tx, colIdx) => (
          <group key={`theater_seat_${rowIdx}_${colIdx}`} position={[tx, 0, tz]}>
            <mesh position={[0, 0.42, 0]}>
              <boxGeometry args={[0.68, 0.14, 0.62]} />
              <meshStandardMaterial color="#991b1b" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.85, 0.25]}>
              <boxGeometry args={[0.68, 0.76, 0.14]} />
              <meshStandardMaterial color="#b91c1c" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.2, 0]}>
              <boxGeometry args={[0.56, 0.36, 0.45]} />
              <meshStandardMaterial color="#0f172a" />
            </mesh>
          </group>
        ))
      )}

      {/* Additional Back Row of Theater Seats on Safe Side */}
      {[1.6, 2.8, 4.0].map((tx, idx) => (
        <group key={`theater_back_${idx}`} position={[safeSideX > 0 ? Math.abs(tx) - 0.5 : -Math.abs(tx) + 0.5, 0, 3.6]}>
          <mesh position={[0, 0.42, 0]}>
            <boxGeometry args={[0.68, 0.14, 0.62]} />
            <meshStandardMaterial color="#991b1b" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.85, 0.25]}>
            <boxGeometry args={[0.68, 0.76, 0.14]} />
            <meshStandardMaterial color="#b91c1c" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* AV Control Console near entrance side */}
      <group position={[isLeftSide ? 3.8 : -3.8, 0, 3.6]}>
        <mesh position={[0, 0.6, 0]}>
          <boxGeometry args={[1.6, 1.2, 0.8]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <PcStation position={[0, 1.2, 0]} screenColor="#38bdf8" />
      </group>
    </group>
  );
};

/**
 * 8. RUANG BK (BIMBINGAN KONSELING)
 */
const CounselingRoomInterior: React.FC<RoomInteriorProps> = ({
  isLeftSide,
  hasExamDesk,
  examSpotSide,
}) => {
  const safeSofaX = getSafeOppositeX(hasExamDesk, examSpotSide, 2.3);

  return (
    <group>
      {/* Warm Cozy Counseling Rug */}
      <mesh position={[0, 0.015, 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[7.8, 7.6]} />
        <meshStandardMaterial color="#78716c" roughness={0.95} />
      </mesh>

      {/* Motivational Wall Signboard (replaces chalkboard) */}
      <group position={[0, 2.2, -HALF_D + 0.16]}>
        <mesh>
          <boxGeometry args={[4.6, 1.25, 0.08]} />
          <meshStandardMaterial color="#78350f" />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <planeGeometry args={[4.3, 1.0]} />
          <meshBasicMaterial color="#0f766e" />
        </mesh>
        <Text position={[0, 0.16, 0.06]} fontSize={0.24} color="#ffffff" anchorX="center" anchorY="middle" textAlign="center">
          RUANG BIMBINGAN KONSELING (BK)
        </Text>
        <Text position={[0, -0.18, 0.06]} fontSize={0.14} color="#ccfbf1" anchorX="center" anchorY="middle" textAlign="center">
          Ruang Konsultasi, Motivasi & Curhat Siswa Amanah
        </Text>
      </group>

      {/* Counseling Sofa Lounge + Coffee Table (on safe side, clear of doorway entry) */}
      <group position={[safeSofaX, 0, 1.8]}>
        {/* 2-Seater Plush Counseling Sofa */}
        <group position={[0, 0, 1.5]}>
          <mesh position={[0, 0.32, 0]}>
            <boxGeometry args={[2.2, 0.38, 0.85]} />
            <meshStandardMaterial color="#0369a1" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.72, 0.34]}>
            <boxGeometry args={[2.2, 0.56, 0.2]} />
            <meshStandardMaterial color="#0284c7" roughness={0.9} />
          </mesh>
          <mesh position={[-1.02, 0.55, 0]}>
            <boxGeometry args={[0.18, 0.42, 0.85]} />
            <meshStandardMaterial color="#0369a1" />
          </mesh>
          <mesh position={[1.02, 0.55, 0]}>
            <boxGeometry args={[0.18, 0.42, 0.85]} />
            <meshStandardMaterial color="#0369a1" />
          </mesh>
        </group>

        {/* Wooden Coffee Table */}
        <group position={[0, 0, 0.25]}>
          <mesh position={[0, 0.42, 0]}>
            <boxGeometry args={[1.4, 0.06, 0.75]} />
            <meshStandardMaterial color="#92400e" roughness={0.5} />
          </mesh>
          <mesh position={[-0.6, 0.2, 0]}>
            <boxGeometry args={[0.08, 0.4, 0.6]} />
            <meshStandardMaterial color="#78350f" />
          </mesh>
          <mesh position={[0.6, 0.2, 0]}>
            <boxGeometry args={[0.08, 0.4, 0.6]} />
            <meshStandardMaterial color="#78350f" />
          </mesh>
          {/* Tissue box */}
          <mesh position={[0.25, 0.5, 0]}>
            <boxGeometry args={[0.24, 0.1, 0.14]} />
            <meshStandardMaterial color="#f8fafc" />
          </mesh>
        </group>

        {/* Facing Armchair for Counselor Chat */}
        <group position={[0, 0, -1.0]}>
          <mesh position={[0, 0.32, 0]}>
            <boxGeometry args={[0.95, 0.38, 0.85]} />
            <meshStandardMaterial color="#0369a1" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.72, -0.34]}>
            <boxGeometry args={[0.95, 0.56, 0.2]} />
            <meshStandardMaterial color="#0284c7" roughness={0.9} />
          </mesh>
        </group>
      </group>

      {/* Counselor's Desk & Metal Student File Cabinets */}
      <group position={[isLeftSide ? -3.4 : 3.4, 0, -HALF_D + 2.0]}>
        <mesh position={[0, 0.74, 0]}>
          <boxGeometry args={[2.0, 0.08, 0.95]} />
          <meshStandardMaterial color="#78350f" />
        </mesh>
        <mesh position={[-0.65, 0.36, 0]}>
          <boxGeometry args={[0.6, 0.7, 0.85]} />
          <meshStandardMaterial color="#92400e" />
        </mesh>
        <PcStation position={[0.2, 0.78, 0]} screenColor="#34d399" />
      </group>

      {/* Tall Filing Cabinets & Ornamental Plant */}
      <mesh position={[safeSofaX, 1.0, -HALF_D + 0.65]}>
        <boxGeometry args={[1.1, 2.0, 0.65]} />
        <meshStandardMaterial color="#64748b" metalness={0.5} />
      </mesh>
      <group position={[-4.5, 0, -HALF_D + 0.8]}>
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.28, 0.2, 0.6, 10]} />
          <meshStandardMaterial color="#92400e" />
        </mesh>
        <mesh position={[0, 0.9, 0]}>
          <coneGeometry args={[0.5, 1.0, 8]} />
          <meshStandardMaterial color="#15803d" />
        </mesh>
      </group>
    </group>
  );
};

/**
 * 9. SEKRETARIAT OSIS & MPK INTERIOR
 */
const OsisRoomInterior: React.FC<RoomInteriorProps> = ({
  hasExamDesk,
  examSpotSide,
}) => {
  const safeTableX = getSafeOppositeX(hasExamDesk, examSpotSide, 2.2);

  return (
    <group>
      {/* Conference Carpet */}
      <mesh position={[0, 0.015, 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[8.4, 8.0]} />
        <meshStandardMaterial color="#1e3a8a" roughness={0.92} />
      </mesh>

      {/* White Program Kerja Board on Front Wall */}
      <group position={[0, 2.1, -HALF_D + 0.16]}>
        <mesh>
          <boxGeometry args={[5.8, 1.6, 0.06]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.04]}>
          <planeGeometry args={[5.5, 1.4]} />
          <meshBasicMaterial color="#f8fafc" />
        </mesh>
        <Text position={[0, 0.35, 0.05]} fontSize={0.24} color="#1e3a8a" anchorX="center" anchorY="middle" textAlign="center">
          SEKRETARIAT OSIS & MPK • PROGRAM KERJA
        </Text>
        <Text position={[0, -0.1, 0.05]} fontSize={0.14} color="#334155" anchorX="center" anchorY="middle" textAlign="center">
          LDKS • Classmeeting • Bakti Sosial • Peringatan Hari Besar Islam
        </Text>
      </group>

      {/* Flag Poles (Merah Putih & Bendera OSIS) flanking Front Board */}
      {[
        { x: -3.8, col: '#dc2626' },
        { x: 3.8, col: '#eab308' },
      ].map((f, i) => (
        <group key={`osis_flag_${i}`} position={[f.x, 0, -HALF_D + 0.7]}>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.25, 0.3, 0.24, 10]} />
            <meshStandardMaterial color="#d97706" metalness={0.8} />
          </mesh>
          <mesh position={[0, 1.4, 0]}>
            <cylinderGeometry args={[0.03, 0.035, 2.6, 8]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} />
          </mesh>
          <mesh position={[0.45, 2.2, 0]}>
            <boxGeometry args={[0.9, 0.65, 0.03]} />
            <meshStandardMaterial color={f.col} roughness={0.8} />
          </mesh>
        </group>
      ))}

      {/* Large OSIS Rapat Meeting Table & 6 Conference Chairs (safe side) */}
      <group position={[safeTableX, 0, 1.0]}>
        <mesh position={[0, 0.75, 0]}>
          <boxGeometry args={[2.2, 0.08, 4.2]} />
          <meshStandardMaterial color="#78350f" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.36, -1.2]}>
          <boxGeometry args={[1.0, 0.72, 0.4]} />
          <meshStandardMaterial color="#451a03" />
        </mesh>
        <mesh position={[0, 0.36, 1.2]}>
          <boxGeometry args={[1.0, 0.72, 0.4]} />
          <meshStandardMaterial color="#451a03" />
        </mesh>
        {/* Meeting Agendas / Folders on table */}
        {[-1.2, 0, 1.2].map((pz, idx) => (
          <mesh key={`folder_${idx}`} position={[-0.4, 0.8, pz]}>
            <boxGeometry args={[0.35, 0.03, 0.26]} />
            <meshStandardMaterial color={idx % 2 === 0 ? '#0284c7' : '#facc15'} />
          </mesh>
        ))}
        {/* Conference chairs */}
        {[-1.3, 0, 1.3].map((cz) => (
          <React.Fragment key={`mc_${cz}`}>
            <SimpleChair position={[-1.4, 0, cz]} rotationY={Math.PI / 2} seatColor="#1e3a8a" />
            <SimpleChair position={[1.4, 0, cz]} rotationY={-Math.PI / 2} seatColor="#1e3a8a" />
          </React.Fragment>
        ))}
      </group>

      {/* Trophy Display Cabinet & Secretariat Desk */}
      <group position={[safeTableX > 0 ? -3.4 : 3.4, 0, -HALF_D + 1.2]}>
        <mesh position={[0, 1.2, 0]}>
          <boxGeometry args={[1.8, 2.4, 0.65]} />
          <meshStandardMaterial color="#1e293b" metalness={0.6} />
        </mesh>
        {[-0.5, 0, 0.5].map((tx, ti) => (
          <mesh key={`osis_trp_${ti}`} position={[tx, 1.55, 0.1]}>
            <cylinderGeometry args={[0.1, 0.06, 0.4, 10]} />
            <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.2} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

export const RoomInterior: React.FC<RoomInteriorProps> = (props) => {
  switch (props.roomType) {
    case 'library':
      return <LibraryInterior {...props} />;
    case 'computer_lab':
      return <ComputerLabInterior {...props} isDesignVariant={false} />;
    case 'design_lab':
      return <ComputerLabInterior {...props} isDesignVariant={true} />;
    case 'network_lab':
      return <NetworkServerLabInterior {...props} isServerFocus={false} />;
    case 'server_lab':
      return <NetworkServerLabInterior {...props} isServerFocus={true} />;
    case 'multimedia_lab':
      return <MultimediaStudioInterior {...props} />;
    case 'pai_room':
      return <PaiCharacterRoomInterior {...props} />;
    case 'audiovisual':
      return <AudioVisualInterior {...props} />;
    case 'counseling':
      return <CounselingRoomInterior {...props} />;
    case 'osis':
      return <OsisRoomInterior {...props} />;
    case 'classroom':
    default:
      return <ClassroomInterior {...props} />;
  }
};
