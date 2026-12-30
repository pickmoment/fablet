import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import {
  AtSign,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Type,
  Scissors,
  BookOpen,
  Layers,
} from 'lucide-react'
import { allScenes, count, type StoryBlock } from '../../domain/model'
import { blockLabel, sceneBody, updateBlock, canDistribute, distributeBody } from '../../domain/beats'
import BlockList from '../beats/BlockList'
import { SoundButton } from '../sound/TypingSounds'
import { sceneIndex, type WorkspaceProps } from './context'
import { useMentions } from './Mentions'
import { ReaderSettings, useReaderSettings } from './ReaderSettings'
import './writing.css'

export function Writing(props: WorkspaceProps) {
  const [focus, setFocus] = useState(false)
  const [clean, setClean] = useState(false)
  return (
    <Writer
      clean={clean}
      setClean={setClean}
      key={props.scene.id}
      {...props}
      focus={focus}
      setFocus={setFocus}
    />
  )
}

function Writer({
  project,
  scene,
  update,
  onSelect,
  focus,
  setFocus,
  clean,
  setClean,
}: WorkspaceProps & {
  clean: boolean
  setClean: (value: boolean) => void
  focus: boolean
  setFocus: (value: boolean) => void
}) {
  const [showStyle, setShowStyle] = useState(false)
  const prefs = useReaderSettings()
  const { size, lineHeight, serif } = prefs.settings
  const tools = useRef<HTMLDivElement>(null)
  const article = useRef<HTMLElement>(null)
  const [activeId, activate] = useState<string>()
  const waiting = useRef<string | undefined>(undefined)
  const visible = (block: StoryBlock) => !clean || !!block.body.trim() || block.id === activeId
  const active = scene.blocks.find((b) => b.id === activeId) ?? scene.blocks.find(visible) ?? scene.blocks[0]
  const editor = useRef<HTMLTextAreaElement>(null)
  const mentions = useMentions(
    editor,
    { body: active.body, refs: active.refs ?? [] },
    project.entities,
    (patch) => update(updateBlock(scene, active.id, patch)),
  )
  const scenes = allScenes(project)
  const index = sceneIndex(project)
  const { position, number, act, chapter } = index.get(scene.id)!
  const manuscript = sceneBody(scene)
  const total = count(manuscript)
  const compact = count(manuscript.replaceAll(/\s/g, ''))
  const canSplit = canDistribute(scene)
  const split = () => {
    const result = distributeBody(scene)
    if (
      !result ||
      !confirm('일반 본문을 빈 줄 기준으로 나누어 위에서부터 비트에 옮길까요? 부족한 비트는 새로 만듭니다.')
    )
      return
    update(result)
    activate(undefined)
  }

  const outside = useEffectEvent((event: PointerEvent) => {
    if (!tools.current?.contains(event.target as Node)) {
      setShowStyle(false)
      mentions.close()
    }
  })
  const escape = useEffectEvent((event: KeyboardEvent) => {
    if (event.isComposing || event.key !== 'Escape' || document.querySelector('dialog[open]')) return
    if (showStyle) setShowStyle(false)
    else if (mentions.popup) mentions.close()
    else setFocus(false)
  })
  useEffect(() => {
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [])

  useLayoutEffect(() => {
    const root = article.current!
    const fields = Array.from(root.querySelectorAll('textarea'))
    const requested = waiting.current
    editor.current = fields.find((el) => el.dataset.id === (requested ?? active.id)) ?? fields[0]
    if (requested && editor.current) {
      waiting.current = undefined
      editor.current.focus()
      editor.current.scrollIntoView({ block: 'nearest' })
    }
    if (CSS.supports('field-sizing', 'content')) return
    const resize = () => {
      for (const input of root.querySelectorAll('textarea')) {
        input.style.height = 'auto'
        input.style.height = input.scrollHeight + 'px'
      }
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(root)
    return () => observer.disconnect()
  }, [scene.blocks, active, clean, size, lineHeight, serif])

  function passage(block: StoryBlock, index: number) {
    return (
      <textarea
        key={block.id}
        data-id={block.id}
        rows={1}
        aria-label={blockLabel(block, index) + ' 집필'}
        placeholder={
          clean && manuscript
            ? ''
            : block.kind === 'beat'
              ? '이 비트의 문장을 써 보세요.'
              : '여기에 본문을 쓰세요. @로 재료를 연결할 수 있어요.'
        }
        spellCheck={false}
        value={block.body}
        style={{ fontSize: size, lineHeight }}
        className={serif ? 'fw-serif' : undefined}
        onFocus={(e) => {
          editor.current = e.currentTarget
          activate(block.id)
        }}
        onChange={(e) => {
          setShowStyle(false)
          mentions.type(e.target)
          update(updateBlock(scene, block.id, { body: e.target.value }), 'block:' + block.id)
        }}
        onKeyDown={(event) => {
          mentions.onKeyDown(event)
          if (
            event.defaultPrevented ||
            event.shiftKey ||
            event.nativeEvent.isComposing ||
            event.keyCode === 229
          )
            return
          const input = event.currentTarget
          if (input.selectionStart !== input.selectionEnd) return
          const back = ['ArrowLeft', 'ArrowUp'].includes(event.key) && input.selectionStart === 0
          const forward =
            ['ArrowRight', 'ArrowDown'].includes(event.key) && input.selectionEnd === input.value.length
          if (!back && !forward) return
          const fields = Array.from(article.current!.querySelectorAll('textarea'))
          const next = fields[fields.indexOf(input) + (back ? -1 : 1)]
          if (!next) return
          event.preventDefault()
          const pos = back ? next.value.length : 0
          next.focus()
          next.setSelectionRange(pos, pos)
        }}
      />
    )
  }

  const focusLabel = focus ? '집중 모드 종료 (Esc)' : '집중 모드'
  return (
    <section className={focus ? 'fw-writing fw-focus' : 'fw-writing'} aria-label="집필">
      <header>
        <div className="fw-navigation">
          <button
            className="icon-btn"
            title="이전 씬"
            disabled={position === 1}
            onClick={() => onSelect(scenes[position - 2].id)}
          >
            <ChevronLeft size={18} />
          </button>
          <label>
            <span>
              씬 {number} <i>/ {scenes.length}</i>
            </span>
            <ChevronDown size={14} />
            <select aria-label="씬 이동" value={scene.id} onChange={(e) => onSelect(e.target.value)}>
              {project.acts.flatMap((a) =>
                a.chapters.map((c) => (
                  <optgroup label={a.title + ' · ' + c.title} key={c.id}>
                    {c.scenes.map((s) => (
                      <option key={s.id} value={s.id}>
                        {index.get(s.id)?.number}　{s.title || '제목 없는 씬'}
                      </option>
                    ))}
                  </optgroup>
                )),
              )}
            </select>
          </label>
          <button
            className="icon-btn"
            title="다음 씬"
            disabled={position === scenes.length}
            onClick={() => onSelect(scenes[position].id)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
        <div className="fw-tools" ref={tools}>
          {focus && <SoundButton />}
          <button
            className="icon-btn fw-mode"
            title={clean ? '구조 표시' : '구조 숨기기'}
            aria-label={clean ? '구조 표시' : '구조 숨기기'}
            aria-pressed={clean}
            onClick={() => {
              setShowStyle(false)
              mentions.close()
              if (!clean && !active.body.trim() && manuscript) activate(undefined)
              setClean(!clean)
              requestAnimationFrame(() => editor.current?.scrollIntoView({ block: 'nearest' }))
            }}
          >
            {clean ? <Layers size={16} /> : <BookOpen size={16} />}
            <span>{clean ? '구조 표시' : '구조 숨기기'}</span>
          </button>
          <button
            className="icon-btn"
            title="재료 연결"
            aria-expanded={!!mentions.popup}
            onClick={() => {
              setShowStyle(false)
              if (mentions.popup) mentions.close()
              else mentions.open()
            }}
          >
            <AtSign size={17} />
          </button>
          <button
            className="icon-btn"
            title="본문 표시 설정"
            aria-expanded={showStyle}
            onClick={() => {
              mentions.close()
              setShowStyle(!showStyle)
            }}
          >
            <Type size={17} />
          </button>
          <button
            className="icon-btn"
            title={focusLabel}
            aria-pressed={focus}
            onClick={() => {
              mentions.close()
              setShowStyle(false)
              setFocus(!focus)
              editor.current?.focus({ preventScroll: true })
            }}
          >
            {focus ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
          </button>
          {showStyle && <ReaderSettings {...prefs} />}
          {mentions.popup}
        </div>
      </header>
      <div className="fw-scroll">
        <article ref={article}>
          <div className="fw-path">
            <span>{act}</span>
            <ChevronRight size={14} />
            <span>{chapter}</span>
          </div>
          <input
            aria-label="씬 제목"
            className="fw-title"
            value={scene.title}
            placeholder="씬 제목"
            onChange={(e) => update({ title: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing)
                article.current?.querySelector('textarea')?.focus()
            }}
          />
          {clean ? (
            <div className="fw-continuous">
              {scene.blocks.map((block, i) => (visible(block) || block === active) && passage(block, i))}
            </div>
          ) : (
            <>
              {canSplit && (
                <div className="fw-opening">
                  <button onClick={split} title="빈 줄을 기준으로 문단을 비트에 옮깁니다">
                    <Scissors size={14} />
                    문단을 비트로 나누기
                  </button>
                </div>
              )}
              <BlockList
                project={project}
                scene={scene}
                update={update}
                renderBody={passage}
                focusBlock={(id) => {
                  waiting.current = id
                  activate(id)
                }}
              />
            </>
          )}
        </article>
      </div>
      <footer>
        <span>{scene.status}</span>
        <span>공백 제외 {compact.toLocaleString()}자</span>
        <strong>{total.toLocaleString()}자</strong>
      </footer>
    </section>
  )
}
