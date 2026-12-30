export const kinds = {
  character: '인물',
  place: '장소',
  item: '사물',
  event: '사건',
  relation: '관계',
  rule: '규칙',
} as const
export type Kind = keyof typeof kinds
export interface Entity {
  id: string
  kind: Kind
  name: string
  description: string
  details?: Record<string, string>
  image?: string
}
export const actions = {
  get: '획득',
  lose: '분실',
  use: '사용',
  enter: '등장',
  exit: '퇴장',
  plant: '복선',
  payoff: '회수',
} as const
export interface Change {
  id: string
  action: keyof typeof actions
  entityId: string
  actorId?: string
}
export const beatTypes = ['행동', '발견', '감정', '선택', '사건', '대화', '기타'] as const
export interface StoryBlock {
  id: string
  kind: 'prose' | 'beat'
  text: string
  done: boolean
  type?: (typeof beatTypes)[number]
  body: string
  refs?: string[]
  changes?: Change[]
}
export const statuses = ['구상 중', '집필 중', '완료'] as const
export interface Scene {
  id: string
  title: string
  summary: string
  blocks: StoryBlock[]
  image?: string
  status: (typeof statuses)[number]
  refs: string[]
  pov?: string
  time?: number
  changes: Change[]
}
export interface Chapter {
  id: string
  title: string
  scenes: Scene[]
}
export interface Act {
  id: string
  title: string
  chapters: Chapter[]
}
export const noteColors = ['yellow', 'pink', 'mint', 'blue', 'violet'] as const
export interface Note {
  id: string
  text: string
  color: (typeof noteColors)[number]
  x: number
  y: number
}
export interface Project {
  version: 2
  id: string
  title: string
  entities: Entity[]
  acts: Act[]
  ignored: string[]
  notes?: Note[]
}
export type UpdateScene = (changes: Partial<Scene>, typingKey?: string) => void
export const uid = () => crypto.randomUUID()
export const allScenes = (p: Project) => p.acts.flatMap((a) => a.chapters.flatMap((c) => c.scenes))
export const count = (s: string) => Array.from(s).length
