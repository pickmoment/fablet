import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import './app/theme.css'
import './app/base.css'
import './app/layout.css'
import App from './app/App'
import TypingSounds from './features/sound/TypingSounds'
import { openLast } from './app/useDocument'
import type { Project } from './domain/model'

function Session({ first }: { first: Project }) {
  const [project, switchTo] = useState(first)
  return (
    <TypingSounds>
      <App key={project.id} initial={project} switchTo={switchTo} />
    </TypingSounds>
  )
}
const root = createRoot(document.getElementById('root')!)
openLast()
  .then((first) => root.render(<Session first={first} />))
  .catch((err) => {
    console.error(err)
    root.render(
      <div className="empty">
        <p>저장소를 열 수 없습니다. 브라우저의 사이트 데이터 설정과 남은 공간을 확인해 주세요.</p>
        <button className="btn" onClick={() => location.reload()}>
          다시 시도
        </button>
      </div>,
    )
  })
