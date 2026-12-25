import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildDeterministicWebQuestions,
  isSafeExternalUrl,
  maskTitleInText,
  parseWebAiQuestions,
  sanitizeWebTopic,
  type WebSourceExtract,
} from './quizWebHelpers'

test('isSafeExternalUrl allows allowlisted HTTPS hosts and blocks SSRF targets', () => {
  assert.equal(isSafeExternalUrl('https://en.wikipedia.org/wiki/Gor_Mahia_F.C.'), true)
  assert.equal(isSafeExternalUrl('https://api.wikimedia.org/feed/v1/wikipedia/en'), true)

  // Block insecure protocol, credentials, custom port, private IPs, unallowlisted hosts
  assert.equal(isSafeExternalUrl('http://en.wikipedia.org/wiki/Kenya'), false)
  assert.equal(isSafeExternalUrl('https://user:pass@en.wikipedia.org/wiki/Kenya'), false)
  assert.equal(isSafeExternalUrl('https://en.wikipedia.org:8443/wiki/Kenya'), false)
  assert.equal(isSafeExternalUrl('https://localhost/admin'), false)
  assert.equal(isSafeExternalUrl('https://127.0.0.1/internal'), false)
  assert.equal(isSafeExternalUrl('https://169.254.169.254/latest/meta-data/'), false)
  assert.equal(isSafeExternalUrl('https://10.0.0.5/secret'), false)
  assert.equal(isSafeExternalUrl('https://evil.example.com/wiki'), false)
  assert.equal(isSafeExternalUrl('not-a-url'), false)
})

test('sanitizeWebTopic strips control characters and enforces length bounds', () => {
  assert.equal(sanitizeWebTopic('  Kenyan\u0000\nFootball  '), 'Kenyan Football')
  assert.equal(sanitizeWebTopic('a'), null)
  assert.equal(sanitizeWebTopic(''), null)
  assert.equal(sanitizeWebTopic('x'.repeat(120))?.length, 80)
})

test('maskTitleInText masks article title and parenthetical variant', () => {
  const masked = maskTitleInText(
    'Nairobi (city)',
    'Nairobi is the capital and largest city of Kenya.',
  )
  assert.equal(masked.includes('_____'), true)
  assert.equal(masked.toLowerCase().includes('nairobi'), false)
})

const SOURCES: WebSourceExtract[] = [
  {
    title: 'Gor Mahia',
    url: 'https://en.wikipedia.org/wiki/Gor_Mahia_F.C.',
    extract: 'Gor Mahia is a Kenyan professional football club based in Nairobi founded in 1968.',
  },
  {
    title: 'AFC Leopards',
    url: 'https://en.wikipedia.org/wiki/AFC_Leopards',
    extract: 'AFC Leopards is a historic Kenyan football club headquartered in Nairobi.',
  },
  {
    title: 'Tusker FC',
    url: 'https://en.wikipedia.org/wiki/Tusker_F.C.',
    extract: 'Tusker FC is a Kenyan Premier League club owned by East African Breweries.',
  },
  {
    title: 'Kariobangi Sharks',
    url: 'https://en.wikipedia.org/wiki/Kariobangi_Sharks_F.C.',
    extract: 'Kariobangi Sharks is a professional football team competing in Kenya.',
  },
]

test('buildDeterministicWebQuestions returns masked MCQs with verified source URLs', () => {
  const qs = buildDeterministicWebQuestions(SOURCES, 4)
  assert.equal(qs.length, 4)
  for (const q of qs) {
    assert.equal(q.type, 'choice')
    assert.equal(q.options.length, 4)
    assert.equal(new Set(q.options).size, 4)
    assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3)
    assert.ok(q.sourceUrl?.startsWith('https://en.wikipedia.org/'))
    assert.ok(q.prompt.includes('_____'))
  }
})

test('parseWebAiQuestions validates JSON strictly, rejects duplicates, preserves source URL', () => {
  const raw = JSON.stringify([
    {
      source: 0,
      type: 'choice',
      question: 'When was Gor Mahia founded?',
      options: ['1968', '1970', '1950', '1988'],
      answerIndex: 0,
      explanation: 'Founded in 1968 in Nairobi.',
    },
    {
      // duplicate option must be rejected
      source: 1,
      type: 'choice',
      question: 'Invalid duplicate question?',
      options: ['A', 'a', 'B', 'C'],
      answerIndex: 0,
    },
    {
      source: 2,
      type: 'text',
      question: 'Which brewery owns Tusker FC?',
      answer: 'East African Breweries',
      alternatives: ['EABL'],
      explanation: 'Owned by East African Breweries.',
    },
  ])
  const parsed = parseWebAiQuestions(`Here you go:\n${raw}\nDone.`, SOURCES, 5)
  assert.equal(parsed.length, 2)
  const choiceQ = parsed.find((q) => q.type === 'choice')!
  assert.equal(choiceQ.options[choiceQ.correctIndex], '1968')
  assert.equal(choiceQ.sourceUrl, SOURCES[0].url)
  const textQ = parsed.find((q) => q.type === 'text')!
  assert.deepEqual(textQ.accepted, ['East African Breweries', 'EABL'])
  assert.equal(textQ.sourceUrl, SOURCES[2].url)
})
