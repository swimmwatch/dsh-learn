import {
  Button,
  IconWarningOutlineMedium,
  type MarkdownLabels,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import { useId, useRef, useState } from 'react'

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

/**
 * Render the supplied option order and selection without owning a draft or grading it.
 * @param props - Public display values and intent callbacks.
 * @returns The isolated answer form.
 */
export function ChoiceForm(props: ChoiceFormProps) {
  const groupId = useId()
  const requiredId = useId()
  const [requiredFor, setRequiredFor] = useState<ChoiceFormProps['kind'] | null>(null)
  const single = props.kind === 'single-choice'
  const empty = props.selectedItemIds.length === 0
  const disabled = props.disabled ?? false
  const sendDisabled = disabled || (single && empty)
  const showRequired = empty && requiredFor === props.kind
  // Neither a different form kind nor a confirmed selection continues an empty interval.
  if (requiredFor !== null && !showRequired) setRequiredFor(null)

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
          setRequiredFor(props.kind)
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
            setRequiredFor(props.kind)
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
