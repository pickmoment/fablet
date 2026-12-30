import { useState } from 'react'
import {
  Box,
  Users,
  MapPin,
  Zap,
  Waypoints,
  BookOpen,
  ImagePlus,
  KeyRound,
  Map,
  Stamp,
  Trash2,
} from 'lucide-react'
import { imageFromFile } from '../storage'
import { type Entity, type Kind } from '../domain/model'
import Modal from './Modal'
export const symbols = {
  character: Users,
  place: MapPin,
  item: Box,
  event: Zap,
  relation: Waypoints,
  rule: BookOpen,
}
export const kindKeys = Object.keys(symbols) as Kind[]
export function Avatar({ entity: e, size = 26 }: { entity: Entity; size?: number }) {
  const icons: Record<string, typeof Box> = { key: KeyRound, map: Map, seal: Stamp }
  const Icon = Object.hasOwn(icons, e.id) ? icons[e.id] : symbols[e.kind]
  return (
    <span className={'avatar ' + e.kind} style={{ width: size, height: size }}>
      {e.image ? (
        <img src={e.image} alt="" />
      ) : e.kind === 'character' ? (
        e.name[0]
      ) : (
        <Icon size={size * 0.61} />
      )}
    </span>
  )
}
export function ImageField({ value, onChange }: { value?: string; onChange: (src?: string) => void }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <div className="image-field">
      {value && <img src={value} alt="미리보기" />}
      <label className="btn">
        <ImagePlus />
        {busy ? '변환 중…' : value ? '이미지 변경' : '이미지 추가'}
        <input
          type="file"
          disabled={busy}
          accept="image/png,image/jpeg,image/webp"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            if (!file) return
            e.target.value = ''
            setBusy(true)
            setError('')
            try {
              onChange(await imageFromFile(file))
            } catch (err) {
              setError((err as Error).message)
            } finally {
              setBusy(false)
            }
          }}
        />
      </label>
      {value && (
        <button type="button" className="icon-btn" title="이미지 지우기" onClick={() => onChange()}>
          <Trash2 />
        </button>
      )}
      {error && <small role="alert">{error}</small>}
    </div>
  )
}
export function NameDialog({
  title,
  initial = '',
  onSave,
  onClose,
}: {
  title: string
  initial?: string
  onSave: (name: string) => void
  onClose: () => void
}) {
  const [text, set] = useState(initial)
  return (
    <Modal title={title} onClose={onClose}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault()
          if (text.trim()) onSave(text.trim())
        }}
      >
        <input
          aria-label="제목"
          data-focus
          placeholder="제목 입력"
          value={text}
          onChange={(e) => set(e.target.value)}
        />
        <div className="actions">
          <button className="btn primary" disabled={!text.trim()}>
            저장
          </button>
        </div>
      </form>
    </Modal>
  )
}
