import { allScenes, count, type Change, type Project, type Scene } from '../../domain/model'
import { blockLabel, sceneBody } from '../../domain/beats'

export interface Issue {
  id: string
  sceneId: string
  message: string
  level: 'warning' | 'info' | 'error'
}

type Moment = Pick<Scene, 'id' | 'title' | 'refs' | 'pov' | 'changes'> & {
  blockId?: string
  label?: string
}
type Occurrence = { scene: Moment; change: Change }
type Report = (scene: Moment, key: string, level: Issue['level'], message: string) => void
type NameOf = (id: string) => string

// Keep the original scope key so ignored issues survive migration and block type changes.
function scope(moment: Moment) {
  return moment.blockId ? moment.id + ':beat:' + moment.blockId : moment.id
}

// Scene-wide changes come first. Specific references apply only at their block's position.
function moments(scene: Scene): Moment[] {
  const specific = new Set(scene.blocks.flatMap((b) => b.refs ?? []))
  const start = { ...scene, refs: scene.refs.filter((id) => !specific.has(id)) }
  const parts: Moment[] = [start]
  scene.blocks.forEach((block, i) => {
    if (!block.refs?.length && !block.changes?.length) return
    const title = block.kind === 'beat' ? block.text.trim() : ''
    const label = blockLabel(block, i) + (title ? ' ‘' + title + '’' : '')
    parts.push({
      id: scene.id,
      blockId: block.id,
      label,
      title: scene.title + ' · ' + label,
      refs: block.refs ?? [],
      changes: block.changes ?? [],
    })
  })
  return parts
}

/** Missing dates follow the narrative position. Equal dates retain reader order. */
export function worldOrder(scenes: Scene[]): Scene[] {
  return scenes
    .map((scene, index) => ({ scene, time: scene.time ?? index + 1 }))
    .sort((a, b) => a.time - b.time)
    .map(({ scene }) => scene)
}

function checkContinuity(scenes: Moment[], name: NameOf, report: Report) {
  const exited = new Map<string, Moment>()
  const inventory = new Map<string, Occurrence>()
  const firstAcquisition = new Map<string, Moment>()
  for (const scene of scenes) {
    for (const change of scene.changes) {
      if (change.action === 'get' && !firstAcquisition.has(change.entityId)) {
        firstAcquisition.set(change.entityId, scene)
      }
    }
  }

  for (const scene of scenes) {
    const checked = new Set<string>()
    const checkPresence = (id: string) => {
      const previous = exited.get(id)
      if (previous && !checked.has(id)) {
        report(
          scene,
          `absent:${id}:${previous.id}`,
          'warning',
          `‘${name(id)}’ 퇴장 후 다시 등장합니다. ‘${previous.title}’ 이후의 등장 기록을 확인하세요.`,
        )
        checked.add(id)
      }
    }
    const returning = new Set(
      scene.changes.filter((c) => c.action === 'enter' || c.action === 'get').map((c) => c.entityId),
    )
    const explicit = new Set(scene.changes.map((c) => c.entityId))
    const refs = new Set(scene.refs)
    if (scene.pov) refs.add(scene.pov)
    for (const id of refs) {
      if (!returning.has(id)) checkPresence(id)
      const prev = inventory.get(id)
      if (!checked.has(id) && !explicit.has(id) && prev?.change.action === 'lose') {
        report(
          scene,
          `missing:${id}:${prev.scene.id}`,
          'warning',
          `‘${prev.scene.title}’에서 분실한 ‘${name(id)}’이 다시 연결되어 있습니다. 재등장 시점을 확인하세요.`,
        )
      }
    }
    for (const change of scene.changes) {
      const { action, entityId: id, actorId } = change
      if (action === 'plant' || action === 'payoff') continue
      if (actorId) checkPresence(actorId)
      if (action === 'enter' || action === 'get') exited.delete(id)
      else checkPresence(id)
      if (action === 'exit') exited.set(id, scene)
      if (action === 'use' || action === 'lose') {
        const prev = inventory.get(id)
        const owner = prev?.change.actorId
        const actionName = action === 'use' ? '사용' : '분실'
        const first = firstAcquisition.get(id)
        if (prev?.change.action === 'lose') {
          report(
            scene,
            `lost:${change.id}:${prev.change.id}`,
            'error',
            `‘${prev.scene.title}’에서 분실한 ‘${name(id)}’의 ${actionName} 기록이 있습니다. 다시 획득한 시점을 확인하세요.`,
          )
        } else if (owner && actorId && owner !== actorId) {
          report(
            scene,
            `owner:${change.id}:${owner}`,
            'error',
            `‘${name(id)}’의 소유자는 ${name(owner)}입니다. ${name(actorId)}의 ${actionName} 전에 소유권이 바뀌었는지 확인하세요.`,
          )
        } else if (!prev && first && action === 'use') {
          report(
            scene,
            `early:${change.id}:${first.id}`,
            'warning',
            `‘${name(id)}’의 첫 획득 기록보다 사용 시점이 앞섭니다.`,
          )
        }
      }
      if (action === 'get' || action === 'lose') inventory.set(id, { scene, change })
    }
  }
}

