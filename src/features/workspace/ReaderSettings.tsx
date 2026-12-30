import { Minus, Plus, RotateCcw } from 'lucide-react'
import { useState } from 'react'

const defaults = { size: 17, lineHeight: 1.95, serif: false }
type Settings = typeof defaults
const key = 'fablet:writing-style'

function readSettings(): Settings {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (
      value &&
      Number.isInteger(value.size) &&
      value.size >= 13 &&
      value.size <= 26 &&
      [1.65, 1.95, 2.25].includes(value.lineHeight) &&
      typeof value.serif === 'boolean'
    )
      return value
  } catch {
    /* Storage may be unavailable in private browsing. */
  }
  return defaults
}

export function useReaderSettings() {
  const [settings, set] = useState(readSettings)
  function adjust(patch: Partial<Settings>) {
    const next = { ...settings, ...patch }
    set(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {
      /* Keep in memory. */
    }
  }
  return { settings, adjust }
}

export function ReaderSettings({ settings, adjust }: ReturnType<typeof useReaderSettings>) {
  return (
    <div className="fw-settings" aria-label="본문 표시 설정">
      <div>
        <strong>본문 표시 설정</strong>
        <button className="icon-btn" title="기본 설정으로 복원" onClick={() => adjust(defaults)}>
          <RotateCcw size={15} />
        </button>
      </div>
      <div>
        <span>글꼴</span>
        <div className="fw-switch">
          <button aria-pressed={!settings.serif} onClick={() => adjust({ serif: false })}>
            고딕
          </button>
          <button aria-pressed={settings.serif} onClick={() => adjust({ serif: true })}>
            명조
          </button>
        </div>
      </div>
      <div>
        <span>크기</span>
        <div className="fw-switch">
          <button
            title="글자 작게"
            disabled={settings.size <= 13}
            onClick={() => adjust({ size: settings.size - 1 })}
          >
            <Minus size={14} />
          </button>
          <output>{settings.size}px</output>
          <button
            title="글자 크게"
            disabled={settings.size >= 26}
            onClick={() => adjust({ size: settings.size + 1 })}
          >
            <Plus size={14} />
          </button>
        </div>
      </div>
      <div>
        <span>줄 간격</span>
        <div className="fw-switch">
          {[1.65, 1.95, 2.25].map((lineHeight, i) => (
            <button
              key={lineHeight}
              aria-pressed={settings.lineHeight === lineHeight}
              onClick={() => adjust({ lineHeight })}
            >
              {['좁게', '보통', '넓게'][i]}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
