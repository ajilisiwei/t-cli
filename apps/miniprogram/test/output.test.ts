import test from 'node:test'
import assert from 'node:assert/strict'
import { extractHeadTerm } from '@t-cli/core/spelling'
import { cleanMarkdown, codePointLength, parseWordHeadline, recordLemma, splitFirstLine, type LemmaSource } from '../miniprogram/lib/output.ts'

test('splitFirstLine takes the first non-empty line', () => {
  assert.deepEqual(splitFirstLine('\n\n**I look forward to hearing from you.**\n\n1. 分析\n2. 替换'), {
    first: 'I look forward to hearing from you.',
    rest: '1. 分析\n2. 替换',
  })
  assert.deepEqual(splitFirstLine('One line only'), { first: 'One line only', rest: '' })
  assert.deepEqual(splitFirstLine('  \n '), { first: '', rest: '' })
})

test('parseWordHeadline reads head, IPA and gloss', () => {
  assert.deepEqual(parseWordHeadline('meticulous /məˈtɪkjələs/ 一丝不苟的；极其仔细的'), {
    head: 'meticulous',
    ipa: 'məˈtɪkjələs',
    gloss: '一丝不苟的；极其仔细的',
    rest: '',
  })
  assert.deepEqual(parseWordHeadline('apple /ˈæp.əl/'), { head: 'apple', ipa: 'ˈæp.əl', gloss: '', rest: '' })
  assert.deepEqual(parseWordHeadline('look forward to /lʊk ˈfɔːr.wɚd tuː/ 期待\n\nmore'), {
    head: 'look forward to',
    ipa: 'lʊk ˈfɔːr.wɚd tuː',
    gloss: '期待',
    rest: 'more',
  })
})

test('parseWordHeadline returns null for anything else', () => {
  assert.equal(parseWordHeadline('qwzxkj — 无法识别的单词'), null)
  assert.equal(parseWordHeadline('This plan still needs some polishing.'), null)
  assert.equal(parseWordHeadline('苹果 /ˈæp.əl/'), null)
  // Mid-stream: the IPA is not closed yet.
  assert.equal(parseWordHeadline('meticulous /məˈtɪk'), null)
})

test('the head term agrees with packages/core extractHeadTerm', () => {
  const samples = [
    'meticulous /məˈtɪkjələs/ 一丝不苟的',
    'prioritize /praɪˈɔːr.ə.taɪz/ 优先考虑',
    "don't /doʊnt/ 不要",
    'well-known /ˌwelˈnoʊn/ 著名的',
    'look forward to /lʊk ˈfɔːr.wɚd tuː/ 期待',
    '**apple** /ˈæp.əl/',
    '\n\nachieved /əˈtʃiːvd/ 实现了\n注意：拼写有误',
    'qwzxkj — 无法识别的单词',
    '这不是单词',
  ]
  for (const sample of samples) {
    assert.equal(parseWordHeadline(sample)?.head ?? null, extractHeadTerm(sample), sample)
  }
})

test('cleanMarkdown strips emphasis and headings but keeps structure', () => {
  assert.equal(
    cleanMarkdown('## 分析\n\n\n\n1. **hear** → **hearing**\n- __note__'),
    '分析\n\n1. hear → hearing\n- note',
  )
})

test('codePointLength counts astral characters once', () => {
  assert.equal(codePointLength('a中😀'), 3)
})

const record = (extra: Partial<LemmaSource>): LemmaSource => ({
  task: 'translate',
  kind: 'word',
  input: 'meticulous',
  output: 'meticulous /məˈtɪkjələs/ 一丝不苟的',
  correctedInput: null,
  ...extra,
})

test('recordLemma: a word lookup opens its head word', () => {
  assert.equal(recordLemma(record({})), 'meticulous')
  // A Chinese term opens its English translation, a phrase included.
  assert.equal(recordLemma(record({ input: '苹果', output: 'apple /ˈæp.əl/' })), 'apple')
  assert.equal(recordLemma(record({ input: '期待', output: '**look forward to** /lʊk ˈfɔːr.wɚd tuː/\n\n期待；盼望' })), 'look forward to')
  // A misspelling opens the corrected word: the stored correction first, else the head.
  assert.equal(recordLemma(record({ input: 'acheived', output: 'achieved /əˈtʃiːvd/ 实现了', correctedInput: 'achieved' })), 'achieved')
  assert.equal(recordLemma(record({ input: 'acheived', output: 'achieved /əˈtʃiːvd/ 实现了' })), 'achieved')
})

test('recordLemma: an old lookup without the IPA falls back to an English input only', () => {
  assert.equal(recordLemma(record({ input: ' deadline ', output: '截止日期；最后期限' })), 'deadline')
  assert.equal(recordLemma(record({ input: "don't", output: '不要' })), "don't")
  assert.equal(recordLemma(record({ input: '苹果', output: 'apple' })), null)
})

test('recordLemma: a stored correction must be English; an empty one is ignored', () => {
  assert.equal(recordLemma(record({ correctedInput: '' })), 'meticulous')
  assert.equal(recordLemma(record({ correctedInput: '  ' })), 'meticulous')
  assert.equal(recordLemma(record({ correctedInput: '一丝不苟' })), null)
})

test('recordLemma: an unrecognized word opens nothing', () => {
  assert.equal(recordLemma(record({ input: 'qwzxkj', output: 'qwzxkj — 无法识别的单词\n这不是一个英文单词' })), null)
})

test('recordLemma: a short English phrase of 2–4 words opens the phrase', () => {
  const phrase = (input: string): LemmaSource => record({ kind: 'sentence', input, output: '起飞；脱下' })
  assert.equal(recordLemma(phrase('take off')), 'take off')
  assert.equal(recordLemma(phrase('  make   a  decision ')), 'make a decision')
  assert.equal(recordLemma(phrase('on the other hand')), 'on the other hand')
  assert.equal(recordLemma(phrase('one two three four five')), null, 'more than 4 words')
  assert.equal(recordLemma(phrase('Take it easy.')), null, 'sentence punctuation')
  assert.equal(recordLemma(phrase('Hi, there')), null, 'a comma')
  assert.equal(recordLemma(phrase('下定决心做某事')), null, 'Chinese')
})

test('recordLemma: sentences, paragraphs and grammar checks open nothing', () => {
  assert.equal(recordLemma(record({ kind: 'sentence', input: 'This problem is easy to solve.' })), null)
  assert.equal(recordLemma(record({ kind: 'paragraph', input: 'take off' })), null)
  assert.equal(recordLemma(record({ task: 'check' })), null)
  assert.equal(recordLemma(record({ task: 'check', kind: 'sentence', input: 'take off' })), null)
})

test('recordLemma: nothing longer than a lookup accepts (64 code points)', () => {
  const long = 'a'.repeat(65)
  assert.equal(recordLemma(record({ input: long, output: `${long} /ə/ 长` })), null)
  assert.equal(recordLemma(record({ input: 'a'.repeat(64), output: `${'a'.repeat(64)} /ə/ 长` })), 'a'.repeat(64))
})
