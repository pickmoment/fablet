import { useState, useEffect, useMemo, lazy, Suspense } from 'react'
import { TriangleAlert, CheckCircle2, Layers, FileText, StickyNote } from 'lucide-react'
import {
  type Project,
  type Note,
  type Entity,
  type Kind,
  type Scene,
  allScenes,
  count,
} from '../domain/model'
import { editScene, removeEntity, linkEntity } from '../domain/structure'
import { sceneBody, sceneRefs } from '../domain/beats'
import { createNote, putNote } from '../domain/notes'
import { exportProject } from '../storage'
import Board from '../features/board/Board'
import SceneForm, { type Edit } from '../features/board/SceneForm'
import Library from '../features/library/Library'
import { MaterialDialog } from '../features/library/MaterialInfo'
import { sceneUsage } from '../features/library/materialIndex'
import EntityDialog from '../features/library/EntityDialog'
import Inspector from '../features/inspector/Inspector'
import { diagnose, DiagnosticsDialog, CompileDialog } from '../features/review'
import Modal from '../ui/Modal'
import Header, { type View } from './Header'
import { useDocument } from './useDocument'

const NoteBoard = lazy(() => import('../features/notes/NoteBoard'))
const NoteDialog = lazy(() => import('../features/notes/NoteDialog'))
const Projects = lazy(() => import('../features/projects/Projects'))
const MaterialBoard = lazy(() => import('../features/library/MaterialBoard'))
const Writing = lazy(() => import('../features/workspace/Writing').then((m) => ({ default: m.Writing })))
const Timeline = lazy(() => import('../features/workspace/Timeline').then((m) => ({ default: m.Timeline })))
const mobile = () => matchMedia('(max-width: 999px)').matches
function readRoute() {
  const [view, id] = location.hash.slice(1).split('/')
  return {
    view:
      view === 'write' || view === 'timeline' || view === 'materials' || view === 'notes' ? view : 'board',
    id,
  } as {
    view: View
    id?: string
  }
}

