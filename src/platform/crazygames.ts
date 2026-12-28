// Sketch a Ride | CrazyGames HTML5 v3, Basic Launch. No game data or ad calls.
// Include the official script once in index.html, before the main module:
// <script id="sar-cg-sdk" async src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>
// Create one bridge per app. It accepts desired play state even during SDK init.
type AudioSetting = { muteAudio: boolean }
type Listener = (settings: AudioSetting) => void

// Only the public subset used here. No global declaration or third-party import.
export interface RideSdk {
  init(): Promise<void>
  readonly environment: string
  readonly game: {
    readonly settings: AudioSetting
    gameplayStart(): void
    gameplayStop(): void
    addSettingsChangeListener(callback: Listener): void
    removeSettingsChangeListener(callback: Listener): void
  }
  readonly user?: {
    readonly systemInfo?: { device?: { type?: string }; applicationType?: string }
  }
}

type ReadyState = 'waiting' | 'local' | 'crazygames' | 'disabled' | 'unavailable' | 'disposed'
const initializations = new WeakMap<RideSdk, Promise<void>>()

function initializeOnce(sdk: RideSdk): Promise<void> {
  const prior = initializations.get(sdk)
  if (prior) return prior
  const pending = Promise.resolve().then(() => sdk.init())
  initializations.set(sdk, pending)
  return pending
}

export function connectCrazyGames(setPlatformMute: (muted: boolean) => void) {
  let state: ReadyState = 'waiting'
  let game: RideSdk['game'] | undefined
  let desired = false
  let reported = false
  let allowStartAt = 0
  let allowStopAt = 0
  let deferred: number | undefined
  let disposed = false
  let started = false
  let device: string | undefined
  let application: string | undefined
  const script = document.getElementById('sar-cg-sdk')
  const host = window as Window & { CrazyGames?: { SDK?: RideSdk } }

  const settingsChanged: Listener = (settings) => {
    if (!disposed) setPlatformMute(settings.muteAudio === true)
  }

  function report() {
    window.clearTimeout(deferred)
    if (disposed || !game || desired === reported) return
    const next = desired
    // V3 drops repeat starts and repeat stops independently within 1 second.
    // Keep only the latest transition, never delaying play or sound in the game.
    const delay = (next ? allowStartAt : allowStopAt) - Date.now()
    if (delay > 0) {
      deferred = window.setTimeout(report, delay)
      return
    }
    try {
      if (next) game.gameplayStart()
      else game.gameplayStop()
      if (next) allowStartAt = Date.now() + 1010
      else allowStopAt = Date.now() + 1010
      reported = next
    } catch {
      // A platform callback must not interrupt drawing, riding, or saving.
      // Retry on a later real state transition, never on every frame.
    }
  }
  function update(playing: boolean) {
    if (disposed || desired === playing) return
    desired = playing
    report()
  }

  function detachScript() {
    script?.removeEventListener('load', attach)
    script?.removeEventListener('error', unavailable)
    window.removeEventListener('load', afterPageLoad)
  }
  function afterPageLoad() {
    if (started || disposed) return
    if (host.CrazyGames?.SDK) void attach()
    else unavailable()
  }
  function unavailable() {
    detachScript()
    if (!disposed) state = 'unavailable'
  }
  async function attach() {
    if (disposed || started) return
    started = true
    detachScript()
    try {
      const sdk = host.CrazyGames?.SDK
      if (!sdk) return unavailable()
      await initializeOnce(sdk)
      if (disposed) return
      const env = sdk.environment
      // In disabled mode, even reading the SDK module getters can throw.
      if (env !== 'crazygames' && env !== 'local') {
        state = 'disabled'
        return
      }
      game = sdk.game
      state = env
      try {
        const info = sdk.user?.systemInfo
        device = info?.device?.type
        application = info?.applicationType
        if (device === 'mobile' || device === 'tablet') document.documentElement.dataset.sarTouch = ''
      } catch {
        /* Responsive input and CSS remain available. */
      }
      try {
        settingsChanged(game.settings)
      } catch {
        /* retain local preference */
      }
      try {
        game.addSettingsChangeListener(settingsChanged)
      } catch {
        /* optional */
      }
      report()
    } catch {
      unavailable()
    }
  }

  // Works with async script loading or an already initialized script tag.
  // Offline, blocked and slow SDK loads never block the game itself.
  if (host.CrazyGames?.SDK) void attach()
  else if (script) {
    script.addEventListener('load', attach, { once: true })
    script.addEventListener('error', unavailable, { once: true })
    // The script may have failed before the module subscribed.
    if (document.readyState === 'complete') afterPageLoad()
    else window.addEventListener('load', afterPageLoad, { once: true })
  } else unavailable()

  function dispose() {
    if (disposed) return
    desired = false
    report()
    disposed = true
    window.clearTimeout(deferred)
    detachScript()
    try {
      game?.removeSettingsChangeListener(settingsChanged)
    } catch {
      /* teardown */
    }
    game = undefined
    state = 'disposed'
  }

  return {
    setPlaying: update,
    dispose,
    get status() {
      return state
    },
    get deviceType() {
      return device
    },
    get applicationType() {
      return application
    },
  }
}
