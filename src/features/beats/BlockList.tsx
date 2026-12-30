import { Fragment, useState, type ReactNode } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Check,
  ListChecks,
  Plus,
  GripVertical,
  SquarePen,
  ArrowLeftRight,
  AlignLeft,
} from 'lucide-react'
import { actions, type StoryBlock, type Scene, type Project, type UpdateScene } from '../../domain/model'
import { convertBlock, createBeat, createProse, moveBlock, updateBlock } from '../../domain/beats'
import BlockDialog from './BlockDialog'
import './beats.css'

interface Props {
  scene: Scene
  project: Project
  update: UpdateScene
  renderBody?: (block: StoryBlock, index: number) => ReactNode
  focusBlock?: (id: string) => void
}

function Insertion({
  position,
  add,
  last,
}: {
  position: number
  last?: boolean
  add: (kind: StoryBlock['kind'], position: number) => void
}) {
  return (
    <div
      className={'block-insert' + (last ? ' at-end' : '')}
      role="group"
      aria-label={last ? '맨 뒤에 추가' : position + 1 + '번 블록 앞에 추가'}
    >
      <button onClick={() => add('prose', position)}>
        <Plus size={14} />
        일반 본문
      </button>
      <button onClick={() => add('beat', position)}>
        <Plus size={14} />
        비트
      </button>
    </div>
  )
}

export default function BlockList({ scene, project, update, renderBody, focusBlock }: Props) {
  const [editing, edit] = useState<{ initial: StoryBlock; insertAt?: number; converting?: boolean }>()
  const [over, target] = useState<string>()
  const { blocks } = scene
  const beats = blocks.filter((b) => b.kind === 'beat')
  function move(from: number, to: number) {
    const ordered = moveBlock(blocks, from, to)
    if (ordered !== blocks) update({ blocks: ordered })
  }
  function insert(block: StoryBlock, at: number) {
    update({ blocks: [...blocks.slice(0, at), block, ...blocks.slice(at)] })
    focusBlock?.(block.id)
  }
  function add(kind: StoryBlock['kind'], at: number) {
    if (kind === 'prose') return insert(createProse(), at)
    edit({ initial: createBeat(), insertAt: at })
  }
  function convert(block: StoryBlock) {
    const next = convertBlock(block)
    if (next.kind === 'beat' && !next.text) return edit({ initial: next, converting: true })
    update(updateBlock(scene, block.id, next))
  }
  const name = (id: string) => project.entities.find((e) => e.id === id)?.name
  return (
    <section className={renderBody ? 'beat-list beat-pages' : 'beat-list beat-outline'}>
      {!renderBody && (
        <div className="detail-heading">
          <ListChecks />
          <h3>씬 구성</h3>
          <small>
            비트 {beats.filter((b) => b.done).length}/{beats.length}
          </small>
          <button className="icon-btn" title="비트 추가" onClick={() => add('beat', blocks.length)}>
            <Plus />
          </button>
        </div>
      )}
      {blocks.map((block, index) => {
        const prose = block.kind === 'prose'
        const label = prose ? '일반 본문' : '비트'
        const conversion = prose ? '비트로 전환' : '일반 본문으로 전환'
        return (
          <Fragment key={block.id}>
            {renderBody && <Insertion position={index} add={add} />}
            <div
              className={'beat-block' + (over === block.id ? ' beat-over' : '')}
              data-kind={block.kind}
              onDragOver={(e) => {
                if (
                  !e.dataTransfer.types.some(
                    (type) => type === 'application/x-story-block' || type === 'application/x-material',
                  )
                )
                  return
                e.preventDefault()
                e.stopPropagation()
                target(block.id)
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) target(undefined)
              }}
              onDrop={(e) => {
                const id = e.dataTransfer.getData('application/x-material')
                const source = e.dataTransfer.getData('application/x-story-block')
                if (!id && !source) return
                e.preventDefault()
                e.stopPropagation()
                target(undefined)
                if (id) {
                  if (name(id) && !block.refs?.includes(id))
                    update(updateBlock(scene, block.id, { refs: [...(block.refs ?? []), id] }))
                } else
                  move(
                    blocks.findIndex((b) => b.id === source),
                    index,
                  )
              }}
            >
              <div className="beat-row">
                {renderBody && (
                  <span
                    className="beat-handle"
                    draggable
                    title="블록 순서 이동"
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = 'move'
                      e.dataTransfer.setData('application/x-story-block', block.id)
                    }}
                    onDragEnd={() => target(undefined)}
                  >
                    <GripVertical size={16} />
                    {String(index + 1).padStart(2, '0')}
                  </span>
                )}
                {prose ? (
                  <AlignLeft className="prose-symbol" size={16} />
                ) : (
                  <button
                    className="beat-check"
                    role="checkbox"
                    aria-checked={block.done}
                    aria-label={block.text + ' 완료'}
                    onClick={() => update(updateBlock(scene, block.id, { done: !block.done }))}
                  >
                    {block.done && <Check size={12} strokeWidth={3.2} />}
                  </button>
                )}
                <button
                  className="beat-open"
                  title={(prose ? label : block.text) + ' 편집'}
                  onClick={() => edit({ initial: block })}
                >
                  {prose ? (
                    <span className="prose-name">
                      {renderBody ? label : block.body.trim().slice(0, 60) || '빈 본문'}
                    </span>
                  ) : (
                    <>
                      <small className="beat-type" data-kind={block.type}>
                        {block.type ?? '기타'}
                      </small>
                      <span>{block.text || '제목 없는 비트'}</span>
                    </>
                  )}
                  {renderBody && <SquarePen size={13} />}
                </button>
                <div className="beat-order">
                  {renderBody && (
                    <button
                      className="block-convert"
                      title={conversion}
                      aria-label={conversion}
                      onClick={() => convert(block)}
                    >
                      <ArrowLeftRight size={14} />
                      <span>{prose ? '비트로' : '본문으로'}</span>
                    </button>
                  )}
                  <button
                    title={label + ' 위로 이동'}
                    disabled={!index}
                    onClick={() => move(index, index - 1)}
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    title={label + ' 아래로 이동'}
                    disabled={index === blocks.length - 1}
                    onClick={() => move(index, index + 1)}
                  >
                    <ArrowDown size={15} />
                  </button>
                </div>
              </div>
              {renderBody && (
                <>
                  {(!!block.refs?.length || !!block.changes?.length) && (
                    <button className="beat-context" onClick={() => edit({ initial: block })}>
                      {block.refs?.map((id) => (
                        <span key={id}>{name(id)}</span>
                      ))}
                      {block.changes?.map((change) => (
                        <b key={change.id}>
                          {change.actorId && name(change.actorId) + ' → '}
                          {name(change.entityId)} {actions[change.action]}
                        </b>
                      ))}
                    </button>
                  )}
                  {renderBody(block, index)}
                </>
              )}
            </div>
          </Fragment>
        )
      })}
      {renderBody && <Insertion last position={blocks.length} add={add} />}
      {editing && (
        <BlockDialog
          scene={scene}
          project={project}
          initial={editing.initial}
          converting={editing.converting}
          close={() => edit(undefined)}
          save={(block) => {
            if (editing.insertAt !== undefined) insert(block, editing.insertAt)
            else update(updateBlock(scene, block.id, block))
            edit(undefined)
          }}
          remove={
            editing.insertAt === undefined && !editing.converting
              ? () => {
                  const rest = blocks.filter((b) => b.id !== editing.initial.id)
                  update({ blocks: rest.length ? rest : [createProse()] })
                  edit(undefined)
                }
              : undefined
          }
        />
      )}
    </section>
  )
}
