/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SchoolFloor } from './SchoolFloor';
import { PlayerController } from './PlayerController';
import { useGameStore } from '../../store/gameStore';

const ExposureController: React.FC<{ brightness: number }> = ({ brightness }) => {
  const { gl } = useThree();
  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    // Balanced horror-twilight exposure at default 1.0 (~1.06), smoothly adjustable via slider
    gl.toneMappingExposure = 0.78 + brightness * 0.28;
  }, [gl, brightness]);
  return null;
};

export const GameCanvas: React.FC = () => {
  const currentFloor = useGameStore((s) => s.currentFloor);
  const graphicsQuality = useGameStore((s) => s.graphicsQuality);
  const brightness = useGameStore((s) => s.brightness);
  const status = useGameStore((s) => s.status);
  const isMobile = graphicsQuality === 'mobile';
  const isCutscene = status === 'cutscene';
  const fogNearFactor = 0.7 + 0.3 * brightness;

  return (
    <div
      className="absolute inset-0 w-full h-full bg-slate-950 overflow-hidden select-none"
      style={{
        visibility: isCutscene ? 'hidden' : 'visible',
        pointerEvents: isCutscene ? 'none' : 'auto',
      }}
    >
      <Canvas
        frameloop={isCutscene ? 'never' : 'always'}
        shadows={!isMobile}
        dpr={isMobile ? 0.65 : [1, 1.25]}
        camera={{ position: [0, 1.6, 10], fov: 75, near: 0.1, far: isMobile ? 64 : 120 }}
        gl={{
          antialias: !isMobile,
          alpha: false,
          powerPreference: 'high-performance',
          precision: isMobile ? 'mediump' : 'highp',
          stencil: false,
          depth: true,
        }}
      >
        <ExposureController brightness={brightness} />

        {/* Balanced Night School Atmosphere (Moody horror without pitch black) */}
        <color attach="background" args={[currentFloor === 1 ? '#060c18' : '#080e1b']} />
        <fog
          attach="fog"
          args={[
            currentFloor === 1 ? '#060c18' : '#080e1b',
            (currentFloor === 1 ? 13 : 9) * fogNearFactor,
            isMobile ? (currentFloor === 1 ? 62 : 48) : (currentFloor === 1 ? 96 : 78),
          ]}
        />

        {/* Adjustable Global Ambient & Hemisphere Lighting */}
        <ambientLight intensity={(currentFloor === 1 ? 0.56 : 0.44) * brightness} />
        <hemisphereLight
          color="#bae6fd"
          groundColor={currentFloor === 1 ? '#1e5429' : '#0f172a'}
          intensity={(currentFloor === 1 ? 0.76 : 0.52) * brightness}
        />

        {/* Directional Moonlight */}
        <directionalLight
          position={currentFloor === 1 ? [24, 40, -10] : [0, 3.7, 0]}
          intensity={(currentFloor === 1 ? 0.65 : 0.24) * brightness}
          color="#93c5fd"
          castShadow={!isMobile && currentFloor === 1}
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-bias={-0.0001}
        />

        <Suspense fallback={null}>
          <SchoolFloor />
          <PlayerController />
        </Suspense>
      </Canvas>
    </div>
  );
};
