import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { forShop, guideSettings, relevantProducts, teaStyle, topics, words } from '../src/features/buying-guides/model.ts'
import { grades, gradeIntro, spelling, tea } from '../src/features/buying-guides/tea.ts'
import { lessons } from '../src/features/buying-guides/lessons.ts'

test('every built-in collection and the general fallback have distinct localized choices and checks', () => {
  const checkLanguages = copy => {
    assert.equal(copy.length, 3)
    assert.match(copy[0], /[A-Za-z]/)
    assert.match(copy[1], /[අ-ෆ]/)
    assert.match(copy[2], /[அ-ஹ]/)
  }
  for (const [i, key] of topics.entries()) {
    assert.equal(guideSettings(i).topic, key)
    const guide = lessons[key]
    assert.ok(existsSync('public/' + guide.photo))
    assert.ok(guide.choices.length >= 2)
    assert.ok(guide.checks.length >= 2)
    checkLanguages(guide.title)
    for (const choice of guide.choices) {
      checkLanguages(choice.label)
      checkLanguages(choice.tip)
    }
    guide.checks.forEach(checkLanguages)
  }
  checkLanguages(gradeIntro)
  checkLanguages(spelling)
  grades.forEach(g => checkLanguages(g.text))
})

test('legacy and new categories resolve independently of locally added inventory categories', () => {
  const settings = Array.from({ length: 11 }, (_, i) => guideSettings(i))
  settings[0].on = false
  settings[10] = guideSettings(10, { topic: 'coffee', intro: ['Advice', 'උපදෙස්'] })
  const visible = forShop(13, settings, i => i < 10 ? i : i + 2)
  assert.equal(visible[0].on, false)
  assert.equal(visible[10].topic, 'general')
  assert.equal(visible[11].topic, 'general')
  assert.equal(visible[12].topic, 'coffee')
  assert.equal(words(1)(visible[12].intro), 'උපදෙස්')
  assert.equal(words(2)(visible[12].intro), 'Advice')
  assert.equal(guideSettings(1, { topic: 'constructor' }).topic, 'pepper')
  assert.equal(guideSettings(99, { checks: [null] }).topic, 'general')
})

test('tea suggestions use recorded labels without silently inferring or correcting a grade', () => {
  const item = (name, teaStyle, hidden = false, cat = 0) => ({ name: [name], teaStyle, cat, hidden })
  const list = [
    item('Ceylon Black Tea'), item('Ceylon Green Tea'), item('Leaf', 'OP1'),
    item('Fine', 'BOPF'), item('Tea', 'BOP'), item('Other', 'BOPF', true),
    item('Other category', 'BOPF', false, 3), item('BOPFF', 'BOPFF'),
    item('Ceylon Black Tea', ''), item('BOPF'), item('Ceylon Green Tea', 'black'),
  ]
  assert.equal(teaStyle(list[0]), 'black')
  assert.equal(teaStyle(list[7]), undefined)
  assert.equal(teaStyle(list[8]), undefined)
  assert.equal(teaStyle(list[9]), undefined)
  assert.deepEqual(relevantProducts(list, 0, tea.choices[0]), [0, 3, 4, 10])
  assert.deepEqual(relevantProducts(list, 0, tea.choices[1]), [0, 2, 4, 10])
  assert.deepEqual(relevantProducts(list, 0, tea.choices[2]), [1])
  assert.deepEqual(relevantProducts(list, 0), [0, 1, 2, 3, 4, 7, 8, 9, 10])
})
