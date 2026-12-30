import {
  ChevronDown,
  Columns3,
  Feather,
  GitBranch,
  Undo2,
  Redo2,
  Download,
  PanelLeft,
  PanelRight,
  Check,
  HardDrive,
  LibraryBig,
  StickyNote,
} from 'lucide-react'
import ThemeButton from './ThemeButton'
import { SoundButton } from '../features/sound/TypingSounds'

const views = {
  board: [Columns3, '보드'],
  write: [Feather, '집필'],
  timeline: [GitBranch, '타임라인'],
  materials: [LibraryBig, '재료'],
  notes: [StickyNote, '메모'],
} as const
export type View = keyof typeof views
interface Props {
  title: string
  open: () => void
  view: View
  go: (v: View) => void
  state: string
  canUndo: boolean
  canRedo: boolean
  history: (undo: boolean) => void
  compile: () => void
  left?: () => void
  right?: () => void
  empty: boolean
}
export default function Header({
  title,
  open,
  view,
  go,
  state,
  canUndo,
  canRedo,
  history,
  compile,
  left,
  right,
  empty,
}: Props) {
  return (
    <header className="app-header">
      <div className="brand-group">
        {left && (
          <button className="icon-btn" title="라이브러리 열기" onClick={left}>
            <PanelLeft />
          </button>
        )}
        <div className="brand">
          <img src="./mark.svg" width={31} alt="" />
          Fablet
        </div>
        <i />
        <button className="project-menu" title="작품 선택 및 관리" onClick={open}>
          <span>{title}</span>
          <ChevronDown size={15} />
        </button>
      </div>
      <nav>
        {(Object.keys(views) as View[]).map((v) => {
          const [Icon, name] = views[v]
          return (
            <button
              key={v}
              disabled={empty && (v === 'write' || v === 'timeline')}
              aria-current={view === v ? 'page' : undefined}
              onClick={() => go(v)}
            >
              <Icon />
              {name}
            </button>
          )
        })}
      </nav>
      <div className="top-tools">
        <button title="실행 취소" className="icon-btn" disabled={!canUndo} onClick={() => history(true)}>
          <Undo2 />
        </button>
        <button title="다시 실행" className="icon-btn" disabled={!canRedo} onClick={() => history(false)}>
          <Redo2 />
        </button>
        <SoundButton />
        <ThemeButton />
        <i />
        <button className="save-state" title="이 브라우저에 자동 저장 · JSON 백업" onClick={open}>
          {state === '저장됨' ? <Check /> : <HardDrive />}
          {state}
        </button>
        <button className="btn primary" onClick={compile}>
          <Download />
          컴파일
        </button>
        {right && (
          <button className="icon-btn" title="상세 열기" onClick={right}>
            <PanelRight />
          </button>
        )}
      </div>
    </header>
  )
}
