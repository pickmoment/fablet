import { describe, expect, it } from 'vitest'
import { createBeat, createProse } from '../../domain/beats'
import type { Change, Project, Scene } from '../../domain/model'
import { compile } from './compile'
import { diagnose, worldOrder } from './diagnose'

function scene(id: string, extra: Partial<Scene> = {}): Scene {
  return {
    id,
    title: id,
    status: '구상 중',
    refs: [],
    changes: [],
    summary: '본문이 아닌 요약',
    blocks: [createProse()],
    ...extra,
  }
}

function project(...scenes: Scene[]): Project {
  return {
    id: 'book',
    title: '작품',
    version: 2,
    ignored: [],
    entities: [
      { id: 'key', kind: 'item', name: '열쇠', description: '' },
      { id: 'a', kind: 'character', name: '유진', description: '' },
      { id: 'b', kind: 'character', name: '미라', description: '' },
    ],
    acts: [{ id: 'act', title: '시작', chapters: [{ id: 'ch', title: '첫 장', scenes }] }],
  }
}

function action(action: Change['action'], actorId?: string): Change {
  return { action, actorId, entityId: 'key', id: action }
}

describe('continuity', () => {
  it('uses a stable world order without mutating the manuscript', () => {
    const scenes = [scene('a', { time: 2 }), scene('b'), scene('c', { time: 0 })]
    expect(worldOrder(scenes).map((s) => s.id)).toEqual(['c', 'a', 'b'])
    expect(scenes.map((s) => s.id)).toEqual(['a', 'b', 'c'])
  })

  it('detects use after loss, clears it on reacquisition and handles flashbacks', () => {
    const lose = scene('lose', { changes: [action('lose', 'a')] })
    const use = scene('use', { changes: [action('use', 'a')] })
    expect(diagnose(project(lose, use))).toMatchObject([{ sceneId: 'use', level: 'error' }])
    expect(diagnose(project(lose, scene('find', { changes: [action('get', 'a')] }), use))).toEqual([])
    expect(diagnose(project(lose, { ...use, time: 0 }))).toEqual([])
  })

  it('distinguishes unknown ownership from conflicting or premature use', () => {
    const use = scene('use', { changes: [action('use', 'a')] })
    const get = scene('get', { changes: [action('get', 'b')] })
    expect(diagnose(project(use))).toEqual([])
    expect(diagnose(project(get, use))[0].message).toContain('미라')
    expect(diagnose(project(use, get))[0].level).toBe('warning')
  })

  it('flags linking a lost prop even without a use event, except when recovered', () => {
    const lose = scene('lose', { changes: [action('lose')] })
    const linked = scene('linked', { refs: ['key'] })
    expect(diagnose(project(lose, linked))).toMatchObject([{ sceneId: 'linked', level: 'warning' }])
    expect(diagnose(project(lose, { ...linked, changes: [action('get')] }))).toEqual([])
  })

  it('flags an unexplained return until re-entry is recorded', () => {
    const exit = scene('exit', { changes: [{ ...action('exit'), entityId: 'a' }] })
    const returnScene = scene('again', { refs: ['a'] })
    const enter = scene('enter', { refs: ['a'], changes: [{ ...action('enter'), entityId: 'a' }] })
    const book = project(exit, returnScene, enter, scene('normal', { refs: ['a'] }))
    const issues = diagnose(book)
    expect(issues).toMatchObject([{ sceneId: 'again', level: 'warning' }])
    expect(diagnose({ ...book, ignored: [issues[0].id] })).toEqual(issues)
  })

  it('checks setup and payoff in reader order, with one issue for a reversed pair', () => {
    const plant = scene('setup', { time: 1, changes: [action('plant')] })
    const payoff = scene('payoff', { time: 2, changes: [action('payoff')] })
    expect(diagnose(project(plant, payoff))).toEqual([])
    expect(diagnose(project(payoff, plant))).toMatchObject([{ sceneId: 'payoff', level: 'error' }])
    expect(diagnose(project(plant))).toMatchObject([{ sceneId: 'setup', level: 'warning' }])
    expect(diagnose(project(payoff))).toMatchObject([{ sceneId: 'payoff', level: 'warning' }])
  })

  it('orders diagnostics across prose and beats, counting unannotated blocks and hiding prose titles', () => {
    const opening = createProse('첫 문단')
    const payoff = { ...createProse(), text: '숨은 제목', changes: [action('payoff')] }
    const use = { ...createBeat('문을 연다'), changes: [action('use')] }
    const setup = { ...createBeat('단서'), changes: [action('get'), action('plant')] }
    const draft = scene('s', { blocks: [opening, payoff, use, setup] })
    const issues = diagnose(project(draft))
    expect(issues).toHaveLength(2)
    expect(issues[0].message).toContain('본문 2')
    expect(issues[0].message).toContain('비트 4 ‘단서’')
    expect(issues[0].message).not.toContain('숨은 제목')
    expect(issues[1].message).toContain('비트 3 ‘문을 연다’')
    expect(diagnose(project({ ...draft, blocks: [opening, setup, payoff, use] }))).toEqual([])
  })

  it('keeps ignored issues attached to their block when its type or position changes', () => {
    const loss = { ...createProse(), changes: [action('lose')], refs: ['key'] }
    const linked = { ...createBeat('문 앞'), refs: ['key'] }
    const draft = scene('s', { refs: ['key'], blocks: [loss, linked] })
    const [issue] = diagnose(project(draft))
    expect(issue.message).toContain('비트 2 ‘문 앞’')
    expect(issue.message).toContain('본문 1')
    draft.blocks = [loss, createProse(), { ...linked, kind: 'prose' }]
    const next = diagnose(project(draft))
    expect(next).toHaveLength(1)
    expect(next[0].id).toBe(issue.id)
    expect(next[0].message).toContain('본문 3')
    expect(next[0].message).not.toContain('문 앞')
  })

  it('reports a single POV streak and a length outlier, skipping blank scenes', () => {
    const scenes = ['', '문장', '문장', '길이가 긴 문장', '문장', '문장', '문장'].map((body, i) =>
      scene(String(i), { blocks: [createProse(body)], pov: 'a' }),
    )
    expect(diagnose(project(...scenes))).toMatchObject([
      { sceneId: '3', level: 'info' },
      { sceneId: '6', level: 'info' },
    ])
  })
})

