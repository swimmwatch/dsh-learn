import {
  Button,
  IconWarningOutlineMedium,
  type MarkdownLabels,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import { type ReactNode, useId, useRef, useState } from 'react'

import { SafeMarkdown } from '../reading/index.ts'
import { choiceFormStyles, markdownOptionControls } from './choice-form-styles.ts'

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
  readonly result?: ReactNode
  readonly inputError?: string | undefined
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
 * Associate the native marker with a label that references the formatted option. The block
 * Markdown must be a sibling so it can contain paragraphs and independent controls.
 * @param props - The presented option and the caller-owned input state and action.
 * @returns One native input named by its formatted option text.
 */
function ChoiceRow(props: ChoiceRowProps) {
  const { option, type, name, checked, disabled, markdownLabels, onChange } = props
  const labelId = useId()
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className="dsh-learn-choice-row">
      <label className="dsh-learn-choice-marker" aria-labelledby={labelId}>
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
      </label>
      <div
        id={labelId}
        className="dsh-learn-choice-label"
        onClick={(event) => {
          if (disabled) return
          const path = event.nativeEvent.composedPath()
          // Only controls in the option text can claim its click, not ancestors of the form.
          const controls = event.currentTarget.querySelectorAll(markdownOptionControls)
          if (Array.from(controls).some((control) => path.includes(control))) return
          input.current?.focus()
          input.current?.click()
        }}
      >
        <SafeMarkdown text={option.markdown} labels={markdownLabels} />
      </div>
    </div>
  )
}

function InputFeedback({
  message,
  reserved,
  id,
}: {
  message: string | undefined
  reserved: boolean
  id: string
}) {
  if (!message && !reserved) return null
  return (
    <div className="dsh-learn-choice-input-message">
      {message && (
        <p id={id} className="dsh-learn-choice-required" role="alert">
          <IconWarningOutlineMedium size={16} aria-hidden="true" />
          {message}
        </p>
      )}
    </div>
  )
}

function useRequiredMessage(props: ChoiceFormProps, empty: boolean) {
  const [requiredFor, setRequiredFor] = useState<ChoiceFormProps['kind'] | null>(null)
  const applies = empty && requiredFor === props.kind
  // Neither a different form kind nor a confirmed selection continues an empty interval.
  if (requiredFor !== null && !applies) setRequiredFor(null)
  return {
    message: props.inputError ?? (applies ? props.requiredMessage : undefined),
    report: () => {
      setRequiredFor(props.kind)
    },
  }
}

/**
 * Render the supplied option order and selection without owning a draft or grading it.
 * @param props - Public display values and intent callbacks.
 * @returns The isolated answer form.
 */
export function ChoiceForm(props: ChoiceFormProps) {
  const groupId = useId()
  const requiredId = useId()
  const single = props.kind === 'single-choice'
  const empty = props.selectedItemIds.length === 0
  const disabled = props.disabled ?? false
  const sendDisabled = disabled || (single && empty)
  const { message, report } = useRequiredMessage(props, empty)
  const composed = props.result !== undefined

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
      data-composed={composed}
      aria-labelledby={groupId}
      onSubmit={(event) => {
        event.preventDefault()
        if (sendDisabled) return
        if (empty) {
          report()
          return
        }
        props.onSend(props.selectedItemIds)
      }}
    >
      <style>{choiceFormStyles}</style>
      <fieldset
        role={single ? 'radiogroup' : undefined}
        aria-labelledby={groupId}
        aria-describedby={message ? requiredId : undefined}
        onBlur={(event) => {
          if (disabled) return
          if (single && empty && !event.currentTarget.contains(event.relatedTarget)) {
            report()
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
        <InputFeedback message={message} reserved={composed} id={requiredId} />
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
      {props.result}
    </form>
  )
}
