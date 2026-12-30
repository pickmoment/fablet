import { Check } from 'lucide-react'
import { noteColors, type Note } from '../../domain/model'
import Modal from '../../ui/Modal'
import './notes.css'

const labels = { yellow: '노랑', pink: '분홍', mint: '민트', blue: '하늘', violet: '보라' }
export interface NoteProps {
  note: Note
  save: (note: Note, typing?: string) => void
}
export function Palette({ note, save }: NoteProps) {
  return (
    <div className="note-palette" role="group" aria-label="메모 색상">
      {noteColors.map((color) => (
        <button
          key={color}
          title={labels[color]}
          aria-label={labels[color]}
          aria-pressed={note.color === color}
          onClick={() => {
            if (color !== note.color) save({ ...note, color })
          }}
        >
          <span data-paper={color}>{note.color === color && <Check size={12} strokeWidth={3} />}</span>
        </button>
      ))}
    </div>
  )
}

export default function NoteDialog({
  note,
  save,
  title,
  close,
}: NoteProps & { title: string; close: () => void }) {
  return (
    <Modal title={title} onClose={close}>
      <div className="note-expanded" data-paper={note.color}>
        <textarea
          aria-label="메모 내용"
          data-focus
          placeholder="떠오른 생각을 적어 두세요."
          value={note.text}
          onChange={(e) => save({ ...note, text: e.target.value }, note.id)}
          onKeyDown={(e) => {
            if (!e.nativeEvent.isComposing && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) close()
          }}
        />
        <Palette note={note} save={save} />
      </div>
      <div className="actions note-done">
        <small>이 작품의 메모 보드에 자동 저장됩니다.</small>
        <button className="btn primary" onClick={close}>
          완료
        </button>
      </div>
    </Modal>
  )
}
