import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { Play, Volume2, VolumeX } from 'lucide-react'
import Modal from '../../ui/Modal'
import {
  createStrokeDetector,
  defaults,
  styles,
  validateSettings,
  type SoundSettings,
  type Style,
} from './keystroke'
import { TypingPlayer } from './player'
import './sound.css'

const storageKey = 'fablet:typing-sound'
const SoundContext = createContext({ audible: false, open: () => {} })

function loadSettings() {
  try {
    return validateSettings(JSON.parse(localStorage.getItem(storageKey) ?? 'null'))
  } catch {
    return defaults
  }
}

export function SoundButton() {
  const { audible, open } = useContext(SoundContext)
  return (
    <button
      className="icon-btn sound-button"
      title="타이핑 효과음"
      aria-label="타이핑 효과음"
      data-on={audible}
      aria-haspopup="dialog"
      onMouseDown={(e) => e.preventDefault()}
      onClick={open}
    >
      {audible ? <Volume2 /> : <VolumeX />}
    </button>
  )
}

export default function TypingSounds({ children }: { children: ReactNode }) {
  const [settings, set] = useState(loadSettings)
  const [player] = useState(() => new TypingPlayer())
  const [visible, show] = useState(false)
  const [failed, fail] = useState(false)
  const supported = typeof AudioContext !== 'undefined'
  const audible = supported && settings.enabled && settings.volume > 0
  const close = () => show(false)
  useEffect(() => () => player.stop(), [player])
  useEffect(() => {
    if (!audible) return
    const detect = createStrokeDetector()
    function input(event: Event) {
      if (
        !(event.target instanceof HTMLTextAreaElement) ||
        event.target.readOnly ||
        !(event instanceof InputEvent)
      )
        return
      const stroke = detect(event)
      if (stroke) void player.play(settings, stroke).catch(() => fail(true))
    }
    document.addEventListener('input', input)
    return () => document.removeEventListener('input', input)
  }, [audible, player, settings])

  function adjust(patch: Partial<SoundSettings>) {
    const next = { ...settings, ...patch }
    set(next)
    if (next.volume === 0 || patch.enabled === false) player.stop()
    else player.setVolume(next.volume)
    if (patch.enabled && next.volume) void player.play(next, 'letter').catch(() => fail(true))
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      /* Session only. */
    }
  }

  return (
    <SoundContext.Provider value={{ audible, open: () => show(true) }}>
      {children}
      {visible && (
        <Modal title="타이핑 효과음" onClose={close}>
          <div className="sound-panel">
            <div className="sound-row">
              <label htmlFor="typing-enable">글을 쓸 때 효과음 재생</label>
              <button
                id="typing-enable"
                className="sound-toggle"
                data-focus
                role="switch"
                disabled={!supported}
                aria-checked={settings.enabled}
                onClick={() => adjust({ enabled: !settings.enabled })}
              >
                <span />
              </button>
            </div>
            <div className="sound-options" role="group" aria-label="키보드 소리">
              {(Object.keys(styles) as Style[]).map((style) => (
                <button key={style} aria-pressed={settings.style === style} onClick={() => adjust({ style })}>
                  {styles[style]}
                </button>
              ))}
            </div>
            <div className="sound-row">
              <label htmlFor="typing-volume">음량</label>
              <input
                id="typing-volume"
                type="range"
                min={0}
                max={100}
                value={settings.volume}
                onChange={(e) => adjust({ volume: e.target.valueAsNumber })}
              />
              <output htmlFor="typing-volume">{settings.volume}%</output>
            </div>
            <p role="status">
              {!supported || failed
                ? '소리를 재생할 수 없습니다. 브라우저의 오디오 설정을 확인하세요.'
                : '본문과 메모, 재료 설명에 적용됩니다. 설정은 이 브라우저에 저장됩니다.'}
            </p>
            <div className="actions">
              <button
                className="btn"
                disabled={!supported || !settings.volume}
                onClick={() => {
                  fail(false)
                  void player.play(settings).catch(() => fail(true))
                }}
              >
                <Play />
                미리 듣기
              </button>
              <button className="btn primary" onClick={close}>
                완료
              </button>
            </div>
          </div>
        </Modal>
      )}
    </SoundContext.Provider>
  )
}