export default function App({ initial, switchTo }: { initial: Project; switchTo: (p: Project) => void }) {
  const { project: p, commit, state, navigate, canUndo, canRedo } = useDocument(initial)
  const [route, go] = useState(readRoute)
  const [small, resize] = useState(mobile)
  const [left, showLeft] = useState(!small)
  const [right, showRight] = useState(!small)
  const [modal, open] = useState<'projects' | 'diagnostics' | 'help' | 'compile'>()
  const [material, editMaterial] = useState<Kind | Entity>()
  const [previewId, preview] = useState<string>()
  const info = p.entities.find((e) => e.id === previewId)
  const [edit, editCard] = useState<Edit>()
  const scenes = useMemo(() => allScenes(p), [p])
  const usage = useMemo(() => sceneUsage(scenes), [scenes])
  const s = scenes.find((o) => encodeURIComponent(o.id) === route.id) || scenes[0]
  const materials = route.view === 'materials'
  const standalone = materials || route.view === 'notes'
  const view = s || standalone ? route.view : 'board'
  const [quick, setQuick] = useState<Note>()
  const notes = p.notes ?? []
  const changeNotes = (next: Note[], typing?: string) =>
    commit({ ...p, notes: next }, typing ? 'note:' + typing : '')
  const quickNote = () => setQuick(createNote(notes, document.documentElement.clientWidth))
  const issues = useMemo(() => diagnose(p).filter((i) => !p.ignored.includes(i.id)), [p])
  const projectDialog = () => open('projects')
  const close = () => open(undefined)
  function select(id: string, next = view, inspect = false) {
    if (view !== next) history.pushState(null, '', '#' + next + '/' + encodeURIComponent(id))
    go({ id: encodeURIComponent(id), view: next })
    if (small) {
      showLeft(false)
      showRight(inspect)
    } else if (inspect) showRight(true)
  }
  const write = (id: string) => select(id, 'write')
  const browse = () => select(s?.id ?? '', 'materials')
  function editInBoard(item: Entity | Kind) {
    preview(undefined)
    if (!materials) browse()
    editMaterial(item)
  }
  const update = (changes: Partial<Scene>, typingKey?: string) =>
    commit(
      editScene(p, s.id, changes),
      typingKey ? s.id + ':' + typingKey : 'title' in changes ? s.id + Object.keys(changes).join('') : '',
    )
  useEffect(() => {
    const watch = matchMedia('(max-width: 999px)')
    function change() {
      resize(mobile())
      showLeft(!mobile())
      showRight(!mobile())
    }
    const hash = () => {
      preview(undefined)
      editMaterial(undefined)
      go(readRoute())
    }
    watch.addEventListener('change', change)
    window.addEventListener('hashchange', hash)
    return () => {
      watch.removeEventListener('change', change)
      window.removeEventListener('hashchange', hash)
    }
  }, [])
  useEffect(() => {
    const next = '#' + view + (s ? '/' + encodeURIComponent(s.id) : '')
    if (location.hash !== next) history.replaceState(null, '', next)
  }, [view, s?.id])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]') || e.isComposing) return
      if (e.key === 'Escape' && small) {
        showLeft(false)
        showRight(false)
      }
      if ((e.target as HTMLElement).closest('input,select,textarea,[contenteditable]')) return
      if ((e.ctrlKey || e.metaKey) && ['z', 'y'].includes(e.key.toLowerCase())) {
        e.preventDefault()
        navigate(!e.shiftKey && e.key.toLowerCase() === 'z')
      }
      if (e.key === '/') {
        e.preventDefault()
        if (!standalone) {
          showLeft(true)
          if (small) showRight(false)
        }
        requestAnimationFrame(() => document.querySelector<HTMLInputElement>('.search input')?.focus())
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const loading = <div className="empty">불러오는 중…</div>
  return (
    <div className="app">
      <Header
        title={p.title}
        empty={!s}
        open={projectDialog}
        view={view}
        state={state}
        go={(v) => select(s?.id ?? '', v)}
        canUndo={canUndo}
        canRedo={canRedo}
        history={navigate}
        compile={() => open('compile')}
        left={
          !standalone && !left
            ? () => {
                showLeft(true)
                if (small) showRight(false)
              }
            : undefined
        }
        right={
          !standalone && s && !right
            ? () => {
                showRight(true)
                if (small) showLeft(false)
              }
            : undefined
        }
      />
      {state === '저장 실패' && (
        <button className="failed" onClick={() => exportProject(p)}>
          저장에 실패했습니다. 여기를 눌러 JSON으로 백업하세요.
        </button>
      )}
      <div className="workspace">
        {!standalone && small && (left || right) && (
          <button
            className="shade"
            aria-label="패널 닫기"
            onClick={() => {
              showLeft(false)
              showRight(false)
            }}
          />
        )}
        {!standalone && left && (
          <Library
            entities={p.entities}
            inspect={(e) => preview(e.id)}
            create={editInBoard}
            current={s}
            usage={usage}
            browse={browse}
            close={() => showLeft(false)}
            projects={projectDialog}
            help={() => open('help')}
          />
        )}
        <main>
          <Suspense fallback={loading}>
            {view === 'notes' ? (
              <NoteBoard notes={notes} change={changeNotes} />
            ) : materials ? (
              <MaterialBoard
                entities={p.entities}
                usage={usage}
                edit={editInBoard}
                inspect={(e) => preview(e.id)}
              />
            ) : view === 'board' ? (
              <Board
                project={p}
                scene={s}
                issues={issues.map((i) => i.sceneId)}
                select={(id) => select(id, 'board', true)}
                write={write}
                commit={commit}
                edit={editCard}
              />
            ) : view === 'write' ? (
              <Writing project={p} scene={s} onSelect={(id) => select(id)} update={update} onWrite={write} />
            ) : (
              <Timeline project={p} scene={s} onSelect={(id) => select(id)} update={update} onWrite={write} />
            )}
          </Suspense>
        </main>
        {!standalone && s && right && (
          <Inspector
            key={s.id}
            scene={s}
            project={p}
            number={scenes.indexOf(s) + 1}
            update={update}
            close={() => showRight(false)}
            writing={view === 'write'}
            write={() => write(s.id)}
            inspectEntity={(e) => preview(e.id)}
            edit={() =>
              editCard({
                scene: s,
                chapter: p.acts.flatMap((a) => a.chapters).find((c) => c.scenes.includes(s))!.id,
              })
            }
          />
        )}
      </div>
      <footer className="statusbar">
        <span>
          <Layers />
          {p.acts.length}막 · {p.acts.flatMap((a) => a.chapters).length}챕터 · {scenes.length}씬
        </span>
        <span>
          <FileText />
          {scenes.reduce((n, o) => n + count(sceneBody(o)), 0).toLocaleString()}자
        </span>
        {view !== 'notes' && (
          <button
            className="quick-note"
            aria-label="빠른 메모"
            title="빠른 메모"
            onMouseDown={(e) => e.preventDefault()}
            onClick={quickNote}
          >
            <StickyNote />
            <span>빠른 메모</span>
          </button>
        )}
        <button onClick={() => open('diagnostics')}>
          {issues.length ? <TriangleAlert /> : <CheckCircle2 />}서사 진단 <b>{issues.length}</b>
        </button>
      </footer>
      {edit && (
        <SceneForm
          project={p}
          edit={edit}
          close={() => editCard(undefined)}
          save={(next, id) => {
            commit(next)
            editCard(undefined)
            if (id) select(id)
            else if (small) showRight(false)
          }}
        />
      )}
      {info && (
        <MaterialDialog
          entity={info}
          uses={usage.get(info.id) ?? []}
          current={s}
          close={() => preview(undefined)}
          edit={() => editInBoard(info)}
          jump={(id) => {
            preview(undefined)
            select(id, 'board', true)
          }}
          link={
            s && !sceneRefs(s).includes(info.id)
              ? () => {
                  commit(linkEntity(p, s.id, info.id))
                  preview(undefined)
                }
              : undefined
          }
        />
      )}
      {material && (
        <EntityDialog
          value={material}
          onClose={() => editMaterial(undefined)}
          linked={typeof material !== 'string' && !!s && sceneRefs(s).includes(material.id)}
          sceneName={s && (s.title || '제목 없는 씬')}
          onDelete={(e) => {
            commit(removeEntity(p, e.id))
            editMaterial(undefined)
          }}
          onSave={(e, link) => {
            const next = {
              ...p,
              entities:
                typeof material === 'string'
                  ? [...p.entities, e]
                  : p.entities.map((o) => (o.id === e.id ? e : o)),
            }
            commit(link && s ? linkEntity(next, s.id, e.id) : next)
            editMaterial(undefined)
          }}
        />
      )}
      <Suspense fallback={loading}>
        {quick && (
          <NoteDialog
            title="빠른 메모"
            note={notes.find((n) => n.id === quick.id) ?? quick}
            close={() => setQuick(undefined)}
            save={(note, typing) => changeNotes(putNote(notes, note), typing)}
          />
        )}
        {modal === 'projects' && (
          <Projects
            project={p}
            onClose={close}
            onRename={(title) => commit({ ...p, title })}
            onSwitch={(next) => {
              if (state !== '저장됨') throw Error('저장이 완료된 후 작품을 전환해 주세요.')
              history.replaceState(null, '', '#board')
              switchTo(next)
            }}
          />
        )}
        {modal === 'compile' && <CompileDialog project={p} onClose={close} />}
        {modal === 'diagnostics' && (
          <DiagnosticsDialog
            project={p}
            onClose={close}
            onSelect={(id) => select(id, 'board', true)}
            onIgnore={(id) =>
              commit({
                ...p,
                ignored: p.ignored.includes(id) ? p.ignored.filter((v) => v !== id) : [...p.ignored, id],
              })
            }
          />
        )}
        {modal === 'help' && (
          <Modal title="Fablet 사용법" onClose={close}>
            <div className="guide">
              <p>
                라이브러리에서 재료에 마우스를 올리면 설정과 연결된 씬이 표시됩니다. 클릭하거나 탭하면 전체
                정보를 확인할 수 있습니다. 재료를 추가하거나 수정하려면 상단 재료 탭을 여세요.
              </p>
              <p>
                왼쪽 재료를 씬 위로 끌어 놓거나, 씬 상세의 연결된 재료에서 선택하세요. / 키로 재료를 찾을 수
                있습니다.
              </p>
              <p>
                씬을 끌어 순서를 바꾸세요. 다른 챕터의 제목에 놓으면 맨 뒤로 이동합니다. 씬 편집에서도 챕터와
                순서를 지정할 수 있습니다.
              </p>
              <p>
                씬을 두 번 누르면 집필 화면이 열립니다. 일반 본문에 자유롭게 쓰다가 인물의 선택이나 발견처럼
                따로 기억할 순간에 ‘비트로’를 누르세요. 비트에는 제목과 유형을 붙이고 완료를 표시할 수
                있습니다.
              </p>
              <p>
                원하는 위치의 + 버튼으로 일반 본문이나 비트를 넣으세요. 블록 번호를 끌거나 화살표로 옮기면
                본문과 상태 변화가 함께 이동합니다. 두 종류 모두 @로 재료를 연결할 수 있습니다.
              </p>
              <p>
                ‘구조 숨기기’를 누르면 글만 이어서 읽고 쓸 수 있습니다. 컴파일은 화면에 배치한 순서대로 본문을
                잇습니다. 요약과 비트 제목, 유형, 완료 표시는 원고에서 빠집니다.
              </p>
              <p>
                서사 진단은 입력한 상태 변화, 시점, 분량을 검사합니다. 회상 장면은 타임라인에서 세계 시간을
                지정하세요.
              </p>
              <p>
                하단의 빠른 메모를 누르면 집필 중에도 아이디어를 적을 수 있습니다. 메모 탭에서 종이 상단을
                끌어 위치를 바꾸세요. 메모는 작품과 함께 저장되고 원고에서는 빠집니다.
              </p>
              <p>
                작품은 현재 브라우저에 저장됩니다. 작품 관리에서 JSON 파일로 백업하세요. 설치는 지원
                브라우저의 앱 설치 또는 홈 화면에 추가 메뉴를 이용하세요.
              </p>
            </div>
          </Modal>
        )}
      </Suspense>
    </div>
  )
}
