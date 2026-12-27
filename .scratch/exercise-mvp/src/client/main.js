import { basicSetup, EditorView } from 'codemirror'
import { EditorState } from '@codemirror/state'
import { python } from '@codemirror/lang-python'
import { go } from '@codemirror/lang-go'
import { javascript } from '@codemirror/lang-javascript'
import { oneDark } from '@codemirror/theme-one-dark'
import { languages } from '../languages.js'

const editorProfiles = {
  python: {
    starter: "def two_fer(name='you'):\n    # Write your solution here.\n    pass\n",
    extension: python(),
  },
  go: {
    starter: 'package twofer\n\nfunc ShareWith(name string) string {\n\t// Write your solution here.\n\treturn ""\n}\n',
    extension: go(),
  },
  typescript: {
    starter: "export function twoFer(name = 'you'): string {\n  // Write your solution here.\n  return ''\n}\n",
    extension: javascript({ typescript: true }),
  },
}

const languageSelect = document.querySelector('#language')
const checkButton = document.querySelector('#check')
const resetButton = document.querySelector('#reset')
const fileName = document.querySelector('#file-name')
const status = document.querySelector('#status')
const resultContent = document.querySelector('#result-content')
const codeByLanguage = Object.fromEntries(Object.entries(editorProfiles).map(([id, profile]) => [id, profile.starter]))
const darkMode = window.matchMedia('(prefers-color-scheme: dark)')
for (const [id, { label }] of Object.entries(languages)) {
  const option = document.createElement('option')
  option.value = id
  option.textContent = label
  languageSelect.append(option)
}
let language = languageSelect.value
fileName.textContent = languages[language].filename
let checking = false
let revision = 0

function clearResults() {
  status.textContent = 'Ожидание'
  status.className = 'status'
  resultContent.replaceChildren()
  const text = document.createElement('p')
  text.className = 'empty'
  text.textContent = 'Здесь появятся результаты тестов после проверки.'
  resultContent.append(text)
}

function editorState() {
  return EditorState.create({
    doc: codeByLanguage[language],
    extensions: [
      basicSetup,
      editorProfiles[language].extension,
      ...(darkMode.matches ? [oneDark] : []),
      EditorView.contentAttributes.of({ 'aria-label': 'Код решения', spellcheck: 'false' }),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          codeByLanguage[language] = update.state.doc.toString()
          revision += 1
          clearResults()
        }
      }),
    ],
  })
}

const editor = new EditorView({ state: editorState(), parent: document.querySelector('#editor') })
darkMode.addEventListener('change', () => editor.setState(editorState()))

languageSelect.addEventListener('change', () => {
  language = languageSelect.value
  revision += 1
  fileName.textContent = languages[language].filename
  editor.setState(editorState())
  clearResults()
})

resetButton.addEventListener('click', () => {
  codeByLanguage[language] = editorProfiles[language].starter
  revision += 1
  editor.setState(editorState())
  clearResults()
  editor.focus()
})

function setBusy(busy) {
  checking = busy
  checkButton.disabled = busy
  resetButton.disabled = busy
  languageSelect.disabled = busy
  editor.dom.inert = busy
  checkButton.textContent = busy ? 'Проверяем…' : 'Проверить решение →'
}

function appendText(parent, tag, value, className) {
  if (typeof value !== 'string' || !value) return
  const element = document.createElement(tag)
  if (className) element.className = className
  element.textContent = value
  parent.append(element)
}

function showResult(result) {
  const labels = { pass: 'Успешно', fail: 'Есть ошибки', error: 'Ошибка решения' }
  if (!result || !Object.hasOwn(labels, result.status) || !Array.isArray(result.tests)) {
    throw new Error('Сервер вернул ответ в неожиданном формате.')
  }
  status.textContent = labels[result.status]
  status.className = `status ${result.status}`
  resultContent.replaceChildren()
  appendText(resultContent, 'p', result.message, 'result-message')
  for (const test of result.tests) {
    if (!test || typeof test.name !== 'string' || typeof test.status !== 'string') {
      throw new Error('Сервер вернул ответ в неожиданном формате.')
    }
    const item = document.createElement('article')
    item.className = 'test-result'
    const heading = document.createElement('div')
    heading.className = 'test-heading'
    appendText(heading, 'strong', test.name)
    const testLabels = { pass: 'Пройден', fail: 'Не пройден', error: 'Ошибка' }
    appendText(heading, 'span', testLabels[test.status] || test.status, 'test-status')
    item.append(heading)
    appendText(item, 'p', test.message)
    appendText(item, 'pre', test.output)
    resultContent.append(item)
  }
  if (!result.tests.length && !result.message) appendText(resultContent, 'p', 'Тесты не вернули подробностей.', 'empty')
}

checkButton.addEventListener('click', async () => {
  if (checking) return
  const submittedRevision = revision
  const submittedLanguage = language
  setBusy(true)
  status.textContent = 'Проверка…'
  status.className = 'status'
  resultContent.textContent = 'Запускаем тесты…'
  try {
    const response = await fetch('/api/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language: submittedLanguage, code: codeByLanguage[submittedLanguage] }),
    })
    let result
    try {
      result = await response.json()
    } catch {
      throw new Error(`Не удалось прочитать ответ сервера (HTTP ${response.status}).`)
    }
    if (!response.ok) {
      const detail = typeof result?.error === 'string' ? result.error : 'Не удалось выполнить проверку.'
      throw new Error(`${detail} (HTTP ${response.status})`)
    }
    if (revision === submittedRevision && language === submittedLanguage) showResult(result)
  } catch (error) {
    if (revision === submittedRevision && language === submittedLanguage) {
      status.textContent = 'Ошибка проверки'
      status.className = 'status error'
      resultContent.replaceChildren()
      appendText(resultContent, 'p', error instanceof TypeError ? 'Не удалось связаться с сервером. Проверьте подключение и повторите попытку.' : error.message, 'result-message')
    }
  } finally {
    setBusy(false)
  }
})
