import { IDBFactory } from 'fake-indexeddb'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { allScenes, type Project } from '../domain/model'
import { deleteProject, imageFromFile, importProject, listProjects, loadProject, saveProject } from '.'
import { parseProject } from './snapshot'

function fixture(): Project {
  return {
    version: 2,
    id: 'book',
    title: '유리 정원',
    ignored: [],
    entities: [
      { id: 'el', name: '엘', kind: 'character', description: '', image: 'art/el.webp' },
      { id: 'key', name: '열쇠', kind: 'item', description: '' },
    ],
    acts: [
      {
        id: 'a',
        title: '시작',
        chapters: [
          {
            id: 'c',
            title: '첫 장',
            scenes: [
              {
                id: 's',
                title: '',
                summary: '',
                status: '집필 중',
                refs: ['el', 'key'],
                time: 2,
                pov: 'el',
                blocks: [
                  { id: 'p', kind: 'prose', text: '', done: false, body: '문이 열렸다.' },
                  { id: 'b', kind: 'beat', text: '발견', done: false, body: '' },
                ],
                changes: [{ id: 'o', entityId: 'key', actorId: 'el', action: 'get' }],
              },
            ],
          },
        ],
      },
    ],
  }
}

function legacyFixture(
  body = '  문이 열렸다.\r\n',
  beats: unknown[] = [{ id: 'b', text: '발견', done: true }],
) {
  const data = fixture()
  const { blocks: _, ...scene } = allScenes(data)[0]
  const chapter = data.acts[0].chapters[0]
  return {
    ...data,
    version: 1,
    acts: [{ ...data.acts[0], chapters: [{ ...chapter, scenes: [{ ...scene, body, beats }] }] }],
  }
}

const file = (data: unknown) => new File([JSON.stringify(data)], 'story.json')

beforeEach(() => vi.stubGlobal('indexedDB', new IDBFactory()))
afterEach(() => vi.unstubAllGlobals())

describe('local projects', () => {
  it('keeps an independent snapshot and a compact catalog in sync without OPFS', async () => {
    const project = fixture()
    expect(await loadProject(project.id)).toBeUndefined()
    await saveProject(project)
    project.title = '벽 너머'
    expect(await loadProject(project.id)).toEqual(fixture())
    await saveProject(project)
    await saveProject({ ...project, id: 'other' })
    await deleteProject('other')
    expect(await loadProject('other')).toBeUndefined()
    expect(await loadProject(project.id)).toEqual(project)
    expect(await listProjects()).toEqual([{ id: 'book', title: '벽 너머', updated: expect.any(Number) }])
  })

  it('rolls back the catalog write if the document cannot be cloned', async () => {
    const data = Object.assign(fixture(), { unserializable: () => {} })
    await expect(saveProject(data)).rejects.toThrow()
    expect(await listProjects()).toEqual([])
  })

  function mockOPFS() {
    const files = new Map<string, File>()
    const dir = {
      async getFileHandle(name: string, options?: { create: boolean }) {
        if (!options?.create && !files.has(name)) throw new DOMException('', 'NotFoundError')
        return {
          async getFile() {
            return files.get(name)
          },
          async createWritable() {
            let text = ''
            return {
              async write(value: string) {
                text = value
              },
              async close() {
                files.set(name, new File([text], name))
              },
            }
          },
        }
      },
      async removeEntry(name: string) {
        files.delete(name)
      },
    }
    vi.stubGlobal('navigator', {
      storage: { getDirectory: async () => ({ getDirectoryHandle: async () => dir }) },
    })
    return files
  }

  it('repairs a missing IndexedDB record from OPFS and removes both copies on delete', async () => {
    const files = mockOPFS()
    await saveProject(fixture())
    expect(files.size).toBe(1)
    vi.stubGlobal('indexedDB', new IDBFactory())
    expect(await loadProject('book')).toEqual(fixture())
    expect(await listProjects()).toHaveLength(1)
    await deleteProject('book')
    expect(files.size).toBe(0)
    expect(await loadProject('book')).toBeUndefined()
  })

  it('upgrades the stored v1 document and mirror once without changing its last edit time', async () => {
    const files = mockOPFS()
    await saveProject(fixture())
    const catalog = await listProjects()
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('fablet')
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('projects', 'readwrite')
      tx.objectStore('projects').put(legacyFixture())
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
    })
    db.close()
    const migrated = await loadProject('book')
    expect(migrated?.version).toBe(2)
    expect(migrated?.acts[0].chapters[0].scenes[0].blocks[0].body).toBe('  문이 열렸다.\r\n')
    expect(JSON.parse(await files.get('book.json')!.text())).toEqual(migrated)
    files.clear()
    expect(await loadProject('book')).toEqual(migrated)
    expect(files.size).toBe(0)
    expect(await listProjects()).toEqual(catalog)
  })

  it('recovers a legacy OPFS snapshot into v2 in both stores', async () => {
    const files = mockOPFS()
    files.set('book.json', file(legacyFixture()))
    const copy = await loadProject('book')
    expect(copy?.version).toBe(2)
    expect(JSON.parse(await files.get('book.json')!.text())).toEqual(copy)
    files.clear()
    expect(await loadProject('book')).toEqual(copy)
  })
})

