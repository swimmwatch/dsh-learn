import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { ChoiceForm } from '../../../packages/learn/src/client/practice/choice-form.tsx'
import { accessibilityViolations } from '../axe.ts'

vi.mock('@deepseek-ai/dsh-client-ui-primitives/client', async (importActual) => {
  const { loadNativePrimitives } = await import('../native-primitives.ts')
  return loadNativePrimitives(importActual)
})

afterEach(cleanup)

const options = [
  {
    itemId: 'item-b',
    markdown: '**Second** option.\n\nRead the [guide](https://example.test/guide).',
  },
  { itemId: 'item-a', markdown: 'First option.' },
  { itemId: 'item-c', markdown: 'Third option.' },
]

const markdownLabels = { code: { copyLabel: 'Copy', copiedLabel: 'Copied' }, footnotes: 'Notes' }

const sendLabel = 'Send for checking'
const singleRequired = 'Choose one answer.'
const multipleRequired = 'Choose at least one answer.'
const facts = {
  maximum: 'Maximum: 0 points',
  scoring: 'Scoring: all or nothing',
  success: 'Completion: choose the correct option',
}

function focus(element: HTMLElement) {
  act(() => {
    element.focus()
  })
}

// choice-form.tsx owns three separate facts inside the card and never derives success from points.
test('zero-point exercises keep the supplied success condition separate before Send', () => {
  render(
    <ChoiceForm
      kind="single-choice"
      options={options}
      selectedItemIds={[]}
      instruction="Choose one option"
      markdownLabels={markdownLabels}
      sendLabel={sendLabel}
      requiredMessage={singleRequired}
      facts={facts}
      onSelectionChange={vi.fn()}
      onSend={vi.fn()}
    />,
  )
  const card = within(screen.getByRole('form', { name: 'Choose one option' }))
  const group = card.getByRole('radiogroup')
  const maximum = card.getByText('Maximum: 0 points')
  const scoring = card.getByText('Scoring: all or nothing')
  const success = card.getByText('Completion: choose the correct option')
  const send = card.getByRole('button', { name: 'Send for checking' })

  expect(group.compareDocumentPosition(maximum)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  expect(maximum.compareDocumentPosition(scoring)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  expect(scoring.compareDocumentPosition(success)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  expect(success.compareDocumentPosition(send)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
})

// choice-form.tsx owns suppressed input and send intents when the caller locks the form.
test('a disabled form retains visible checked states without changing focus, selection, or sending', () => {
  const onSelectionChange = vi.fn()
  const onSend = vi.fn()
  render(
    <ChoiceForm
      disabled
      kind="multiple-choice"
      options={options}
      selectedItemIds={['item-b']}
      instruction="Choose all that apply"
      markdownLabels={markdownLabels}
      sendLabel={sendLabel}
      requiredMessage={multipleRequired}
      facts={facts}
      onSelectionChange={onSelectionChange}
      onSend={onSend}
    />,
  )
  const card = screen.getByRole('form', { name: 'Choose all that apply' })
  const selected = screen.getByRole('checkbox', { checked: true })
  expect(selected).toHaveProperty('value', 'item-b')
  for (const option of screen.getAllByRole('checkbox')) {
    expect(option).toHaveProperty('disabled', true)
  }
  const send = screen.getByRole('button', { name: 'Send for checking' })
  expect(send).toHaveProperty('disabled', true)
  const link = screen.getByRole('link', { name: 'guide' })
  focus(link)
  fireEvent.click(screen.getByText('Second', { selector: 'strong' }))
  expect(document.activeElement).toBe(link)
  fireEvent.submit(card)
  expect(onSelectionChange).not.toHaveBeenCalled()
  expect(onSend).not.toHaveBeenCalled()
})

// choice-form.tsx owns suppressing empty-single feedback while caller-disabled.
test('leaving a disabled empty single choice does not prompt for an answer', () => {
  render(
    <>
      <ChoiceForm
        disabled
        kind="single-choice"
        options={options}
        selectedItemIds={[]}
        instruction="Choose one option"
        markdownLabels={markdownLabels}
        sendLabel={sendLabel}
        requiredMessage={singleRequired}
        facts={facts}
        onSelectionChange={vi.fn()}
        onSend={vi.fn()}
      />
      <button type="button">Outside</button>
    </>,
  )
  focus(screen.getByRole('link', { name: 'guide' }))
  focus(screen.getByRole('button', { name: 'Outside' }))
  expect(screen.queryByRole('alert')).toBeNull()
})

// choice-form.tsx owns when empty single-choice feedback appears and clears.
test('an empty single choice prompts only after focus leaves its group', async () => {
  const onSend = vi.fn()
  const props = {
    kind: 'single-choice' as const,
    options,
    instruction: 'Choose one option',
    markdownLabels,
    sendLabel,
    requiredMessage: singleRequired,
    facts,
    onSelectionChange: vi.fn(),
    onSend,
  }
  const { container, rerender } = render(
    <>
      <ChoiceForm {...props} selectedItemIds={[]} />
      <button type="button">Outside</button>
    </>,
  )
  const send = screen.getByRole('button', { name: 'Send for checking' })
  expect(send).toHaveProperty('disabled', true)
  const radio = screen.getByRole('radio', { name: 'First option.' })
  const link = screen.getByRole('link', { name: 'guide' })
  focus(radio)
  focus(link)
  expect(screen.queryByRole('alert')).toBeNull()
  focus(screen.getByRole('button', { name: 'Outside' }))
  expect(screen.getByRole('alert').textContent).toContain('Choose one answer.')
  expect(onSend).not.toHaveBeenCalled()
  expect(await accessibilityViolations(container)).toEqual([])

  rerender(<ChoiceForm {...props} selectedItemIds={['item-a']} />)
  expect(screen.queryByRole('alert')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Send for checking' }))
  expect(onSend).toHaveBeenCalledExactlyOnceWith(['item-a'])
  rerender(<ChoiceForm {...props} selectedItemIds={[]} />)
  expect(screen.queryByRole('alert')).toBeNull()
})

// choice-form.tsx owns multiple-choice feedback on Send, not on blur or deselection.
test('an empty multiple choice keeps Send available but prompts without submitting', () => {
  const onSend = vi.fn()
  const onSelectionChange = vi.fn()
  const props = {
    kind: 'multiple-choice' as const,
    options,
    instruction: 'Choose all that apply',
    markdownLabels,
    sendLabel,
    requiredMessage: multipleRequired,
    facts,
    onSelectionChange,
    onSend,
  }
  const { rerender } = render(<ChoiceForm {...props} selectedItemIds={[]} />)
  const checkbox = screen.getByRole('checkbox', { name: 'First option.' })
  const send = screen.getByRole('button', { name: 'Send for checking' })
  expect(send).toHaveProperty('disabled', false)
  focus(checkbox)
  focus(send)
  expect(screen.queryByRole('alert')).toBeNull()
  fireEvent.click(send)
  expect(screen.getByRole('alert').textContent).toContain('Choose at least one answer.')
  expect(onSend).not.toHaveBeenCalled()
  expect(onSelectionChange).not.toHaveBeenCalled()

  fireEvent.click(checkbox)
  rerender(<ChoiceForm {...props} selectedItemIds={['item-a']} />)
  expect(screen.queryByRole('alert')).toBeNull()
  fireEvent.click(checkbox)
  rerender(<ChoiceForm {...props} selectedItemIds={[]} />)
  expect(screen.queryByRole('alert')).toBeNull()
})

// choice-form.tsx owns a separate validation interval for each rendered form kind.
test.each([
  ['single-choice', singleRequired, 'multiple-choice', multipleRequired],
  ['multiple-choice', multipleRequired, 'single-choice', singleRequired],
] as const)(
  'does not carry required feedback from %s to a different form kind',
  (kind, requiredMessage, nextKind, nextMessage) => {
    const onSend = vi.fn()
    const props = {
      options,
      instruction: 'Choose an answer',
      markdownLabels,
      sendLabel,
      facts,
      selectedItemIds: [],
      onSelectionChange: vi.fn(),
      onSend,
    }
    const { rerender } = render(
      <>
        <ChoiceForm {...props} kind={kind} requiredMessage={requiredMessage} />
        <button type="button">Outside</button>
      </>,
    )
    if (kind === 'single-choice') {
      focus(screen.getByRole('radio', { name: 'First option.' }))
      focus(screen.getByRole('button', { name: 'Outside' }))
    } else {
      fireEvent.click(screen.getByRole('button', { name: 'Send for checking' }))
    }
    expect(screen.getByRole('alert').textContent).toContain(requiredMessage)

    rerender(
      <>
        <ChoiceForm {...props} kind={nextKind} requiredMessage={nextMessage} />
        <button type="button">Outside</button>
      </>,
    )
    expect(screen.queryByRole('alert')).toBeNull()
    expect(onSend).not.toHaveBeenCalled()
  },
)

// choice-form.tsx owns the named native radio group, rich labels, and selection intent.
test('one choice follows the supplied order and selection, and selecting text replaces it without sending', () => {
  const onSelectionChange = vi.fn()
  const onSend = vi.fn()
  const props = {
    kind: 'single-choice' as const,
    options,
    instruction: 'Choose one option',
    markdownLabels,
    sendLabel,
    requiredMessage: singleRequired,
    facts,
    onSelectionChange,
    onSend,
  }
  const { rerender } = render(<ChoiceForm {...props} selectedItemIds={['item-a']} />)
  const group = within(screen.getByRole('radiogroup', { name: 'Choose one option' }))
  const richOption = group.getByRole('radio', { name: 'Second option. Read the guide.' })
  const firstOption = group.getByRole('radio', { name: 'First option.' })
  const thirdOption = group.getByRole('radio', { name: 'Third option.' })
  expect(group.getAllByRole('radio')).toEqual([richOption, firstOption, thirdOption])
  for (const option of [richOption, firstOption, thirdOption]) {
    expect(option).toHaveProperty('labels[0].control', option)
  }
  expect(richOption.getAttribute('name')).toBeTruthy()
  expect(firstOption.getAttribute('name')).toBe(richOption.getAttribute('name'))
  expect(thirdOption.getAttribute('name')).toBe(richOption.getAttribute('name'))
  expect(group.getAllByRole('radio', { checked: true })).toEqual([firstOption])
  const link = group.getByRole('link', { name: 'guide' })
  expect(link.getAttribute('href')).toBe('https://example.test/guide')
  fireEvent.click(link)
  expect(onSelectionChange).not.toHaveBeenCalled()

  const formattedText = group.getByText('Second', { selector: 'strong' })
  expect(formattedText.closest('label')).toBeNull()
  fireEvent.click(formattedText)
  expect(onSelectionChange).toHaveBeenCalledExactlyOnceWith(['item-b'])
  expect(onSend).not.toHaveBeenCalled()
  expect(document.activeElement).toBe(richOption)
  rerender(<ChoiceForm {...props} selectedItemIds={['item-b']} />)
  expect(group.getAllByRole('radio', { checked: true })).toEqual([richOption])
})

// choice-form.tsx owns independent toggles and passes only the shown selection on explicit Send.
test('multiple choices retain supplied selection and toggle independently before explicit Send', () => {
  const onSelectionChange = vi.fn()
  const onSend = vi.fn()
  const props = {
    kind: 'multiple-choice' as const,
    options,
    instruction: 'Choose all that apply',
    markdownLabels,
    sendLabel,
    requiredMessage: multipleRequired,
    facts,
    onSelectionChange,
    onSend,
  }
  const { rerender } = render(<ChoiceForm {...props} selectedItemIds={['item-c', 'item-b']} />)
  const group = within(screen.getByRole('group', { name: 'Choose all that apply' }))
  const second = group.getByRole('checkbox', { name: 'Second option. Read the guide.' })
  const first = group.getByRole('checkbox', { name: 'First option.' })
  const third = group.getByRole('checkbox', { name: 'Third option.' })
  expect(group.getAllByRole('checkbox', { checked: true })).toEqual([second, third])
  expect(second).toHaveProperty('labels[0].control', second)

  fireEvent.click(first)
  expect(onSelectionChange).toHaveBeenLastCalledWith(['item-c', 'item-b', 'item-a'])
  rerender(<ChoiceForm {...props} selectedItemIds={['item-c', 'item-b', 'item-a']} />)
  fireEvent.click(second)
  expect(onSelectionChange).toHaveBeenLastCalledWith(['item-c', 'item-a'])
  rerender(<ChoiceForm {...props} selectedItemIds={['item-c', 'item-a']} />)
  expect(group.getAllByRole('checkbox', { checked: true })).toEqual([first, third])
  expect(onSend).not.toHaveBeenCalled()

  fireEvent.click(screen.getByRole('button', { name: 'Send for checking' }))
  expect(onSend).toHaveBeenCalledExactlyOnceWith(['item-c', 'item-a'])
  expect(onSelectionChange).toHaveBeenCalledTimes(2)
})
