import { type Project, type Kind, type Scene, type StoryBlock, uid } from './model'
import { createBeat, createProse } from './beats'
import { newScene } from './factory'

const definitions: Record<string, Record<string, string>> = {
  aria: {
    goal: '자신의 이름을 부르는 목소리의 주인을 찾는다.',
    obstacle: '숲의 부름에 대답하면 돌아올 길을 잃는다.',
    voice: '낯선 사람을 만나면 손안의 열쇠를 매만진다.',
  },
  kael: { goal: '호수 밑에 남겨진 가족의 흔적을 찾는다.', secret: '여덟 살까지 물밑 도시에서 살았다.' },
  lyra: {
    goal: '호수 아래로 통하는 계단을 다시 연다.',
    voice: '상대가 누군지 확신할 때까지 이름을 틀리게 부른다.',
  },
  orren: {
    goal: '왕국의 이름을 새로 정할 사람을 기다린다.',
    secret: '열세 번째 종이 울리는 시간을 알고 있다.',
  },
  wood: {
    senses: '바람이 멎으면 나무마다 서로 다른 목소리가 난다.',
    danger: '이름을 불러도 대답해서는 안 된다.',
  },
  keep: { access: '성벽의 그림자가 강을 건널 때 물 위로 길이 난다.' },
  lake: { history: '한때 카엘의 가족이 살던 도시가 잠겨 있다.' },
  ruins: { layout: '덩굴로 뒤덮인 돌 아치 너머에 길이 숨어 있다.' },
  key: { owner: '아리아가 숲의 가문비나무 아래에서 발견한다.' },
  map: { use: '눈이 녹아 떨어진 자리에 산을 가로지르는 길이 나타난다.' },
}
const materials: [Kind, string, string, string, string?][] = [
  ['character', 'aria', '아리아', '주인공', 'p0'],
  ['character', 'kael', '카엘', '왕실 기사', 'p1'],
  ['character', 'lyra', '리라', '마법사', 'p2'],
  ['character', 'orren', '오르엔', '기록관', 'p3'],
  ['place', 'wood', '속삭임의 숲', '잊힌 이들의 목소리가 나무 사이를 떠돈다.', 's1'],
  ['place', 'keep', '황혼의 성', '해 질 무렵에만 문이 열린다.', 's2'],
  ['place', 'lake', '달빛 호수', '물 아래 잠든 도시가 보이는 곳.', 's3'],
  ['place', 'ruins', '고대 유적', '왕국의 경계를 지키던 관문.', 's4'],
  ['item', 'key', '은빛 열쇠', '손에 쥐면 낯선 목소리가 들린다.'],
  ['item', 'map', '낡은 지도', '물에 젖으면 새로운 길이 드러난다.'],
  ['item', 'seal', '왕가의 인장', '사라진 왕국의 문장.'],
  ['event', 'bell', '열세 번째 종소리', '탑의 종이 한 번 더 울리고 북문이 닫혔다.'],
  ['relation', 'oath', '기사의 맹세', '카엘이 아리아를 지키기로 약속했다.'],
  ['rule', 'night', '황혼의 법칙', '지는 해가 물에 닿을 때 두 세계가 연결된다.'],
]
type Row = [string, string, string, string, string[], Scene['status'], string[]]
const rows: Row[] = [
  [
    '숲의 속삭임',
    '아리아는 금지된 숲에서 자신의 이름을 부르는 낯선 목소리를 듣는다.',
    'aria wood key',
    '발걸음을 멈추자 소리도 멎었다. 바람 한 점 없는 숲에서 나뭇잎이 일제히 뒤집혔다.',
    ['숲의 경계를 넘는 아리아', '이름을 부르는 목소리', '나무 아래에서 열쇠 발견'],
    '완료',
    ['get key aria', 'plant key'],
  ],
  [
    '황혼의 성',
    '성문 앞에서 마주친 기사 카엘은 열쇠에 얽힌 오래된 전설을 들려준다.',
    'aria kael keep key',
    '성벽의 그림자가 강 건너편에 닿자 물 위로 길이 났다. 그 끝에 기사가 서 있었다.\n\n“거기서 한 걸음만 더 오면 돌아갈 수 없어.”\n\n그는 내 얼굴을 보고도 미동이 없었다. 그러나 손바닥을 펼쳐 보이자 검을 쥔 손에서 힘이 빠졌다.',
    ['성문이 열리다', '카엘과의 첫 만남', '열쇠의 전설'],
    '집필 중',
    ['enter kael'],
  ],
  [
    '달빛 아래의 약속',
    '호수를 건너던 두 사람은 물속에 잠긴 도시를 보고 비밀을 나누기로 한다.',
    'kael aria lake oath',
    '배가 호수 한가운데 이르렀을 때 아리아가 난간 너머를 가리켰다. 물밑에 수백 개의 불빛이 켜져 있었다.\n\n“저기에 아직도 사람이 살아요?”\n\n카엘은 노를 거두었다. 그중 하나는 그가 여덟 살까지 살던 집이었다.',
    ['호수 횡단', '물밑의 불빛', '두 사람의 맹세'],
    '구상 중',
    [],
  ],
  [
    '무너진 관문',
    '유적을 지키던 리라가 나타나 사라진 왕국으로 가는 지도를 건넨다.',
    'aria lyra ruins map',
    '아치 너머에 선 여자는 두 번이나 내 이름을 틀렸다. 세 번째에야 제대로 부르더니, 그제야 안심했다는 듯 웃었다.\n\n“네가 마지막이구나.”\n\n그녀가 건넨 지도에는 길도 땅도 없었다. 종이 한가운데 검은 점 하나가 빠르게 뛰고 있었다.',
    ['유적에 도착', '리라의 경고', '지도를 받다'],
    '집필 중',
    ['get map aria'],
  ],
  [
    '얼어붙은 경계',
    '눈보라에 갇힌 일행은 지도에서 지워진 북쪽 길의 흔적을 발견한다.',
    'lyra aria kael map',
    '눈이 녹아 떨어진 자리마다 가느다란 먹선이 돋았다. 리라는 지도를 두 손으로 받쳐 들고 산등성이와 번갈아 보았다.\n\n능선을 넘는 길은 없었다. 선은 산의 한가운데를 가로질렀다.',
    ['폭설로 고립', '지도의 변화'],
    '구상 중',
    ['lose map aria'],
  ],
  [
    '열세 번째 종소리',
    '해가 저물자 성의 종이 울리고 봉인된 기록실의 문이 열린다.',
    'kael orren keep key bell',
    '열두 번을 세었다. 종지기가 밧줄을 놓았고, 새들이 첨탑으로 돌아왔다.\n\n그리고 한 번 더.\n\n탑 아래에서 오르엔이 기다렸다는 듯 문을 열었다. 그의 뒤로 책장들이 끝없이 늘어서 있었다.',
    ['종탑의 이상 징후', '기록관과 대면'],
    '구상 중',
    ['plant bell'],
  ],
  [
    '다시, 숲으로',
    '아리아는 지도를 펼쳐 처음 목소리를 들었던 나무를 찾아간다.',
    'aria wood map key',
    '숲은 여전히 그대로였지만 나무들은 더 이상 말을 걸지 않았다. 지도의 검은 점이 멈춘 곳에서 나는 땅에 귀를 댔다. 규칙적으로 돌아가는 작은 톱니 소리가 들렸다.',
    ['숲으로 돌아가다', '나무의 비밀'],
    '구상 중',
    ['use map aria', 'payoff key'],
  ],
  [
    '잠든 도시',
    '리라는 수면에 비친 달을 따라 잠든 도시로 향하는 길을 연다.',
    'lyra kael lake',
    '달이 호수 밑바닥에 가 닿았다. 리라는 뱃전을 붙든 손을 놓고 물 위에 발을 디뎠다. 신발 밑에서 돌계단이 하나씩 솟아났다.\n\n이번에는 카엘도 망설이지 않았다.',
    ['물 위의 계단', '빛을 따라가다'],
    '구상 중',
    [],
  ],
  [
    '마지막 황혼',
    '돌아온 아리아는 왕국의 운명을 바꿀 마지막 선택 앞에 선다.',
    'aria kael orren keep seal',
    '오르엔이 붉은 밀랍 위로 인장을 내밀었다. 창밖으로 해가 지고 있었다.\n\n내가 해야 할 일은 단 하나였다. 이 나라에 새로운 이름을 붙이는 것. 나는 오래전 숲에서 들었던 목소리를 떠올렸다.',
    ['인장의 주인', '새로운 이름'],
    '구상 중',
    [],
  ],
]
export function sampleProject(): Project {
  const scenes: Scene[] = rows.map(([title, summary, ids, body, steps, status, events], i) => {
    const refs = ids.split(' ')
    return {
      ...newScene(title),
      summary,
      refs,
      pov: refs[0],
      image: 'art/s' + (i + 1) + '.webp',
      status,
      blocks: [
        ...(i ? [createProse(body)] : []),
        ...steps.map((text, n) => ({
          ...createBeat(text),
          type: (['행동', '발견', '선택'] as const)[n],
          done: n < (i === 0 ? 2 : status === '집필 중' ? 1 : 0),
        })),
      ],
      changes: events.map((e) => {
        const [action, entityId, actorId] = e.split(' ')
        return { id: uid(), action: action as Scene['changes'][number]['action'], entityId, actorId }
      }),
    }
  })
  const first = scenes[0]
  const passages: Partial<StoryBlock>[] = [
    {
      type: '행동',
      body: '나는 금줄을 들어 올려 숲으로 들어섰다. 등 뒤에서 발자국 소리가 하나 더 들렸다.',
      refs: ['aria', 'wood'],
    },
    {
      type: '감정',
      body: '아리아.\n\n열 걸음마다 나무가 하나씩 내 이름을 불렀다. 대답하면 돌아갈 길을 잃는다는 말이 떠올라 나는 입술을 깨물었다.',
      refs: ['aria'],
    },
    {
      type: '발견',
      body: '가문비나무 뿌리 사이에서 은빛 열쇠가 빛났다. 그것을 집어 드는 순간 숲이 조용해졌다.',
      refs: ['aria', 'key'],
      changes: first.changes,
    },
  ]
  first.changes = []
  first.blocks = first.blocks.map((b, i) => ({ ...b, ...passages[i] }))
  first.blocks.splice(1, 0, createProse(rows[0][3]))
  return {
    version: 2,
    id: uid(),
    title: '잊혀진 왕국',
    notes: [
      {
        id: uid(),
        color: 'yellow',
        x: 52,
        y: 52,
        text: '숲은 대체 누구의 목소리로 아리아를 부를까?\n\n어릴 적 녹음해 둔 자기 목소리라면.',
      },
      {
        id: uid(),
        color: 'mint',
        x: 352,
        y: 80,
        text: '카엘의 버릇\n\n거짓말을 할 때마다 왼손의 반지를 한 바퀴 돌린다.',
      },
      {
        id: uid(),
        color: 'violet',
        x: 650,
        y: 36,
        text: '“이름을 잊은 사람은 꿈에서 뭐라고 불려요?”\n\n리라가 호수 앞에서 꺼낼 말.',
      },
      {
        id: uid(),
        color: 'pink',
        x: 133,
        y: 324,
        text: '결말 후보\n\n열쇠가 여는 건 성문이 아니라 숲에 들어오기 전의 하루.',
      },
      {
        id: uid(),
        color: 'blue',
        x: 453,
        y: 362,
        text: '열세 번째 종소리가 울릴 때만 물속 도시의 불빛이 전부 꺼진다.',
      },
    ],
    ignored: [],
    entities: materials.map(([kind, id, name, description, img]) => ({
      kind,
      id,
      name,
      description,
      details: definitions[id],
      image: img ? 'art/' + img + '.webp' : undefined,
    })),
    acts: [
      {
        id: uid(),
        title: '운명의 시작',
        chapters: ['낯선 부름', '경계 너머로', '잃어버린 이름'].map((title, i) => ({
          id: uid(),
          title,
          scenes: scenes.slice(i * 3, i * 3 + 3),
        })),
      },
    ],
  }
}
