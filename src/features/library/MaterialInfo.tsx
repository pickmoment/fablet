import { useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { ArrowUpRight, Link2, Pencil, Plus } from 'lucide-react'
import { kinds, type Entity, type Scene } from '../../domain/model'
import { sceneRefs } from '../../domain/beats'
import { Avatar } from '../../ui/shared'
import Modal from '../../ui/Modal'
import { answersFor, type Usage } from './materialIndex'
import './materialInfo.css'

interface InfoProps {
  entity: Entity
  uses: Usage[]
  current?: Scene
  jump?: (id: string) => void
}
function MaterialInfo({ entity, uses, current, jump }: InfoProps) {
  const answers = answersFor(entity)
  const visible = jump ? uses : uses.slice(0, 3)
  return (
    <div className="material-info">
      <div className="mi-top">
        <Avatar entity={entity} size={44} />
        <div>
          <small className={entity.kind}>{kinds[entity.kind]}</small>
          <h3>{entity.name}</h3>
        </div>
        {current && sceneRefs(current).includes(entity.id) && <span>현재 씬</span>}
      </div>
      {entity.description && <p>{entity.description}</p>}
      {answers.length > 0 && (
        <dl>
          {answers.map(({ label, value }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <section>
        <h4>
          <Link2 size={14} />
          연결된 씬 {uses.length}개
        </h4>
        {visible.map(({ scene, number }) => {
          const text = (
            <>
              <small>SC {String(number).padStart(2, '0')}</small>
              <span>{scene.title || '제목 없는 씬'}</span>
            </>
          )
          return jump ? (
            <button key={scene.id} onClick={() => jump(scene.id)}>
              {text}
              <ArrowUpRight size={14} />
            </button>
          ) : (
            <div key={scene.id}>{text}</div>
          )
        })}
        {visible.length < uses.length && <small>외 {uses.length - visible.length}개</small>}
      </section>
    </div>
  )
}

interface TooltipProps extends InfoProps {
  anchor: HTMLElement
  hide: () => void
  keep: () => void
  leave: () => void
}
export function MaterialTooltip({ anchor, hide, keep, leave, ...info }: TooltipProps) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const tip = ref.current!
    const rect = anchor.getBoundingClientRect()
    const x = Math.min(rect.right + 10, innerWidth - tip.offsetWidth - 12)
    const y = Math.max(12, Math.min(rect.top - 12, innerHeight - tip.offsetHeight - 12))
    tip.style.left = x + 'px'
    tip.style.top = y + 'px'
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        hide()
      }
    }
    const scroll = (e: Event) => {
      if (!tip.contains(e.target as Node)) hide()
    }
    window.addEventListener('keydown', escape, true)
    window.addEventListener('resize', hide)
    window.addEventListener('scroll', scroll, true)
    window.addEventListener('blur', hide)
    return () => {
      window.removeEventListener('keydown', escape, true)
      window.removeEventListener('resize', hide)
      window.removeEventListener('scroll', scroll, true)
      window.removeEventListener('blur', hide)
    }
  }, [anchor, hide, info.entity])
  return createPortal(
    <div
      id="material-tooltip"
      ref={ref}
      role="tooltip"
      className="material-tooltip"
      onPointerEnter={keep}
      onPointerLeave={leave}
    >
      <MaterialInfo {...info} />
      <div className="mi-hint">재료를 누르면 전체 정보를 볼 수 있어요.</div>
    </div>,
    document.body,
  )
}

interface DialogProps extends InfoProps {
  edit: () => void
  link?: () => void
  close: () => void
}
export function MaterialDialog({ close, link, edit, ...info }: DialogProps) {
  return (
    <Modal title="재료 정보" onClose={close}>
      <MaterialInfo {...info} />
      <div className="actions mi-actions">
        {link && (
          <button className="btn" onClick={link}>
            <Plus />
            현재 씬에 연결
          </button>
        )}
        <button className="btn primary" onClick={edit}>
          <Pencil />
          재료 보드에서 편집
        </button>
      </div>
    </Modal>
  )
}