describe('project import', () => {
  it('migrates old checklist and detailed beats in order after free prose', async () => {
    const detail = {
      id: 'latest',
      text: '회전',
      done: false,
      type: '행동',
      body: '열쇠가 돌아갔다.',
      refs: ['key', 'el'],
      changes: [{ id: 'use', entityId: 'key', actorId: 'el', action: 'use' }],
    }
    const legacy = legacyFixture('  첫 줄.\r\n두 번째 줄.  ', [
      { id: 'old', text: '첫 장면', done: true },
      detail,
    ])
    const restored = await importProject(file(legacy))
    const [scene] = allScenes(restored)
    expect(restored.version).toBe(2)
    expect(restored.id).not.toBe(legacy.id)
    expect(scene).not.toHaveProperty('beats')
    expect(scene).not.toHaveProperty('body')
    expect(scene.blocks).toEqual([
      { id: expect.any(String), kind: 'prose', body: '  첫 줄.\r\n두 번째 줄.  ', text: '', done: false },
      { id: 'old', kind: 'beat', text: '첫 장면', done: true, body: '' },
      { ...detail, kind: 'beat' },
    ])
    expect(parseProject(restored)).toEqual(restored)
  })

  it('does not add a blank opening passage unless a v1 scene would otherwise be empty', () => {
    const [outline] = allScenes(parseProject(legacyFixture('')))
    expect(outline.blocks.map((b) => b.kind)).toEqual(['beat'])
    const [blank] = allScenes(parseProject(legacyFixture('', [])))
    expect(blank.blocks).toMatchObject([{ kind: 'prose', body: '' }])
  })

  it('rejects invalid v2 blocks and broken links in either version', () => {
    const data = fixture()
    const [scene] = allScenes(data)
    const [block] = scene.blocks
    for (const blocks of [
      [],
      [{ ...block, kind: 'note' }],
      [{ ...block, body: undefined }],
      [block, block],
    ]) {
      expect(() =>
        parseProject({
          ...data,
          acts: [{ id: 'a', title: '', chapters: [{ id: 'c', title: '', scenes: [{ ...scene, blocks }] }] }],
        }),
      ).toThrow()
    }
    block.refs = ['key']
    block.changes = [{ id: 'missing', action: 'use', entityId: 'key', actorId: 'el' }]
    expect(() => parseProject(data)).toThrow('연결')
    expect(() => parseProject(legacyFixture('', [block]))).toThrow('연결')
  })

  it('keeps optional definition fields alongside older entries through JSON and IndexedDB', async () => {
    const data = fixture()
    data.entities[0].details = { goal: '동생을 찾는다.', voice: '말끝을 흐린다.' }
    const imported = await importProject(file(data))
    await saveProject(imported)
    expect((await loadProject(imported.id))?.entities).toEqual(data.entities)
  })
  it('assigns a fresh project ID while preserving all links and Korean prose', async () => {
    const restored = await importProject(file(fixture()))
    expect(restored.id).not.toBe('book')
    expect(restored).toEqual({ ...fixture(), id: restored.id })
  })

  it('rejects malformed JSON, unknown versions, duplicate IDs and broken references', async () => {
    await expect(importProject(new File(['{'], 'broken.json'))).rejects.toThrow('JSON')
    await expect(importProject(file({ ...fixture(), version: 3 }))).rejects.toThrow('버전')
    const data = fixture()
    data.acts.push(...data.acts)
    await expect(importProject(file(data))).rejects.toThrow('ID')
    const broken = fixture()
    allScenes(broken)[0].changes[0].entityId = 'missing'
    await expect(importProject(file(broken))).rejects.toThrow('연결')
  })

  it('allows only bundled and embedded images', async () => {
    const data = fixture()
    data.entities[0].image = 'data:image/webp;base64,AAAA'
    await expect(importProject(file(data))).resolves.toBeDefined()
    data.entities[0].image = 'https://example.org/cover.png'
    await expect(importProject(file(data))).rejects.toThrow()
    await expect(imageFromFile(file(data))).rejects.toThrow('이미지')
  })
})
