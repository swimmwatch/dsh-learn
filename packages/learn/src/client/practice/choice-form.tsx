import {
  Button,
  IconWarningOutlineMedium,
  type MarkdownLabels,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import { useId, useRef, useState } from 'react'

import { SafeMarkdown } from '../reading/index.ts'
import { choiceFormStyles } from './choice-form-styles.ts'

interface ChoiceOption {
  readonly itemId: string
  readonly markdown: string
}

interface ChoiceFormProps {
  readonly kind: 'single-choice' | 'multiple-choice'
  readonly options: readonly ChoiceOption[]
  readonly instruction: string
  readonly selectedItemIds: readonly string[]
  readonly disabled?: boolean
  readonly markdownLabels: MarkdownLabels
  readonly sendLabel: string
  readonly requiredMessage: string
  readonly facts: {
    readonly maximum: string
    readonly scoring: string
    readonly success: string
  }
  readonly onSelectionChange: (itemIds: readonly string[]) => void
  readonly onSend: (itemIds: readonly string[]) => void
}

interface ChoiceRowProps {
  readonly option: ChoiceOption
  readonly type: 'radio' | 'checkbox'
  readonly name: string
  readonly checked: boolean
  readonly disabled: boolean
  readonly markdownLabels: MarkdownLabels
  readonly onChange: () => void
}

/**
 * Keep the block Markdown outside a native label so links and code controls work independently.
 * @param props - The presented option and the caller-owned input state and action.
 * @returns One native input named by its formatted option text.
 */
function ChoiceRow(props: ChoiceRowProps) {
  const { option, type, name, checked, disabled, markdownLabels, onChange } = props
  const labelId = useId()
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className="dsh-learn-choice-row">
      <input
        ref={input}
        type={type}
        name={name}
        value={option.itemId}
        aria-labelledby={labelId}
        checked={checked}
        disabled={disabled}
        onChange={onChange}
      />
      <div
        id={labelId}
        className="dsh-learn-choice-label"
        onClick={(event) => {
          if (disabled) return
          const target = event.target
          if (!(target instanceof Element)) return
          if (target.closest('a[href], button, input, select, textarea, summary')) return
          input.current?.focus()
          input.current?.click()
        }}
      >
        <SafeMarkdown text={option.markdown} labels={markdownLabels} />
      </div>
    </div>
  )
}

/**
 * Render the supplied option order and selection without owning a draft or grading it.
 * @param props - Public display values and intent callbacks.
 * @returns The isolated answer form.
 */
export function ChoiceForm(props: ChoiceFormProps) {
  const groupId = useId()
  const requiredId = useId()
  const [requiredRequested, setRequiredRequested] = useState(false)
  const single = props.kind === 'single-choice'
  const empty = props.selectedItemIds.length === 0
  const disabled = props.disabled ?? false
  const sendDisabled = disabled || (single && empty)
  const showRequired = empty && requiredRequested
  // A confirmed selection closes this validation interval, including caller-driven changes.
  if (!empty && requiredRequested) setRequiredRequested(false)

  function changeSelection(itemId: string, checked: boolean) {
    if (single) {
      props.onSelectionChange([itemId])
    } else if (checked) {
      props.onSelectionChange(props.selectedItemIds.filter((selected) => selected !== itemId))
    } else {
      props.onSelectionChange([...props.selectedItemIds, itemId])
    }
  }

  return (
    <form
      className="dsh-learn-choice-form"
      aria-labelledby={groupId}
      onSubmit={(event) => {
        event.preventDefault()
        if (sendDisabled) return
        if (empty) {
          setRequiredRequested(true)
          return
        }
        props.onSend(props.selectedItemIds)
      }}
    >
      <style>{choiceFormStyles}</style>
      <fieldset
        role={single ? 'radiogroup' : undefined}
        aria-labelledby={groupId}
        aria-describedby={showRequired ? requiredId : undefined}
        onBlur={(event) => {
          if (disabled) return
          if (single && empty && !event.currentTarget.contains(event.relatedTarget)) {
            setRequiredRequested(true)
          }
        }}
      >
        <legend id={groupId}>{props.instruction}</legend>
        {props.options.map((option) => {
          const checked = props.selectedItemIds.includes(option.itemId)
          return (
            <ChoiceRow
              key={option.itemId}
              option={option}
              type={single ? 'radio' : 'checkbox'}
              name={groupId}
              checked={checked}
              disabled={disabled}
              markdownLabels={props.markdownLabels}
              onChange={() => {
                changeSelection(option.itemId, checked)
              }}
            />
          )
        })}
        {showRequired && (
          <p id={requiredId} className="dsh-learn-choice-required" role="alert">
            <IconWarningOutlineMedium size={16} aria-hidden="true" />
            {props.requiredMessage}
          </p>
        )}
      </fieldset>
      <div className="dsh-learn-choice-facts">
        <p>{props.facts.maximum}</p>
        <p>{props.facts.scoring}</p>
        <p>{props.facts.success}</p>
      </div>
      <Button
        className="dsh-learn-choice-send"
        type="submit"
        variant="primary"
        disabled={sendDisabled}
      >
        {props.sendLabel}
      </Button>
    </form>
  )
}
