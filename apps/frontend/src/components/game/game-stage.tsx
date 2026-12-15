import { lazy, Suspense, useEffect, useRef, useSyncExternalStore } from 'react'
import type { GameStageProps } from './models'
import { StageContext } from './stage-context'
import { Button } from '@components/ui/button'
import { Popover } from '@base-ui/react/popover'
import { Volume2, VolumeX } from 'lucide-react'
import { useSoundStore } from '@stores/sound-store'
import { useGameAudio } from './use-game-audio'

const Arena3D = lazy(() => import('@components/arena/arena-3d'))

const TOUCH_QUERY = '(pointer: coarse)'
const PORTRAIT_QUERY = '(orientation: portrait)'
/** Plein écran du navigateur (F11), que l'API Fullscreen ne voit pas. */
const BROWSER_FULLSCREEN_QUERY = '(display-mode: fullscreen)'
/** Posé sur <html> pendant une partie en plein écran : le header du site se cache (header.tsx). */
const IMMERSIVE_ATTRIBUTE = 'data-immersive'

/** Une media query lue comme un état React : le rendu suit la rotation du téléphone. */
function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches
  )
}

function subscribeFullscreen(onChange: () => void) {
  document.addEventListener('fullscreenchange', onChange)
  return () => document.removeEventListener('fullscreenchange', onChange)
}

/** `lock` n'existe pas partout (iPhone) et n'est plus dans les types DOM de TypeScript. */
type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: 'landscape') => Promise<void>
}

/**
 * Le cadre d'une partie : l'arène 3D en fond, le plateau par-dessus. Sur téléphone, on propose le
 * plein écran en paysage ; quand le navigateur ne sait pas tourner l'écran (iPhone), on demande de
 * tourner le téléphone.
 */
export function GameStage({ arena, children }: GameStageProps) {
  const stage = useRef<HTMLDivElement>(null)
  useGameAudio(arena)
  const isTouch = useMediaQuery(TOUCH_QUERY)
  const isPortrait = useMediaQuery(PORTRAIT_QUERY)
  const isFullscreen = useSyncExternalStore(
    subscribeFullscreen,
    () => document.fullscreenElement !== null
  )
  const isBrowserFullscreen = useMediaQuery(BROWSER_FULLSCREEN_QUERY)
  const canFullscreen = typeof document !== 'undefined' && document.fullscreenEnabled
  // Plein écran, ou téléphone en paysage (l'iPhone n'a pas de plein écran) : toute la hauteur au jeu.
  const isImmersive = isFullscreen || isBrowserFullscreen || (isTouch && !isPortrait)

  useEffect(() => {
    if (!isImmersive) return
    document.documentElement.setAttribute(IMMERSIVE_ATTRIBUTE, '')
    return () => document.documentElement.removeAttribute(IMMERSIVE_ATTRIBUTE)
  }, [isImmersive])

  async function enterLandscape() {
    // Le plein écran doit partir d'un clic ; le verrouillage en paysage n'est permis qu'en plein écran.
    await stage.current?.requestFullscreen({ navigationUI: 'hide' }).catch(() => null)
    await (screen.orientation as LockableOrientation | undefined)
      ?.lock?.('landscape')
      .catch(() => null)
  }

  // En quittant la partie : on rend l'écran normal.
  useEffect(
    () => () => {
      screen.orientation?.unlock?.()
      if (document.fullscreenElement) document.exitFullscreen().catch(() => null)
    },
    []
  )

  // iPhone: no Fullscreen API for pages. The button explains how to hide Safari's toolbar instead.
  const isIphoneLike = isTouch && !canFullscreen
  const fullscreenButton =
    isTouch && !isFullscreen && !isPortrait ? (
      isIphoneLike ? (
        <HideToolbarTip />
      ) : (
        <Button variant="game" size="game" onClick={enterLandscape}>
          Plein écran
        </Button>
      )
    ) : null
  const stageButtons = (
    <>
      <SoundButton />
      {fullscreenButton}
    </>
  )

  return (
    <div
      ref={stage}
      // isolate : l'arène en -z-10 reste derrière le plateau, mais devant le fond de la page.
      // En plein écran, le cadre n'a plus le fond de la page : on lui remet le dégradé.
      // h-dvh : la hauteur visible réelle, qui suit l'apparition des barres du navigateur mobile.
      // iPhone: min-h-lvh is the height without Safari's toolbar. The page then scrolls by the
      // toolbar height, and one swipe up shrinks the toolbar.
      className={`relative isolate flex flex-1 flex-col ${isImmersive ? (isIphoneLike ? 'min-h-lvh' : 'h-dvh overflow-y-auto') : ''} ${isFullscreen ? 'background_home' : ''}`}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <Suspense fallback={null}>
          <Arena3D className="h-full w-full" {...arena} />
        </Suspense>
      </div>

      <StageContext value={stage}>{children(stageButtons)}</StageContext>

      {isTouch && isPortrait && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="landscape-title"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-dark-custom/95 p-6 text-center text-white"
        >
          <svg viewBox="0 0 64 64" className="size-20 text-primary" aria-hidden>
            <rect
              x="8"
              y="20"
              width="48"
              height="28"
              rx="5"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              d="M22 10 A 22 22 0 0 1 46 12"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
            />
            <path d="M46 4 L46 12 L38 12" fill="none" stroke="currentColor" strokeWidth="3" />
          </svg>
          <p id="landscape-title" className="font-display text-4xl tracking-wide uppercase">
            Tourne ton téléphone
          </p>
          <p className="max-w-xs text-white/80">La partie se joue en mode paysage.</p>
          {canFullscreen && (
            <Button variant="game" size="game" onClick={enterLandscape}>
              Plein écran paysage
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

/** iPhone only: Safari has no fullscreen for pages, but its toolbar can be hidden by hand. */
function HideToolbarTip() {
  return (
    <Popover.Root>
      <Popover.Trigger
        render={
          <Button variant="game" size="game">
            Plein écran
          </Button>
        }
      />
      <Popover.Portal>
        <Popover.Positioner
          side="bottom"
          align="end"
          sideOffset={8}
          collisionPadding={8}
          className="z-50"
        >
          <Popover.Popup className="panel max-w-72 border-white p-4 text-sm text-white">
            <Popover.Title className="mb-1 font-display text-xl tracking-wide uppercase">
              Plein écran sur iPhone
            </Popover.Title>
            <Popover.Description>
              Touche <b>aA</b> (ou <b>⋯</b>) dans la barre d'adresse, puis{' '}
              <b>Masquer la barre d'outils</b>. Ou glisse l'écran vers le haut pour la réduire.
            </Popover.Description>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}

function SoundButton() {
  const muted = useSoundStore((state) => state.muted)
  const toggleMuted = useSoundStore((state) => state.toggleMuted)
  return (
    <Button
      variant="game"
      size="game"
      onClick={toggleMuted}
      aria-pressed={!muted}
      aria-label={muted ? 'Activer le son' : 'Couper le son'}
    >
      {muted ? <VolumeX aria-hidden /> : <Volume2 aria-hidden />}
    </Button>
  )
}
