import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { ChristmasAudioEngine } from './audio/christmasAudio';
import {
  createChristmasScene,
  type ChristmasSceneController,
  type ExperiencePhase,
} from './scene/createChristmasScene';

const DEDICATION_QUOTE =
  'Que la magia de la Navidad ilumine tu vida y que el Año Nuevo llegue cargado de salud, amor y prosperidad.';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<ChristmasSceneController | null>(null);
  const audioRef = useRef<ChristmasAudioEngine | null>(null);
  const cardTimerRef = useRef<number | null>(null);

  const [phase, setPhase] = useState<ExperiencePhase>('intro');
  const [progress, setProgress] = useState(0);
  const [muted, setMuted] = useState(false);
  const [switchOn, setSwitchOn] = useState(false);
  const [showCard, setShowCard] = useState(false);
  const [cardDismissed, setCardDismissed] = useState(false);
  const [webglLost, setWebglLost] = useState(false);

  // Initialize audio engine and Three.js scene once
  useEffect(() => {
    const audio = new ChristmasAudioEngine();
    audioRef.current = audio;

    const container = mountRef.current;
    if (!container) return;

    const controller = createChristmasScene(container, {
      onPhaseChange: (nextPhase) => {
        setPhase(nextPhase);
        if (nextPhase === 'arrived') {
          setCardDismissed(false);
          if (cardTimerRef.current !== null) {
            window.clearTimeout(cardTimerRef.current);
          }
          // Let the first celebratory fireworks bloom cleanly before revealing the card
          cardTimerRef.current = window.setTimeout(() => {
            setShowCard(true);
          }, 1250);
        } else {
          if (cardTimerRef.current !== null) {
            window.clearTimeout(cardTimerRef.current);
            cardTimerRef.current = null;
          }
          setShowCard(false);
        }
      },
      onProgress: (p) => {
        setProgress(p);
      },
      onFireworkLaunchSound: () => {
        audio.playFireworkLaunch();
      },
      onFireworkBurstSound: (power) => {
        audio.playFireworkBurst(power);
      },
      onContextLost: () => {
        setWebglLost(true);
      },
    });
    sceneRef.current = controller;

    return () => {
      if (cardTimerRef.current !== null) {
        window.clearTimeout(cardTimerRef.current);
      }
      controller.dispose();
      sceneRef.current = null;
      audio.dispose();
      audioRef.current = null;
    };
  }, []);

  const handleToggleMute = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const nextMuted = audio.toggleMute();
    setMuted(nextMuted);
  }, []);

  const handleStart = useCallback(() => {
    if (switchOn || phase !== 'intro') return;
    setSwitchOn(true);
    const audio = audioRef.current;
    if (audio) {
      audio.playLightsOnChime();
      audio.startMusic();
    }
    // Brief tactile switch slide before beginning the forward glide
    window.setTimeout(() => {
      sceneRef.current?.startWalk();
    }, 320);
  }, [switchOn, phase]);

  const handleReplay = useCallback(() => {
    setShowCard(false);
    setCardDismissed(false);
    setProgress(0);
    audioRef.current?.playLightsOnChime();
    audioRef.current?.startMusic();
    sceneRef.current?.replayWalk();
  }, []);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      sceneRef.current?.setPointerParallax(nx, ny);
    },
    [],
  );

  const handleCanvasPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      // Only fire rockets when clicking directly on the sky scene backdrop
      if (e.target !== e.currentTarget) return;
      const launched = sceneRef.current?.launchFireworkAtClientPoint(
        e.clientX,
        e.clientY,
      );
      if (launched && audioRef.current && !muted) {
        // Ensures Web Audio context resumes on first sky tap even if arriving silently
        audioRef.current.setMuted(false);
      }
    },
    [muted],
  );

  const cardVisible = phase === 'arrived' && showCard && !cardDismissed;

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#0b1028]"
      onPointerMove={handlePointerMove}
    >
      {/* Dedicated isolated WebGL mount node */}
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full"
        aria-hidden="true"
      />

      {/* Interactive sky click/tap layer (covers scene behind UI controls) */}
      <div
        className="absolute inset-0 z-10 cursor-crosshair"
        onPointerDown={handleCanvasPointerDown}
        role="button"
        tabIndex={-1}
        aria-label="Toca el cielo para lanzar fuegos artificiales"
      />

      {/* Subtle top-bottom twilight scrims for crisp text legibility */}
      {phase === 'intro' && (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[44vh]"
          style={{
            background:
              'linear-gradient(to top, rgba(8, 12, 30, 0.86) 0%, rgba(8, 12, 30, 0.48) 55%, rgba(8, 12, 30, 0) 100%)',
          }}
        />
      )}

      {/* Top-right sound mute / unmute button */}
      <button
        type="button"
        onClick={handleToggleMute}
        aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
        title={muted ? 'Activar sonido' : 'Silenciar sonido'}
        className="fixed top-5 right-5 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-[rgba(11,16,38,0.68)] text-[#FFF5DD] transition-colors duration-200 hover:border-[#F7D170]/60 hover:bg-[rgba(20,28,62,0.86)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F7D170] cursor-pointer"
      >
        {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
      </button>

      {/* Intro prompt and luminous light switch anchored in the lower third */}
      {phase === 'intro' && (
        <div className="pointer-events-none fixed inset-x-0 bottom-8 sm:bottom-11 z-20 flex flex-col items-center px-5 text-center">
          <h1
            className="font-display text-[clamp(2.1rem,5.2vw,3.35rem)] font-semibold italic leading-[1.08] tracking-wide text-[#FFF5DC] max-w-xl"
            style={{
              textWrap: 'balance',
              textShadow: '0 4px 24px rgba(5, 8, 22, 0.85)',
            }}
          >
            La calle aguarda bajo la aurora.
            <br />
            ¿Encendemos la Navidad?
          </h1>

          <button
            type="button"
            onClick={handleStart}
            disabled={switchOn}
            className="pointer-events-auto group mt-6 flex items-center gap-4 rounded-full border border-[#DCE5FF]/30 bg-[rgba(12,18,44,0.74)] p-2 pr-7 text-[#FFF8E8] shadow-[0_14px_38px_rgba(4,7,20,0.58)] transition-all duration-200 hover:border-[#FFD86E]/65 hover:bg-[rgba(18,26,58,0.86)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD86E] cursor-pointer disabled:cursor-default"
          >
            {/* Switch track & sliding luminous pearl knob */}
            <span
              className="relative flex h-11 w-[74px] shrink-0 items-center rounded-full border border-white/15 transition-colors duration-300"
              style={{
                backgroundColor: switchOn
                  ? 'rgba(245, 190, 72, 0.45)'
                  : 'rgba(6, 10, 26, 0.85)',
              }}
            >
              <span
                className="h-9 w-9 rounded-full transition-transform duration-300 ease-out"
                style={{
                  transform: switchOn ? 'translateX(32px)' : 'translateX(3px)',
                  background: switchOn
                    ? 'radial-gradient(circle at 35% 32%, #FFF9DE 0%, #FFD866 55%, #C8831E 100%)'
                    : 'radial-gradient(circle at 35% 32%, #E5ECFF 0%, #9FB1DB 55%, #465780 100%)',
                  boxShadow: switchOn
                    ? '0 0 18px rgba(255, 212, 92, 0.88)'
                    : '0 2px 10px rgba(0, 0, 0, 0.45)',
                }}
              />
            </span>
            <span className="text-[1.05rem] font-medium tracking-wide whitespace-nowrap">
              Encender las luces
            </span>
          </button>

          <p className="mt-4 text-sm font-normal tracking-wide text-[#E5E9F5]/85">
            Lleva música navideña · Sube el volumen
          </p>
        </div>
      )}

      {/* Discreet progress bar during the forward walk */}
      {phase === 'walking' && (
        <div className="pointer-events-none fixed inset-x-0 bottom-7 z-20 flex flex-col items-center gap-2 px-6">
          <div className="h-[3px] w-full max-w-sm overflow-hidden rounded-full bg-white/18">
            <div
              className="h-full rounded-full transition-transform duration-100 ease-linear origin-left"
              style={{
                width: '100%',
                transform: `scaleX(${Math.max(0.02, Math.min(1, progress))})`,
                background:
                  'linear-gradient(90deg, #F5B841 0%, #FFE694 55%, #FF8A65 100%)',
              }}
            />
          </div>
          <span className="text-xs tracking-wide text-[#FFF4DC]/75">
            Paseando hacia la montaña...
          </span>
        </div>
      )}

      {/* Subtle hint while admiring the sky after arrival if card is minimized */}
      {phase === 'arrived' && !cardVisible && (
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-20 flex flex-col items-center gap-3 px-4">
          <p className="text-xs sm:text-sm tracking-wide text-[#FFF4DC]/85" style={{ textShadow: '0 2px 12px rgba(6,9,24,0.85)' }}>
            Toca o haz clic en el cielo para lanzar más fuegos artificiales
          </p>
          <div className="pointer-events-auto flex items-center gap-3">
            {cardDismissed && (
              <button
                type="button"
                onClick={() => setCardDismissed(false)}
                className="flex items-center gap-2 rounded-full border border-[#F5CE6B]/45 bg-[rgba(12,18,44,0.78)] px-5 py-2.5 text-sm font-medium text-[#FFF6DE] transition-colors duration-200 hover:bg-[rgba(22,32,70,0.9)] cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="h-4 w-4 text-[#FFD966]" />
                Ver dedicatoria
              </button>
            )}
            <button
              type="button"
              onClick={handleReplay}
              className="flex items-center gap-2 rounded-full border border-white/20 bg-[rgba(12,18,44,0.74)] px-5 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:border-[#F5CE6B]/55 hover:bg-[rgba(22,32,70,0.9)] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              Repetir paseo
            </button>
          </div>
        </div>
      )}

      {/* Elegant translucent final greeting card */}
      {cardVisible && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-end justify-center p-5 pb-7 sm:p-8 sm:pb-10">
          <div
            className="pointer-events-auto relative w-full max-w-[520px] rounded-2xl border border-[#F8D882]/35 px-7 py-6 sm:px-9 sm:py-7 text-center shadow-[0_24px_64px_rgba(4,7,20,0.62)] transition-opacity duration-500"
            style={{
              background:
                'linear-gradient(160deg, rgba(16, 23, 52, 0.78) 0%, rgba(11, 16, 36, 0.72) 55%, rgba(28, 20, 44, 0.74) 100%)',
              boxShadow:
                '0 24px 64px rgba(3, 6, 18, 0.65), inset 0 1px 0 rgba(255, 240, 200, 0.24)',
            }}
          >
            <button
              type="button"
              onClick={() => setCardDismissed(true)}
              aria-label="Cerrar tarjeta para ver el cielo"
              title="Ver cielo y fuegos artificiales"
              className="absolute top-3.5 right-3.5 flex h-9 w-9 items-center justify-center rounded-full text-[#E5E9F5]/70 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <h2
              className="font-display text-[clamp(2.45rem,6vw,3.4rem)] font-bold italic leading-tight text-[#FFE396]"
              style={{
                textShadow: '0 2px 22px rgba(255, 200, 90, 0.35)',
                textWrap: 'balance',
              }}
            >
              ¡Feliz Navidad!
            </h2>

            <div className="mx-auto my-5 h-px w-24 bg-gradient-to-r from-transparent via-[#F6CF70]/65 to-transparent" />

            <p className="font-display text-[clamp(1.28rem,2.6vw,1.52rem)] font-medium leading-[1.52] text-[#FFF8EB]">
              &ldquo;{DEDICATION_QUOTE}&rdquo;
            </p>

            <p className="font-display mt-5 text-[1.45rem] font-semibold italic tracking-wide text-[#FFD770]">
              — Héctor
            </p>

            <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleReplay}
                className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[#F5C557] px-7 py-3 text-sm font-semibold text-[#151829] transition-colors duration-200 hover:bg-[#FFD878] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE396] cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" />
                Repetir paseo
              </button>
              <button
                type="button"
                onClick={() => setCardDismissed(true)}
                className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-white/25 bg-white/8 px-6 py-3 text-sm font-medium text-[#FFF6E5] transition-colors duration-200 hover:border-[#F5C557]/55 hover:bg-white/14 cursor-pointer whitespace-nowrap"
              >
                Ver cielo
              </button>
            </div>

            <p className="mt-5 text-xs tracking-wide text-[#D7DFF2]/75">
              Toca la parte superior de la pantalla para lanzar más fuegos artificiales
            </p>
          </div>
        </div>
      )}

      {/* Graceful WebGL fallback */}
      {webglLost && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0b1028] p-6 text-center">
          <div className="max-w-md rounded-2xl border border-[#F5CE6B]/30 bg-[#141a36] p-8">
            <h2 className="font-display text-3xl font-semibold text-[#FFE396]">
              ¡Feliz Navidad!
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-white/85">
              {DEDICATION_QUOTE}
            </p>
            <p className="font-display mt-4 text-xl italic text-[#FFD770]">
              — Héctor
            </p>
            <p className="mt-5 text-xs text-white/60">
              El contexto gráfico 3D se interrumpió. Recarga la página para ver de nuevo el paseo.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
