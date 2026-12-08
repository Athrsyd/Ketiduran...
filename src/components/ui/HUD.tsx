/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState, useEffect } from 'react';
import { useGameStore } from '../../store/gameStore';
import { requestGameFullscreen, exitGameFullscreen } from '../../utils/fullscreen';
import { getMasterKeySpawn } from '../../data/floor1Spawns';
import { getFloorClassroomGuides } from '../../data/classroomGuides';
import { getRelativeDirectionGuide } from '../../utils/gameLogic';
import { sound, MIN_BRIGHTNESS, MAX_BRIGHTNESS } from '../../services/soundEngine';
import {
  Key,
  Flashlight,
  Volume2,
  VolumeX,
  Music,
  Users,
  DoorOpen,
  ShieldAlert,
  Maximize,
  Minimize,
  Gauge,
  Lightbulb,
  AlertTriangle,
  Zap,
  Radio,
  Compass,
  Sun,
  X,
  SlidersHorizontal,
} from 'lucide-react';

export const HUD: React.FC = () => {
  const isMapViewer = useGameStore((s) => s.isMapViewer);
  const currentFloor = useGameStore((s) => s.currentFloor);
  const toggleHint = useGameStore((s) => s.toggleHint);
  const graphicsQuality = useGameStore((s) => s.graphicsQuality);
  const toggleGraphicsQuality = useGameStore((s) => s.toggleGraphicsQuality);
  const brightness = useGameStore((s) => s.brightness);
  const setBrightness = useGameStore((s) => s.setBrightness);
  const musicVolume = useGameStore((s) => s.musicVolume);
  const setMusicVolume = useGameStore((s) => s.setMusicVolume);
  const sfxVolume = useGameStore((s) => s.sfxVolume);
  const setSfxVolume = useGameStore((s) => s.setSfxVolume);
  const isSettingsOpen = useGameStore((s) => s.isSettingsOpen);
  const activeSettingsTab = useGameStore((s) => s.activeSettingsTab);
  const openSettings = useGameStore((s) => s.openSettings);
  const closeSettings = useGameStore((s) => s.closeSettings);
  const floorDeskQuestions = useGameStore((s) => s.floorDeskQuestions);
  const solvedQuestionIds = useGameStore((s) => s.solvedQuestionIds);
  const myPosition = useGameStore((s) => s.myPosition);
  const myYaw = useGameStore((s) => s.myYaw);
  const hasStairKey = useGameStore((s) => s.hasStairKey);
  const isGateUnlocked = useGameStore((s) => s.isGateUnlocked);
  const hasMasterKey = useGameStore((s) => s.hasMasterKey);
  const masterKeySpawnIndex = useGameStore((s) => s.masterKeySpawnIndex);
  const maxPlayers = useGameStore((s) => s.maxPlayers);
  const isExitGateUnlocked = useGameStore((s) => s.isExitGateUnlocked);
  const isStunned = useGameStore((s) => s.isStunned);
  const topRightToast = useGameStore((s) => s.topRightToast);
  const clearTopRightToast = useGameStore((s) => s.clearTopRightToast);
  const nearbyInteractable = useGameStore((s) => s.nearbyInteractable);
  const flashlightOn = useGameStore((s) => s.flashlightOn);
  const toggleFlashlight = useGameStore((s) => s.toggleFlashlight);
  const isMuted = useGameStore((s) => s.isMuted);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const myName = useGameStore((s) => s.myName);
  const myColor = useGameStore((s) => s.myColor);
  const myIsInGatheringZone = useGameStore((s) => s.myIsInGatheringZone);
  const teammates = useGameStore((s) => s.teammates);
  const roomCode = useGameStore((s) => s.roomCode);
  const robotState = useGameStore((s) => s.robotState);

  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Auto-dismiss top-right toast notification
  useEffect(() => {
    if (!topRightToast) return;
    const timer = setTimeout(() => {
      clearTopRightToast();
    }, 3800);
    return () => clearTimeout(timer);
  }, [topRightToast, clearTopRightToast]);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(
        Boolean(
          document.fullscreenElement ||
            (document as any).webkitFullscreenElement ||
            (document as any).mozFullScreenElement ||
            (document as any).msFullscreenElement
        )
      );
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, []);

  const handleToggleFullscreen = () => {
    if (isFullscreen) {
      exitGameFullscreen();
    } else {
      requestGameFullscreen();
    }
  };

  // Active 5 question IDs on current floor
  const floorDeskIds = useMemo(() => {
    return floorDeskQuestions[currentFloor] || [];
  }, [currentFloor, floorDeskQuestions]);

  const solvedOnFloor = floorDeskIds.filter((qId) =>
    solvedQuestionIds.includes(qId)
  ).length;

  // Nearest unsolved classroom compass guide for Floors 4, 3, 2
  const nearestUnsolvedGuide = useMemo(() => {
    if (currentFloor <= 1 || solvedOnFloor >= 5) return null;
    const guides = getFloorClassroomGuides(currentFloor, maxPlayers > 1);
    let best: {
      name: string;
      side: string;
      distance: number;
      directionLabel: string;
      arrow: string;
    } | null = null;

    for (let i = 0; i < guides.length; i++) {
      const qId = floorDeskIds[i];
      if (qId && solvedQuestionIds.includes(qId)) continue;
      const g = guides[i];
      const rel = getRelativeDirectionGuide(myPosition, myYaw, g.deskPosition);
      if (!best || rel.distance < best.distance) {
        best = {
          name: g.name,
          side: g.side,
          distance: rel.distance,
          directionLabel: rel.directionLabel,
          arrow: rel.arrow,
        };
      }
    }
    return best;
  }, [currentFloor, solvedOnFloor, floorDeskIds, solvedQuestionIds, maxPlayers, myPosition, myYaw]);

  // Gathering Zone status
  const teammatesOnFloor = Object.values(teammates).filter((tm) => tm.currentFloor === currentFloor);
  const totalActivePlayers = teammatesOnFloor.length + 1;
  const playersInZoneCount = (myIsInGatheringZone ? 1 : 0) +
    teammatesOnFloor.filter((tm) => tm.isInGatheringZone).length;

  const showGatheringIndicator =
    !isMapViewer &&
    ((currentFloor > 1 && isGateUnlocked) ||
      (currentFloor === 1 && isExitGateUnlocked));

  // If map viewer is active, don't show the standard HUD to prevent clutter
  if (isMapViewer) {
    return (
      <div className="absolute inset-0 pointer-events-none select-none z-30 flex flex-col justify-between p-3 sm:p-5">
        {/* Center Crosshair */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-3.5 h-3.5 rounded-full border-2 border-white/60 bg-white/20" />
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 pointer-events-none select-none z-40 flex flex-col justify-between p-3 sm:p-5">
      {/* Top Bar */}
      <div className="flex items-start justify-between w-full">
        {/* Left: Floor & Objective Badge */}
        <div className="space-y-1.5 pointer-events-auto">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-700/80 text-xs sm:text-sm font-bold text-white shadow-lg flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              {currentFloor > 1 ? `Lantai ${currentFloor}` : 'Lantai 1 & Halaman Luas'}
            </span>

            <span className="px-2.5 py-1 rounded-lg bg-slate-900/80 border border-slate-800 text-[11px] sm:text-xs font-semibold text-slate-300">
              Room: {roomCode}
            </span>
          </div>

          <div className="p-2 sm:p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80 backdrop-blur-xs text-xs sm:text-sm max-w-xs shadow-lg">
            {currentFloor > 1 ? (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-slate-300">
                  <span className="font-medium">Soal PAI Lantai {currentFloor}:</span>
                  <span className="font-bold text-emerald-400">
                    {solvedOnFloor} / 5
                  </span>
                </div>
                {/* Progress bar */}
                <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${(solvedOnFloor / 5) * 100}%` }}
                  />
                </div>
                <div className="text-[11px] text-slate-400 pt-0.5 space-y-1.5">
                  {solvedOnFloor < 5 ? (
                    <>
                      <div>Cari pintu kelas dengan <b className="text-amber-300">plang emas "ADA SOAL"</b>.</div>
                      {nearestUnsolvedGuide && (
                        <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-200 font-semibold text-[10.5px] sm:text-[11px]">
                          <Compass size={13} className="text-amber-400 shrink-0" />
                          <span className="truncate">
                            Terdekat: <b className="text-white">{nearestUnsolvedGuide.name}</b> ({nearestUnsolvedGuide.distance}m • {nearestUnsolvedGuide.arrow} {nearestUnsolvedGuide.directionLabel})
                          </span>
                        </div>
                      )}
                    </>
                  ) : !hasStairKey && !isGateUnlocked ? (
                    <span className="text-amber-400 font-semibold animate-pulse">
                      ★ Kunci tangga muncul di koridor tengah! Ambil kuncinya.
                    </span>
                  ) : !isGateUnlocked ? (
                    <span className="text-amber-300 font-semibold">
                      Gunakan kunci untuk membuka pintu gerbang tangga di ujung koridor.
                    </span>
                  ) : (
                    <span className="text-emerald-400 font-semibold">
                      Gerbang terbuka! Masuk ke Zona Hijau Tangga.
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-1 text-slate-200">
                <div className="flex items-center gap-1.5 text-rose-400 font-bold text-xs uppercase tracking-wider">
                  <ShieldAlert size={14} />
                  <span>Tahap Akhir (Halaman 96m x 96m)</span>
                </div>
                <div className="text-[11px] sm:text-xs text-slate-300 leading-snug">
                  {!hasMasterKey ? (
                    `Cari Kunci Gerbang Utama di ${getMasterKeySpawn(masterKeySpawnIndex, maxPlayers > 1).name} halaman sekolah.`
                  ) : !isExitGateUnlocked ? (
                    <span className="text-amber-300 font-semibold">
                      Bawa Kunci ke Gerbang Utama Sekolah di ujung halaman!
                    </span>
                  ) : (
                    <span className="text-emerald-400 font-semibold">
                      Gerbang Utama terbuka! Kumpul di gerbang untuk lolos!
                    </span>
                  )}
                </div>
                {/* Robot Status Display */}
                {robotState.isRecharging ? (
                  <div className="text-[11px] font-bold text-amber-300 animate-pulse flex items-center gap-1.5 bg-amber-500/20 px-2.5 py-1 rounded-xl border border-amber-400/40">
                    <Zap size={14} className="text-amber-400 shrink-0" />
                    <span>⚡ ROBOT MENGISI DAYA ({robotState.rechargeSecondsLeft ?? 3}s) • AMAN TOLONG TEMAN!</span>
                  </div>
                ) : robotState.isChasing ? (
                  <div className="text-[11px] font-bold text-rose-400 animate-pulse flex items-center gap-1.5 bg-rose-500/20 px-2.5 py-1 rounded-xl border border-rose-400/40">
                    <ShieldAlert size={14} className="text-rose-400 shrink-0" />
                    <span>⚠ WASPADA: ROBOT PENGAWAS MENGEJAR!</span>
                  </div>
                ) : (
                  <div className="text-[10px] text-sky-300/80 flex items-center gap-1.5 bg-slate-900/40 px-2 py-0.5 rounded-lg border border-slate-700/40">
                    <Radio size={12} className="text-sky-400 shrink-0" />
                    <span>Status Robot: Patroli Keliling Halaman</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Key Status & High-Contrast Quick Controls */}
        <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 pointer-events-auto relative z-40 touch-manipulation max-w-[60vw] sm:max-w-none">
          {/* Mission Objective Hint Button */}
          <button
            onClick={toggleHint}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border-2 border-amber-400 bg-amber-950/95 hover:bg-amber-900 text-amber-200 font-bold text-xs shadow-[0_4px_14px_rgba(0,0,0,0.85)] transition active:scale-95 cursor-pointer touch-manipulation"
            title="Buka Petunjuk Misi (H)"
          >
            <Lightbulb size={16} className="text-amber-300 fill-amber-300/30 shrink-0" />
            <span>Petunjuk</span>
            <span className="hidden sm:inline-block px-1 py-0.2 rounded bg-amber-500/30 border border-amber-400/40 text-[10px] font-mono">
              H
            </span>
          </button>

          {/* Key Inventory Pill */}
          <div
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border-2 text-xs font-bold shadow-[0_4px_14px_rgba(0,0,0,0.85)] ${
              (currentFloor > 1 && (hasStairKey || isGateUnlocked)) ||
              (currentFloor === 1 && (hasMasterKey || isExitGateUnlocked))
                ? 'bg-amber-950/95 border-amber-400 text-amber-200'
                : 'bg-slate-950/95 border-slate-500 text-slate-200'
            }`}
          >
            <Key size={16} className={hasStairKey || hasMasterKey ? 'text-amber-300 animate-bounce shrink-0' : 'text-slate-300 shrink-0'} />
            <span>
              {currentFloor > 1
                ? hasStairKey || isGateUnlocked
                  ? 'Kunci Tangga'
                  : 'Belum Ada Kunci'
                : hasMasterKey || isExitGateUnlocked
                ? 'Kunci Gerbang'
                : 'Cari Kunci'}
            </span>
          </div>

          {/* Flashlight Button */}
          <button
            onClick={toggleFlashlight}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl border-2 font-bold text-xs transition shadow-[0_4px_14px_rgba(0,0,0,0.85)] cursor-pointer touch-manipulation active:scale-95 ${
              flashlightOn
                ? 'bg-sky-500 border-white text-slate-950 shadow-sky-500/40'
                : 'bg-slate-950/95 border-slate-400 text-slate-200 hover:border-white hover:text-white'
            }`}
            title="Nyalakan / Matikan Senter (F)"
          >
            <Flashlight size={16} className="shrink-0" />
            <span className="hidden md:inline">Senter</span>
          </button>

          {/* Brightness Adjustment Button (Opens Kecerahan & Audio Slider Panel) */}
          <button
            onClick={() => openSettings('brightness')}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl border-2 font-bold text-xs transition shadow-[0_4px_14px_rgba(0,0,0,0.85)] cursor-pointer touch-manipulation active:scale-95 ${
              isSettingsOpen && activeSettingsTab === 'brightness'
                ? 'bg-amber-400 border-white text-slate-950'
                : 'bg-slate-950/95 border-amber-400 text-amber-200 hover:bg-slate-900'
            }`}
            title="Atur Kecerahan Layar Game"
          >
            <Sun size={16} className="shrink-0" />
            <span className="text-[11px] font-mono">{Math.round(brightness * 100)}%</span>
          </button>

          {/* Audio (Music & SFX) Adjustment Button (Opens Kecerahan & Audio Slider Panel) */}
          <button
            onClick={() => openSettings('audio')}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl border-2 font-bold text-xs transition shadow-[0_4px_14px_rgba(0,0,0,0.85)] cursor-pointer touch-manipulation active:scale-95 ${
              isSettingsOpen && activeSettingsTab === 'audio'
                ? 'bg-emerald-400 border-white text-slate-950'
                : isMuted || (musicVolume === 0 && sfxVolume === 0)
                ? 'bg-rose-950/95 border-rose-400 text-rose-200'
                : 'bg-slate-950/95 border-emerald-400 text-emerald-200 hover:bg-slate-900'
            }`}
            title="Atur Volume Musik & Sound Efek"
          >
            {isMuted || (musicVolume === 0 && sfxVolume === 0) ? (
              <VolumeX size={16} className="shrink-0" />
            ) : (
              <Volume2 size={16} className="shrink-0" />
            )}
            <span className="hidden sm:inline text-[11px]">Audio</span>
          </button>

          {/* Graphics Quality Toggle Button */}
          <button
            onClick={toggleGraphicsQuality}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl border-2 font-bold text-xs transition shadow-[0_4px_14px_rgba(0,0,0,0.85)] cursor-pointer touch-manipulation active:scale-95 ${
              graphicsQuality === 'mobile'
                ? 'bg-slate-950/95 border-emerald-400 text-emerald-300 hover:bg-slate-900'
                : 'bg-slate-950/95 border-sky-400 text-sky-300 hover:bg-slate-900'
            }`}
            title={graphicsQuality === 'mobile' ? 'Mode Performa HP (60 FPS)' : 'Mode Grafis Tinggi (PC)'}
          >
            <Gauge size={16} className="shrink-0" />
            <span className="text-[10px] font-mono uppercase">
              {graphicsQuality === 'mobile' ? 'HP' : 'PC'}
            </span>
          </button>

          {/* Fullscreen Button */}
          <button
            onClick={handleToggleFullscreen}
            className="hidden sm:flex items-center gap-1 p-2 rounded-xl border-2 bg-slate-950/95 border-slate-400 text-white hover:border-white transition shadow-[0_4px_14px_rgba(0,0,0,0.85)] cursor-pointer touch-manipulation active:scale-95"
            title={isFullscreen ? 'Keluar Fullscreen' : 'Layar Penuh (Fullscreen)'}
          >
            {isFullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
          </button>
        </div>
      </div>

      {/* Floating Quick Settings Panel (Brightness, Music Volume, SFX Volume) */}
      {isSettingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center sm:items-start justify-center sm:justify-end p-2.5 sm:pt-20 sm:pr-5 bg-black/55 backdrop-blur-[2px] pointer-events-auto animate-in fade-in duration-150"
          onClick={closeSettings}
          onTouchStart={(e) => e.stopPropagation()}
        >
          <div
            className="w-full max-w-xs sm:max-w-sm max-h-[92vh] overflow-y-auto bg-slate-950/95 border-2 border-slate-500 rounded-2xl shadow-[0_12px_40px_rgba(0,0,0,0.9)] p-3.5 sm:p-4 space-y-3 text-white"
            onClick={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2 font-black text-sm text-white">
                <SlidersHorizontal size={16} className="text-sky-400" />
                <span>Pengaturan Kecerahan & Suara</span>
              </div>
              <button
                onClick={closeSettings}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 cursor-pointer transition"
                title="Tutup Pengaturan"
              >
                <X size={16} />
              </button>
            </div>

            {/* 1. Brightness Control */}
            <div
              className={`p-3 rounded-xl border space-y-2 transition ${
                activeSettingsTab === 'brightness'
                  ? 'bg-amber-950/35 border-amber-400/70'
                  : 'bg-slate-900/90 border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="flex items-center gap-1.5 text-amber-300">
                  <Sun size={15} />
                  <span>Kecerahan Layar</span>
                </span>
                <span className="font-mono px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-amber-200">
                  {Math.round(brightness * 100)}%
                </span>
              </div>

              <input
                type="range"
                min={MIN_BRIGHTNESS}
                max={MAX_BRIGHTNESS}
                step={0.05}
                value={brightness}
                onChange={(e) => setBrightness(parseFloat(e.target.value))}
                className="w-full h-2.5 bg-slate-800 rounded-lg accent-amber-400 cursor-pointer touch-pan-x"
              />

              <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                {[
                  { label: 'Horor Gelap', val: 0.72 },
                  { label: 'Seimbang', val: 1.0 },
                  { label: 'Terang', val: 1.45 },
                ].map((preset) => {
                  const isActive = Math.abs(brightness - preset.val) < 0.08;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        sound.playInteract();
                        setBrightness(preset.val);
                      }}
                      className={`py-1 px-1.5 rounded-lg text-[10.5px] font-bold border transition cursor-pointer ${
                        isActive
                          ? 'bg-amber-400 border-white text-slate-950'
                          : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-amber-400/60'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Music (Backsound) Volume Control */}
            <div
              className={`p-3 rounded-xl border space-y-2 transition ${
                activeSettingsTab === 'audio'
                  ? 'bg-emerald-950/30 border-emerald-400/60'
                  : 'bg-slate-900/90 border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="flex items-center gap-1.5 text-sky-300">
                  <Music size={15} />
                  <span>Musik Latar (Backsound)</span>
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-sky-200">
                    {isMuted ? 'MUTE' : `${Math.round(musicVolume * 100)}%`}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (isMuted) toggleSound();
                      setMusicVolume(musicVolume > 0 ? 0 : 0.45);
                    }}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                      musicVolume > 0 && !isMuted
                        ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                        : 'bg-rose-500/20 border-rose-400 text-rose-200'
                    }`}
                  >
                    {musicVolume > 0 && !isMuted ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>

              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : musicVolume}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (isMuted && v > 0) toggleSound();
                  setMusicVolume(v);
                }}
                className="w-full h-2.5 bg-slate-800 rounded-lg accent-sky-400 cursor-pointer touch-pan-x"
              />

              {/* 3. Sound Effects (SFX) Volume Control */}
              <div className="pt-2 border-t border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="flex items-center gap-1.5 text-emerald-300">
                    <Volume2 size={15} />
                    <span>Sound Efek (SFX)</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-emerald-200">
                      {isMuted ? 'MUTE' : `${Math.round(sfxVolume * 100)}%`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (isMuted) toggleSound();
                        setSfxVolume(sfxVolume > 0 ? 0 : 0.75);
                      }}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                        sfxVolume > 0 && !isMuted
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                          : 'bg-rose-500/20 border-rose-400 text-rose-200'
                      }`}
                    >
                      {sfxVolume > 0 && !isMuted ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>

                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : sfxVolume}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (isMuted && v > 0) toggleSound();
                    setSfxVolume(v);
                  }}
                  onMouseUp={() => sound.playInteract()}
                  onTouchEnd={() => sound.playInteract()}
                  className="w-full h-2.5 bg-slate-800 rounded-lg accent-emerald-400 cursor-pointer touch-pan-x"
                />
              </div>
            </div>

            {/* Footer Quick Actions */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={toggleSound}
                className={`flex-1 py-2 px-3 rounded-xl border-2 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                  isMuted
                    ? 'bg-rose-600 border-rose-300 text-white'
                    : 'bg-slate-900 border-slate-600 text-slate-200 hover:border-slate-400'
                }`}
              >
                {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                <span>{isMuted ? 'Nyalakan Semua Suara' : 'Bisukan Semua'}</span>
              </button>

              <button
                type="button"
                onClick={closeSettings}
                className="flex-1 py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-2 border-emerald-300 text-slate-950 font-black text-xs cursor-pointer transition"
              >
                Simpan & Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Middle Banner: MANDATORY GATHERING ZONE INDICATOR */}
      {showGatheringIndicator && (
        <div className="mx-auto my-2 pointer-events-auto animate-in slide-in-from-top duration-300">
          <div
            className={`px-4 py-2.5 rounded-2xl border shadow-2xl flex items-center gap-3 backdrop-blur-md ${
              playersInZoneCount >= totalActivePlayers
                ? 'bg-emerald-950/90 border-emerald-400 text-emerald-200'
                : 'bg-amber-950/90 border-amber-500 text-amber-200'
            }`}
          >
            <DoorOpen size={20} className={playersInZoneCount >= totalActivePlayers ? 'text-emerald-400' : 'text-amber-400'} />
            <div className="text-xs sm:text-sm font-bold">
              {playersInZoneCount >= totalActivePlayers ? (
                <span>Semua siswa telah berkumpul! Berpindah lantai...</span>
              ) : (
                <span>
                  Menunggu teman di pintu tangga ({playersInZoneCount}/{totalActivePlayers} pemain)...
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Center Screen: Baldi's Basics Crosshair with Proximity prompt */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="relative flex flex-col items-center">
          {/* Crosshair Dot & Ring */}
          <div
            className={`w-3.5 h-3.5 rounded-full border-2 transition-all duration-150 ${
              nearbyInteractable
                ? 'scale-150 border-amber-400 bg-amber-400/40 shadow-lg shadow-amber-400/50'
                : 'border-white/60 bg-white/20'
            }`}
          />

          {/* Desktop Interaction Prompt */}
          {nearbyInteractable && (
            <div className="hidden sm:flex mt-4 px-3 py-1.5 rounded-xl bg-slate-950/90 border border-amber-500/40 text-amber-300 text-xs font-bold shadow-xl items-center gap-1.5 animate-in fade-in">
              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/30 text-[10px]">
                E / KLIK
              </span>
              <span>{nearbyInteractable.label}</span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Bar: Teammates / Player Name List (Centered horizontally to prevent overlap with bottom-left analog joystick) */}
      <div className="absolute bottom-2 sm:bottom-3 left-1/2 -translate-x-1/2 pointer-events-auto z-40 max-w-[85vw] overflow-x-auto">
        <div className="flex items-center gap-1.5 p-1.5 rounded-xl bg-slate-950/85 border border-slate-800/80 shadow-2xl backdrop-blur-md text-[11px] sm:text-xs whitespace-nowrap">
          <Users size={14} className="text-slate-400 ml-1 shrink-0" />
          {/* Self */}
          <span
            className="px-2 py-0.5 rounded-md font-semibold text-slate-200 flex items-center gap-1 shrink-0"
            style={{ borderLeft: `3px solid ${myColor}` }}
          >
            <span>{myName} (Kamu)</span>
            {myIsInGatheringZone && <span className="text-[10px] text-emerald-400">★</span>}
          </span>

          {/* Others */}
          {Object.values(teammates).map((tm) => (
            <span
              key={tm.id}
              className={`px-2 py-0.5 rounded-md font-medium flex items-center gap-1 shrink-0 ${
                tm.isStunned ? 'bg-rose-950/80 text-rose-300 animate-pulse' : 'text-slate-300'
              }`}
              style={{ borderLeft: `3px solid ${tm.isStunned ? '#ef4444' : (tm.color || '#f43f5e')}` }}
            >
              <span>{tm.name}</span>
              {tm.isStunned && <span className="text-[10px] text-amber-300 font-bold">⚡ STUN</span>}
              {tm.isInGatheringZone && <span className="text-[10px] text-emerald-400">★</span>}
            </span>
          ))}
        </div>
      </div>

      {/* Top-Right Notification Toast (e.g. Cannot escape while teammates are stunned) */}
      {topRightToast && (
        <div className="fixed top-4 right-4 z-50 animate-in fade-in slide-in-from-top-3 duration-200 pointer-events-auto">
          <div className="flex items-center gap-2.5 px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-2xl bg-rose-950/95 border-2 border-rose-500 shadow-2xl shadow-rose-950/80 text-white max-w-xs sm:max-w-sm backdrop-blur-md">
            <AlertTriangle size={18} className="text-amber-400 shrink-0 animate-bounce" />
            <span className="text-xs font-bold leading-snug">{topRightToast.message}</span>
          </div>
        </div>
      )}

      {/* Local Player Stunned Overlay Banner */}
      {isStunned && (
        <div className="fixed inset-x-0 bottom-24 sm:bottom-28 z-40 flex justify-center pointer-events-none px-4 animate-in fade-in zoom-in duration-200">
          <div className="flex items-center gap-2 px-4 py-2 sm:px-5 sm:py-2.5 rounded-2xl bg-rose-950/95 border-2 border-rose-500 shadow-2xl text-white animate-pulse">
            <Zap size={18} className="text-amber-400 shrink-0" />
            <span className="text-xs sm:text-sm font-black font-mono tracking-wide">
              KAMU TER-STUN! Tunggu temanmu datang menolong...
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
