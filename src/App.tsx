import React, { useEffect, useRef, useState } from 'react';
import {
  RotateCcw,
  Volume2,
  VolumeX,
  ArrowRight,
  Check,
  ZoomIn,
  ZoomOut,
  Hand,
} from 'lucide-react';
import { SkincareGameEngine } from './game/gameEngine';
import { audioEngine } from './game/audio';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from './game/pimpleGenerator';
import { HudSnapshot, Stage1ToolId, Stage2ToolId } from './game/types';
import { Stage1ToolIcon, Stage2ToolIcon } from './components/ToolIcons';

interface ToolOption<T extends string> {
  id: T;
  label: string;
  shortDesc: string;
}

const STAGE_1_TOOLS: ToolOption<Stage1ToolId>[] = [
  { id: 'finger', label: 'Finger Squeeze', shortDesc: 'Pinch & pop' },
  { id: 'loop', label: 'Loop Extractor', shortDesc: 'Press & glide' },
  { id: 'lancet', label: 'Lancet & Tweezers', shortDesc: 'Tap & pluck' },
  { id: 'vacuum', label: 'Pore Vacuum', shortDesc: 'Hold & suction' },
  { id: 'patch', label: 'Pimple Patch', shortDesc: 'Stick & peel' },
  { id: 'tissue', label: 'Tissue & Wipe', shortDesc: 'Dab residue' },
];

const STAGE_2_TOOLS: ToolOption<Stage2ToolId>[] = [
  { id: 'lotion', label: 'Calming Lotion', shortDesc: 'Dab cream drops' },
  { id: 'spatula', label: 'Silicone Spatula', shortDesc: 'Blend evenly' },
  { id: 'roller', label: 'Jade Roller', shortDesc: 'Cool & soothe' },
];

const INITIAL_HUD: HudSnapshot = {
  stage: 'STAGE_1_EXTRACT',
  removedCount: 0,
  remainingCount: 50,
  unwipedCount: 0,
  stage1Complete: false,
  soothedPercent: 0,
  stage2Complete: false,
  lotionCoveredPercent: 0,
  activeStage1Tool: 'finger',
  activeStage2Tool: 'lotion',
  hintText: 'Pinch or drag across pimples to pop them',
  zoom: 1,
  panMode: false,
};

