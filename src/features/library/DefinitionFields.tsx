import { useState } from 'react'
import { ChevronDown, Lightbulb } from 'lucide-react'
import { kinds, type Kind } from '../../domain/model'
import { symbols } from '../../ui/shared'
import { templates } from './templates'

interface Props {
  kind: Kind
  answers: Record<string, string>
  onChange: (answers: Record<string, string>) => void
}
export default function DefinitionFields({ kind, answers, onChange }: Props) {
  const [open, toggle] = useState(true)
  const [examples, showExamples] = useState(false)
  const fields = templates[kind]
  const Icon = symbols[kind]
  const completed = fields.filter(([key]) => answers[key]?.trim()).length
  return (
    <section className="definition">
      <div className="definition-heading">
        <button type="button" aria-expanded={open} onClick={() => toggle(!open)}>
          <ChevronDown className={open ? '' : 'folded'} size={15} />
          <Icon className={kind} size={17} />
          {kinds[kind]} 설정{' '}
          <small>
            {completed}/{fields.length}
          </small>
        </button>
        {open && (
          <button type="button" aria-pressed={examples} onClick={() => showExamples(!examples)}>
            <Lightbulb size={15} />
            {examples ? '예시 숨기기' : '예시 보기'}
          </button>
        )}
      </div>
      {open && (
        <>
          <p>필요한 질문만 골라 작성하세요.</p>
          <div className="definition-grid">
            {fields.map(([key, label, question, example]) => (
              <label key={key}>
                {label}
                <textarea
                  aria-label={label}
                  rows={2}
                  placeholder={question}
                  value={answers[key] ?? ''}
                  onChange={(e) => onChange({ ...answers, [key]: e.target.value })}
                />
                {examples && <small>{example}</small>}
              </label>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
