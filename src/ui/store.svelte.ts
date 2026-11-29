import * as core from '../game'
import { VERSION } from '../game/balance'
import type { GameState } from '../game'

const SAVE_KEY = 'wotc-v2'
const THEME_KEY = 'wotc-theme'

export type Theme = 'admiralty' | 'candle' | 'chart'
export const THEMES: { id: Theme; name: string; note: string }[] = [
  { id: 'admiralty', name: 'Admiralty', note: 'Paper on green baize' },
  { id: 'candle', name: 'Candlelight', note: 'The same desk after dark' },
  { id: 'chart', name: 'Chart room', note: 'Daylight, sea-blue and signal red' },
]

function probe(s: GameState): void {
  core.standingRead(s)
  if (s.phase === 'event') {
    if (!s.current) throw new Error('nothing is waiting')
    if (s.current.kind === 'event') core.currentView(s)
    if (s.current.kind === 'order') core.orderView(s)
    if (s.current.kind === 'putForward') core.eligibleCandidates(s)
  }
  if (s.phase === 'result' && !s.result) throw new Error('no result')
  if (s.phase === 'list') core.listStanding(s)
  if (s.phase === 'ended' && !s.ending) throw new Error('no ending')
}

function readSave(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return null
    const s = JSON.parse(raw) as GameState
    if (!s || typeof s !== 'object' || s.version !== VERSION) throw new Error('not a save of this game')
    probe(s)
    return s
  } catch {
    try {
      localStorage.removeItem(SAVE_KEY)
    } catch {
      return null
    }
    return null
  }
}

function writeSave(s: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(s))
  } catch {
    return
  }
}

function readTheme(): Theme {
  try {
    const t = localStorage.getItem(THEME_KEY)
    return t === 'candle' || t === 'chart' ? t : 'admiralty'
  } catch {
    return 'admiralty'
  }
}

function freshSeed(): number {
  return (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0 || 1
}

class Game {
  s = $state.raw<GameState | null>(null)
  screen = $state<'title' | 'play'>('title')
  theme = $state<Theme>('admiralty')
  problem = $state<string | null>(null)

  boot(): void {
    this.theme = readTheme()
    const saved = readSave()
    const param = new URLSearchParams(location.search).get('seed')
    const seed = param !== null && /^\d+$/.test(param) ? Number(param) : null
    if (seed !== null && saved?.seed !== seed) {
      this.commit(core.newMission(seed))
      this.screen = 'play'
    } else if (saved) {
      this.s = saved
      this.screen = 'play'
    }
  }

  commit(s: GameState): void {
    this.s = JSON.parse(JSON.stringify(s)) as GameState
    writeSave(this.s)
  }

  act(fn: (s: GameState) => void): void {
    const s = this.s
    if (!s) return
    this.problem = null
    try {
      fn(s)
    } catch (e) {
      this.problem = e instanceof Error ? e.message : String(e)
    }
    this.commit(s)
  }

  begin(seed = freshSeed()): void {
    this.commit(core.newMission(seed))
    this.screen = 'play'
  }

  setTheme(t: Theme): void {
    this.theme = t
    if (t === 'admiralty') delete document.documentElement.dataset.theme
    else document.documentElement.dataset.theme = t
    try {
      localStorage.setItem(THEME_KEY, t)
    } catch {
      return
    }
  }
}

export const game = new Game()

declare global {
  interface Window {
    __game: typeof core & { readonly state: GameState | null; refresh(): void; begin(seed?: number): void }
  }
}

export function expose(): void {
  window.__game = {
    ...core,
    get state() {
      return game.s
    },
    refresh() {
      if (game.s) game.commit(game.s)
    },
    begin(seed?: number) {
      game.begin(seed)
    },
  }
}
