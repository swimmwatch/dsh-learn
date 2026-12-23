const assert = require('node:assert/strict')
const { selectRepairBlockIds } = require('./review-dispatch.cjs')
const all = ['input', 'select', 'tabs', 'choice', 'lesson-text']
const legacy = {
  ready: false,
  scope: ['input', 'select', 'tabs', 'choice'],
  fixBlocks: ['Choice: repair clipped content', 'Select: repair focus', 'Tabs: finish matrix', 'Input: finish states']
}
assert.deepEqual(selectRepairBlockIds([legacy], all).ids, ['input', 'select', 'tabs', 'choice'], 'Free-text review findings must not silently skip the assigned repair scope')
assert.deepEqual(selectRepairBlockIds([{ ready: false, scope: ['input', 'select'], fixBlocks: ['select'] }], all).ids, ['select'])
assert.deepEqual(selectRepairBlockIds([{ ready: false, scope: ['choice'], fixBlocks: [] }], all).ids, ['choice'])
assert.deepEqual(selectRepairBlockIds([null], all).ids, all)
assert.deepEqual(selectRepairBlockIds([{ ready: true, scope: all, fixBlocks: [] }], all).ids, [])
assert.deepEqual(selectRepairBlockIds([{ ready: false, scope: ['input', 'select'], fixBlocks: ['input', 'select: details'] }], all).ids, ['input', 'select'])
assert.ok(selectRepairBlockIds([legacy], all).diagnostics.length)
console.log('PASS: review dispatch preserves failed review scopes and validates exact block ids')