function checkForeshadowing(scenes: Moment[], name: NameOf, report: Report) {
  // A flashback can precede the reveal in world time, but still come too late for the reader.
  const threads = new Map<string, { plants: Occurrence[]; early: Occurrence[] }>()
  for (const scene of scenes) {
    for (const change of scene.changes) {
      const { action, entityId } = change
      if (action !== 'plant' && action !== 'payoff') continue
      const thread = threads.get(entityId) ?? { plants: [], early: [] }
      threads.set(entityId, thread)
      if (action === 'plant') thread.plants.push({ scene, change })
      else if (!thread.plants.pop()) thread.early.push({ scene, change })
    }
  }
  for (const [id, { early, plants }] of threads) {
    for (const { scene, change } of early) {
      const later = plants.pop()
      if (later) {
        report(
          scene,
          `reversed:${change.id}:${later.change.id}`,
          'error',
          `‘${name(id)}’의 회수가 복선보다 앞섭니다. ‘${later.scene.title}’의 위치를 확인하세요.`,
        )
      } else {
        report(scene, `no-plant:${change.id}`, 'warning', `‘${name(id)}’의 회수 전에 심은 복선이 없습니다.`)
      }
    }
    for (const { scene, change } of plants) {
      report(scene, `unresolved:${change.id}`, 'warning', `‘${name(id)}’의 복선이 아직 회수되지 않았습니다.`)
    }
  }
}

function checkBalance(scenes: Scene[], name: NameOf, report: Report) {
  const lengths = scenes.map((scene) => count(sceneBody(scene).trim()))
  const written = lengths.filter(Boolean).sort((a, b) => a - b)
  const mid = Math.floor(written.length / 2)
  const median = written.length % 2 ? written[mid] : (written[mid - 1] + written[mid]) / 2
  let streak = 0
  scenes.forEach((scene, index) => {
    const { pov } = scene
    streak = pov && pov === scenes[index - 1]?.pov ? streak + 1 : 1
    if (pov && streak >= 6 && pov !== scenes[index + 1]?.pov) {
      report(scene, `pov:${pov}`, 'info', `${streak}개 씬이 연속으로 ${name(pov)} 시점입니다.`)
    }
    const length = lengths[index]
    if (written.length >= 4 && length && (length >= median * 3 || length <= median / 3)) {
      report(
        scene,
        'length',
        'info',
        `본문이 ${length.toLocaleString()}자로, 씬 분량의 중앙값(${Math.round(median).toLocaleString()}자)보다 ${length > median ? '깁니다' : '짧습니다'}.`,
      )
    }
  })
}

export function diagnose(project: Project): Issue[] {
  const scenes = allScenes(project)
  const names = new Map(project.entities.map((e) => [e.id, e.name]))
  const name = (id: string) => names.get(id) ?? '이름 없는 재료'
  const byScene = new Map(scenes.map((scene) => [scene, moments(scene)]))
  const parts = (scene: Scene) => byScene.get(scene)!
  const narrative = scenes.flatMap(parts)
  const issues = new Map<string, Issue[]>()
  const report: Report = (scene, key, level, message) => {
    const location = scope(scene)
    const group = issues.get(location) ?? []
    group.push({
      id: `${location}:${key}`,
      sceneId: scene.id,
      level,
      message: scene.label ? scene.label + ' · ' + message : message,
    })
    issues.set(location, group)
  }
  checkContinuity(worldOrder(scenes).flatMap(parts), name, report)
  checkForeshadowing(narrative, name, report)
  checkBalance(scenes, name, report)
  return narrative.flatMap((moment) => issues.get(scope(moment)) ?? [])
}
