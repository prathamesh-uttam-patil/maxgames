import { useCallback, useEffect, useRef, useState } from 'react';
import { GameEngine } from '../GameEngine';
import type { VirtualDirection } from '../InputManager';
import { getStoredHighScore } from '../ScoreManager';
import type {
  ArcadeGameDefinition,
  ArcadeGameLoader,
  ArcadeGameManifest,
  AudioSettings,
  GameSnapshot,
} from '../types';
import { ArcadeErrorBoundary } from './ArcadeErrorBoundary';
import { GameCanvas } from './GameCanvas';
import { GameControls } from './GameControls';
import { GameHUD } from './GameHUD';
import { GameMenu } from './GameMenu';
import { GameOverScreen } from './GameOverScreen';
import { GameOverlay } from './GameOverlay';
import { PlayStageLayout } from './PlayStageLayout';

export interface GameHostProps {
  definition?: ArcadeGameDefinition;
  manifest?: ArcadeGameManifest;
  loadDefinition?: ArcadeGameLoader;
  backTo: string;
}

function createInitialSnapshot(gameId: string): GameSnapshot {
  return {
    lifecycle: 'loading',
    score: 0,
    bestScore: getStoredHighScore(gameId),
    isNewBest: false,
    distance: 0,
    level: 1,
    energy: 100,
    combo: 1,
    elapsedSeconds: 0,
  };
}

