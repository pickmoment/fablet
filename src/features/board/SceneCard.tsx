import { useState } from 'react'
import { Ellipsis, MapPin, FileText, TriangleAlert } from 'lucide-react'
import { count, type Scene, type Entity, statuses } from '../../domain/model'
import { Avatar } from '../../ui/shared'
import { sceneBody, sceneRefs } from '../../domain/beats'

export type ImageMode = 'hidden' | 'thumb' | 'cover'
interface Props {
  images: ImageMode
  scene: Scene
  number: number
  entities: Entity[]
  selected: boolean
  issue: boolean
  select: () => void
  write: () => void
  edit: () => void
  drop: (id: string, link: boolean) => void
}
export default function SceneCard({
  scene: s,
  images,
  number,
  entities,
  selected,
  issue,
  select,
  write,
  edit,
  drop,
}: Props) {
  const [hover, setHover] = useState(false)
  const refs = sceneRefs(s)
  const linked = entities.filter((e) => refs.includes(e.id))
  const body = sceneBody(s)
  const people = linked.filter((e) => e.kind === 'character')
  const place = linked.find((e) => e.kind === 'place')
  const cover = images === 'cover' && !!s.image
  const numberTag = <span className="scene-no">SC {String(number).padStart(2, '0')}</span>
  const menu = (
    <button
      className="scene-menu"
      title="씬 편집"
      onClick={(e) => {
        e.stopPropagation()
        edit()
      }}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      <Ellipsis size={17} />
    </button>
  )
  const title = (
    <h3>
      <i title={s.status} className={'dot status-' + statuses.indexOf(s.status)} />
      <span title={s.title}>{s.title || '제목 없는 씬'}</span>
      {issue && <TriangleAlert size={15} />}
    </h3>
  )
  return (
    <article
      className={'story-card' + (selected ? ' selected' : '') + (hover ? ' target' : '')}
      tabIndex={0}
      aria-label={s.title || '제목 없는 씬'}
      aria-current={selected}
      onClick={select}
      onDoubleClick={write}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget) {
          if (e.key === 'Enter') write()
          if (e.key === ' ') {
            e.preventDefault()
            select()
          }
        }
      }}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('application/x-scene', s.id)
      }}
      onDragOver={(e) => {
        e.preventDefault()
        e.stopPropagation()
        setHover(true)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setHover(false)
      }}
      onDrop={(e) => {
        e.preventDefault()
        e.stopPropagation()
        setHover(false)
        const id = e.dataTransfer.getData('application/x-material')
        drop(id || e.dataTransfer.getData('application/x-scene'), !!id)
      }}
    >
      {cover && (
        <div className="cover">
          <img draggable={false} src={s.image} alt="" />
          {numberTag}
          {menu}
        </div>
      )}
      <div className="story-copy">
        {cover ? (
          title
        ) : (
          <div className="compact-heading">
            {images === 'thumb' && s.image && <img draggable={false} src={s.image} alt="" />}
            <div>
              {numberTag}
              {title}
            </div>
            {menu}
          </div>
        )}
        <p>{s.summary || body || '씬 요약을 입력하세요.'}</p>
        <footer>
          <div className="faces">
            {people.slice(0, 3).map((e) => (
              <Avatar key={e.id} entity={e} size={24} />
            ))}
          </div>
          {place && (
            <span className="where">
              <MapPin size={13} />
              <span>{place.name}</span>
            </span>
          )}
          <span className="words">
            <FileText size={12} />
            {count(body).toLocaleString()}자
          </span>
        </footer>
      </div>
    </article>
  )
}