describe('compile', () => {
  const work = project(
    scene('first', { blocks: [createProse('\n  첫 줄\r\n\r\n두 번째 줄\n')], time: 2 }),
    scene('empty', { blocks: [createProse('  \n  ')] }),
    scene('last', { blocks: [createProse('마지막 줄')], status: '완료', time: 1 }),
  )

  it('exports only bodies in narrative order and preserves paragraph indentation', () => {
    expect(compile(work)).toEqual({ text: '  첫 줄\n\n두 번째 줄\n\n마지막 줄', sceneCount: 2 })
  })

  it('interleaves prose and beat bodies, omitting metadata and empty blocks', () => {
    const first = { ...createBeat('요약'), body: '발자국이 들렸다.' }
    const second = { ...createProse('문이 열렸다.'), text: '숨은 제목', done: true }
    const third = { ...createBeat('결말'), body: '아무도 없었다.' }
    const draft = scene('s', { blocks: [first, second, createBeat('메모만'), third] })
    expect(compile(project(draft))).toEqual({
      text: '발자국이 들렸다.\n\n문이 열렸다.\n\n아무도 없었다.',
      sceneCount: 1,
    })
  })

  it('optionally adds Markdown headings only for sections that have output', () => {
    const book = structuredClone(work)
    book.acts[0].chapters.unshift({
      id: 'empty',
      title: '초안',
      scenes: [scene('draft', { blocks: [createProse('미완료')] })],
    })
    expect(compile(book, { headings: true, format: 'md', completedOnly: true })).toEqual({
      text: '# 시작\n\n## 첫 장\n\n마지막 줄',
      sceneCount: 1,
    })
    expect(compile(project(), { headings: true })).toEqual({ text: '', sceneCount: 0 })
  })
})