export default function App() {
  const stageRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SkincareGameEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [muted, setMuted] = useState(false);
  const [canvasSize, setCanvasSize] = useState<{ w: number; h: number }>({
    w: CANVAS_WIDTH,
    h: CANVAS_HEIGHT,
  });

  useEffect(() => {
    const container = stageRef.current;
    if (!container) return;

    const updateSize = () => {
      const cw = container.clientWidth;
      const ch = container.clientHeight;
      if (cw <= 0 || ch <= 0) return;
      const ratio = CANVAS_WIDTH / CANVAS_HEIGHT;
      let w = cw;
      let h = w / ratio;
      if (h > ch) {
        h = ch;
        w = h * ratio;
      }
      setCanvasSize({ w: Math.floor(w), h: Math.floor(h) });
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new SkincareGameEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    engine.start();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    audioEngine.setMuted(next);
    if (!next) {
      audioEngine.unlock();
      audioEngine.playUiClick();
    }
  };

  const handleReset = () => {
    audioEngine.unlock();
    audioEngine.playUiClick();
    engineRef.current?.resetSession();
  };

  const stage1ProgressPct = Math.round((hud.removedCount / 50) * 100);
  const needsWipeReminder =
    hud.stage === 'STAGE_1_EXTRACT' &&
    hud.remainingCount === 0 &&
    hud.unwipedCount > 0;

  return (
    <div className="min-h-[100dvh] w-full bg-[#F5EFE9] flex items-center justify-center p-2 sm:p-4 select-none">
      {/* Centered Mobile-Friendly Game Frame */}
      <main className="w-full max-w-[440px] h-[calc(100dvh-16px)] sm:h-[min(860px,calc(100dvh-32px))] bg-[#FFFDFB] rounded-3xl border border-[#DFD2C7] shadow-[0_18px_48px_rgba(92,62,44,0.10)] flex flex-col overflow-hidden">
        {/* Top HUD */}
        <header className="px-4 pt-3.5 pb-3 border-b border-[#EFE6DD] bg-[#FFFDFB] shrink-0">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="min-w-0">
              <h1 className="font-display text-lg font-semibold tracking-tight text-[#2B211C] leading-tight whitespace-nowrap truncate">
                Dew &amp; Clear
              </h1>
              <p className="text-xs text-[#7D6B60] whitespace-nowrap truncate">
                {hud.stage === 'STAGE_1_EXTRACT' && 'Step 1 · Extraction & Cleanup'}
                {hud.stage === 'STAGE_2_SOOTHE' && 'Step 2 · Soothing Recovery'}
                {hud.stage === 'STAGE_3_RESULT' && 'Treatment Complete'}
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'Unmute ASMR sound' : 'Mute ASMR sound'}
                title={muted ? 'Unmute sound' : 'Mute sound'}
                className="w-10 h-10 rounded-xl border border-[#E7DCD2] bg-[#FAF6F2] hover:bg-[#F3EBE3] text-[#5C4B41] flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4D8B76]"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={handleReset}
                aria-label="Restart new session"
                title="New randomized session"
                className="w-10 h-10 rounded-xl border border-[#E7DCD2] bg-[#FAF6F2] hover:bg-[#F3EBE3] text-[#5C4B41] flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4D8B76]"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Stage 1 Live Counter & Smooth Progress Bar */}
          {hud.stage === 'STAGE_1_EXTRACT' && (
            <div>
              <div className="flex items-baseline justify-between text-sm font-semibold tabular-nums mb-1.5">
                <span className="text-[#2B211C]">
                  Removed: <span className="text-[#C86D5E]">{hud.removedCount}</span> / 50
                </span>
                <span className="text-[#6F5E53]">
                  Remaining: <span className="text-[#2B211C]">{hud.remainingCount}</span>
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#EFE5DC] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#D98474] to-[#5F9A82] transition-[width] duration-200 ease-out"
                  style={{ width: `${stage1ProgressPct}%` }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-[#7D6B60]">
                <span className="truncate">{hud.hintText}</span>
                {hud.unwipedCount > 0 && hud.remainingCount > 0 && (
                  <span className="shrink-0 tabular-nums text-[#8F7B6E]">
                    To wipe: {hud.unwipedCount}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Stage 2 Skin Soothed Meter */}
          {hud.stage === 'STAGE_2_SOOTHE' && (
            <div>
              <div className="flex items-baseline justify-between text-sm font-semibold tabular-nums mb-1.5">
                <span className="text-[#2B211C]">
                  Skin Soothed: <span className="text-[#4D8B76]">{hud.soothedPercent}%</span>
                </span>
                <span className="text-xs font-medium text-[#7D6B60]">
                  Target: 100%
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#E7EFEA] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#86BFA8] to-[#4D8B76] transition-[width] duration-200 ease-out"
                  style={{ width: `${hud.soothedPercent}%` }}
                />
              </div>
              <p className="mt-1.5 text-xs text-[#7D6B60] truncate">{hud.hintText}</p>
            </div>
          )}

          {/* Stage 3 Clean Header Summary */}
          {hud.stage === 'STAGE_3_RESULT' && (
            <div className="flex items-center justify-between text-xs text-[#6F5E53] py-0.5">
              <span>50 / 50 Cleared · 100% Soothed</span>
              <span>Studio Facial Complete</span>
            </div>
          )}
        </header>

        {/* Interactive HTML5 Canvas Area */}
        <section
          ref={stageRef}
          className="relative flex-1 min-h-0 bg-[#E2D0C1] flex items-center justify-center overflow-hidden"
        >
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            style={{ width: `${canvasSize.w}px`, height: `${canvasSize.h}px` }}
            onContextMenu={(e) => e.preventDefault()}
            onWheel={(e) => {
              if (hud.stage === 'STAGE_3_RESULT') return;
              engineRef.current?.handleWheel(e.deltaY, e.clientX, e.clientY);
            }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              engineRef.current?.handlePointerDown(
                e.pointerId,
                e.clientX,
                e.clientY,
                e.pointerType,
                e.button
              );
            }}
            onPointerMove={(e) => {
              engineRef.current?.handlePointerMove(
                e.pointerId,
                e.clientX,
                e.clientY,
                e.pointerType
              );
            }}
            onPointerUp={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
              engineRef.current?.handlePointerUp(e.pointerId, e.pointerType);
            }}
            onPointerCancel={(e) =>
              engineRef.current?.handlePointerUp(e.pointerId, e.pointerType)
            }
            onPointerLeave={() => engineRef.current?.handlePointerLeave()}
            className={`touch-none block ${hud.panMode ? 'cursor-grab active:cursor-grabbing' : 'cursor-none'}`}
          />

          {/* Compact Zoom In / Out & Pan Controls (Stage 1 & Stage 2) */}
          {hud.stage !== 'STAGE_3_RESULT' && (
            <div className="absolute top-2.5 right-2.5 flex items-center gap-1 rounded-xl bg-[#FFFDFB]/90 backdrop-blur-sm border border-[#E5D8CD] p-1 shadow-[0_4px_14px_rgba(88,60,44,0.10)]">
              <button
                type="button"
                onClick={() => engineRef.current?.zoomOut()}
                disabled={hud.zoom <= 1}
                aria-label="Zoom out"
                title="Zoom out"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#4C3D34] hover:bg-[#F3EBE3] disabled:opacity-35 disabled:pointer-events-none transition-colors"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.resetView()}
                aria-label="Reset zoom"
                title="Reset zoom to 1x"
                className="px-1.5 h-8 rounded-lg text-[11px] font-semibold tabular-nums text-[#4C3D34] hover:bg-[#F3EBE3] transition-colors whitespace-nowrap"
              >
                {hud.zoom.toFixed(1)}×
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.zoomIn()}
                disabled={hud.zoom >= 2.75}
                aria-label="Zoom in"
                title="Zoom in"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#4C3D34] hover:bg-[#F3EBE3] disabled:opacity-35 disabled:pointer-events-none transition-colors"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              {hud.zoom > 1.02 && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.togglePanMode()}
                  aria-label="Pan zoomed view"
                  aria-pressed={hud.panMode}
                  title="Drag to move zoomed view"
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                    hud.panMode
                      ? 'bg-[#4D8B76] text-white'
                      : 'text-[#4C3D34] hover:bg-[#F3EBE3]'
                  }`}
                >
                  <Hand className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Stage 1 Complete Action Button (Never auto-advances) */}
          {hud.stage === 'STAGE_1_EXTRACT' && hud.stage1Complete && (
            <div className="absolute inset-x-4 bottom-4 flex justify-center pointer-events-none">
              <button
                type="button"
                onClick={() => engineRef.current?.advanceToStage2()}
                className="pointer-events-auto inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#4D8B76] hover:bg-[#3F7865] active:scale-[0.98] text-white font-semibold text-sm shadow-[0_10px_28px_rgba(45,92,76,0.32)] transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span>Next Step</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Stage 2 Complete Action Button (Never auto-advances) */}
          {hud.stage === 'STAGE_2_SOOTHE' && hud.stage2Complete && (
            <div className="absolute inset-x-4 bottom-4 flex justify-center pointer-events-none">
              <button
                type="button"
                onClick={() => engineRef.current?.finishToResult()}
                className="pointer-events-auto inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-[#4D8B76] hover:bg-[#3F7865] active:scale-[0.98] text-white font-semibold text-sm shadow-[0_10px_28px_rgba(45,92,76,0.32)] transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <Check className="w-4 h-4" />
                <span>Finish</span>
              </button>
            </div>
          )}

          {/* Final Result Badge & New Session Overlay */}
          {hud.stage === 'STAGE_3_RESULT' && (
            <div className="absolute inset-x-4 bottom-4 flex flex-col items-center gap-2.5 pointer-events-none">
              <div className="pointer-events-auto w-full max-w-[340px] rounded-2xl bg-[#FFFDFB]/92 backdrop-blur-md border border-[#E6D9CE] px-5 py-3.5 text-center shadow-[0_14px_34px_rgba(88,60,44,0.16)]">
                <div className="font-display text-lg font-semibold text-[#2B211C] tracking-tight">
                  Clear &amp; Glowing Skin! ✨⭐⭐⭐
                </div>
                <p className="text-xs text-[#6F5E53] mt-0.5 mb-3">
                  Every blemish extracted, cleansed, and deeply calmed.
                </p>
                <button
                  type="button"
                  onClick={handleReset}
                  className="w-full py-2.5 px-5 rounded-xl bg-[#C86D5E] hover:bg-[#B55C4E] active:scale-[0.99] text-white font-semibold text-sm transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D5E]"
                >
                  New Session
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Bottom Toolbar */}
        {hud.stage !== 'STAGE_3_RESULT' && (
          <footer className="px-3 py-2.5 border-t border-[#EFE6DD] bg-[#FFFDFB] shrink-0">
            {hud.stage === 'STAGE_1_EXTRACT' ? (
              <div
                className="grid grid-cols-3 gap-1.5"
                role="radiogroup"
                aria-label="Extraction tools"
              >
                {STAGE_1_TOOLS.map((tool) => {
                  const isActive = hud.activeStage1Tool === tool.id && !hud.panMode;
                  const highlightWipe = needsWipeReminder && tool.id === 'tissue';
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      onClick={() => engineRef.current?.setStage1Tool(tool.id)}
                      className={`min-h-[54px] px-2 py-1.5 rounded-xl border text-left flex items-center gap-2 transition-all focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#4D8B76] ${
                        isActive
                          ? 'bg-[#FDF4F1] border-[#C86D5E] shadow-[0_2px_10px_rgba(200,109,94,0.14)]'
                          : highlightWipe
                            ? 'bg-[#F1F8F4] border-[#4D8B76] ring-2 ring-[#4D8B76]/30'
                            : 'bg-[#FAF6F2] border-[#EAE0D7] hover:bg-[#F4EDE6]'
                      }`}
                    >
                      <div className="w-7 h-7 rounded-lg bg-white border border-[#EDE3DA] flex items-center justify-center shrink-0">
                        <Stage1ToolIcon id={tool.id} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-semibold text-[#2B211C] leading-tight truncate">
                          {tool.label}
                        </div>
                        <div className="text-[10px] text-[#7E6D62] leading-tight truncate">
                          {tool.shortDesc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div
                className="grid grid-cols-3 gap-2"
                role="radiogroup"
                aria-label="Soothing skincare tools"
              >
                {STAGE_2_TOOLS.map((tool) => {
                  const isActive = hud.activeStage2Tool === tool.id && !hud.panMode;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      onClick={() => engineRef.current?.setStage2Tool(tool.id)}
                      className={`min-h-[58px] px-2.5 py-2 rounded-xl border text-left flex flex-col items-center justify-center gap-1 transition-all focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#4D8B76] ${
                        isActive
                          ? 'bg-[#EFF7F3] border-[#4D8B76] shadow-[0_2px_10px_rgba(77,139,118,0.16)]'
                          : 'bg-[#FAF6F2] border-[#EAE0D7] hover:bg-[#F4EDE6]'
                      }`}
                    >
                      <Stage2ToolIcon id={tool.id} />
                      <span className="text-[11px] font-semibold text-[#2B211C] leading-tight text-center whitespace-nowrap">
                        {tool.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </footer>
        )}
      </main>
    </div>
  );
}