function GameStage({
  definition,
  manifest,
  loadDefinition,
  backTo,
}: GameHostProps) {
  const activeManifest = definition ?? manifest;
  if (!activeManifest) {
    throw new Error('GameHost requires a definition or manifest.');
  }

  const engineRef = useRef<GameEngine | null>(null);
  const canvasElementRef = useRef<HTMLCanvasElement | null>(null);
  const [snapshot, setSnapshot] = useState<GameSnapshot>(() =>
    createInitialSnapshot(activeManifest.id)
  );
  const [audioSettings, setAudioSettings] = useState<AudioSettings>({
    muted: false,
    volume: 0.65,
  });

  useEffect(() => {
    const engine = new GameEngine({
      definition,
      manifest: activeManifest,
      loadDefinition,
      onSnapshot: setSnapshot,
      onAudioSettingsChange: setAudioSettings,
    });
    engineRef.current = engine;
    setAudioSettings(engine.getAudioSettings());
    setSnapshot(engine.getSnapshot());

    if (canvasElementRef.current) {
      void engine.init(canvasElementRef.current);
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [activeManifest, definition, loadDefinition]);

  const handleCanvasElement = useCallback((canvas: HTMLCanvasElement | null) => {
    canvasElementRef.current = canvas;
  }, []);

  const handleResize = useCallback((width: number, height: number) => {
    engineRef.current?.resize(width, height);
  }, []);

  const handleStart = useCallback(() => {
    engineRef.current?.start();
  }, []);

  const handlePauseToggle = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) {
      return;
    }
    if (engine.getLifecycle() === 'playing') {
      engine.pause();
    } else if (engine.getLifecycle() === 'paused') {
      engine.resume();
    }
  }, []);

  const handleResume = useCallback(() => {
    engineRef.current?.resume();
  }, []);

  const handleNextLevel = useCallback(() => {
    engineRef.current?.nextLevel();
  }, []);

  const handleRestart = useCallback(() => {
    engineRef.current?.restart();
  }, []);

  const handleMuteToggle = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) {
      return;
    }
    engine.setMuted(!engine.getAudioSettings().muted);
  }, []);

  const handleVolumeChange = useCallback((volume: number) => {
    engineRef.current?.setVolume(volume);
  }, []);

  const handleDirectionChange = useCallback(
    (direction: VirtualDirection, active: boolean) => {
      engineRef.current?.setVirtualDirection(direction, active);
    },
    []
  );

  const handlePointerStateChange = useCallback(
    (
      active: boolean,
      normalizedX: number | null,
      normalizedY: number | null,
      pressed = false
    ) => {
      engineRef.current?.setPointerState(active, normalizedX, normalizedY, pressed);
    },
    []
  );

  // Reserve identical overlay container dimensions through 'loading' and 'ready'
  // so lifecycle transitions never shift the instructions section or footer.
  const reserveOverlayHeight = snapshot.lifecycle !== 'playing';

  const overlayContent = (() => {
    if (snapshot.lifecycle === 'loading') {
      return (
        <div className="absolute inset-0 z-10">
          <div
            role="status"
            aria-label={`Loading ${activeManifest.title}`}
            className="flex h-full w-full flex-col items-center overflow-y-auto bg-[#14141b]/92 p-3 text-[#f6f5fa] sm:p-8 short-landscape:justify-start short-landscape:p-2.5"
          >
            <div className="my-auto w-full max-w-lg rounded-2xl border border-[#343440] bg-[#20202a] p-4 text-center shadow-[var(--elevation-raised)] sm:p-7 short-landscape:my-0 short-landscape:p-4">
              <span className="inline-flex rounded-full bg-lime px-3 py-1 text-xs font-bold text-on-lime">
                MaxGames Originals
              </span>
              <h2 className="mt-4 font-display text-2xl font-extrabold text-[#f6f5fa] sm:text-3xl">
                {activeManifest.title}
              </h2>
              <p className="mt-2 text-sm text-[#a5a4b5]">
                Preparing arcade runtime…
              </p>
            </div>
          </div>
        </div>
      );
    }

    if (snapshot.lifecycle === 'ready') {
      return (
        <div className="absolute inset-0 z-10">
          <GameMenu
            definition={activeManifest}
            bestScore={snapshot.bestScore}
            audio={audioSettings}
            onStart={handleStart}
            onMuteToggle={handleMuteToggle}
            onVolumeChange={handleVolumeChange}
          />
        </div>
      );
    }

    if (
      snapshot.lifecycle === 'paused' ||
      snapshot.lifecycle === 'level-complete' ||
      snapshot.lifecycle === 'error'
    ) {
      return (
        <div className="absolute inset-0 z-10">
          <GameOverlay
            mode={snapshot.lifecycle}
            title={activeManifest.title}
            errorMessage={snapshot.errorMessage}
            score={snapshot.score}
            level={snapshot.level}
            bonusPoints={snapshot.levelCompleteBonus}
            audio={audioSettings}
            backTo={backTo}
            onResume={handleResume}
            onNextLevel={handleNextLevel}
            onRestart={handleRestart}
            onMuteToggle={handleMuteToggle}
            onVolumeChange={handleVolumeChange}
          />
        </div>
      );
    }

    if (snapshot.lifecycle === 'game-over') {
      return (
        <div className="absolute inset-0 z-10">
          <GameOverScreen
            title={activeManifest.title}
            snapshot={snapshot}
            hud={activeManifest.hud}
            backTo={backTo}
            onRestart={handleRestart}
          />
        </div>
      );
    }

    return (
      <GameControls
        touchMode={activeManifest.touchMode}
        leftLabel={activeManifest.hud?.leftLabel}
        rightLabel={activeManifest.hud?.rightLabel}
        actionLabel={activeManifest.hud?.actionLabel}
        upLabel={activeManifest.hud?.upLabel}
        downLabel={activeManifest.hud?.downLabel}
        onDirectionChange={handleDirectionChange}
      />
    );
  })();

  return (
    <PlayStageLayout
      title={activeManifest.title}
      tagline={activeManifest.tagline}
      orientationHint={activeManifest.orientationHint}
      backTo={backTo}
      instructions={activeManifest.instructions}
      controls={activeManifest.controls}
      reserveOverlayHeight={reserveOverlayHeight}
      hudSlot={
        <GameHUD
          snapshot={snapshot}
          audio={audioSettings}
          hud={activeManifest.hud}
          onPauseToggle={handlePauseToggle}
          onMuteToggle={handleMuteToggle}
        />
      }
      arenaSlot={
        <GameCanvas
          title={activeManifest.title}
          lifecycle={snapshot.lifecycle}
          logicalWidth={activeManifest.logicalWidth}
          logicalHeight={activeManifest.logicalHeight}
          onCanvasElement={handleCanvasElement}
          onResize={handleResize}
          onPointerStateChange={handlePointerStateChange}
        />
      }
      overlaySlot={overlayContent}
    />
  );
}

export function GameHost(props: GameHostProps) {
  const [resetCount, setResetCount] = useState(0);
  const title = props.definition?.title ?? props.manifest?.title ?? 'MaxGames';

  return (
    <ArcadeErrorBoundary
      key={resetCount}
      backTo={props.backTo}
      backLabel={`Back to ${title}`}
      onReset={() => setResetCount((c) => c + 1)}
    >
      <GameStage {...props} />
    </ArcadeErrorBoundary>
  );
}
