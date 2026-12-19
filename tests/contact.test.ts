/** The landing page's company enquiry form: input checks and the per-address limit. */
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { _resetContactLimits, cleanContact, contactEmail, contactRateLimited } from '@/lib/server/contact'

const ok = { name: '  Priya   Menon ', email: 'Priya@Example.org', company: 'Test Labs', topics: ['screening', 'training', 'screening', 'nonsense'] }

describe('company enquiries', () => {
  test('cleans what the form sends', () => {
    const c = cleanContact({ ...ok, size: '51–200', role: 'Head of Talent', message: '  Twenty a month. ' })
    assert.equal(c.name, 'Priya Menon')
    assert.equal(c.email, 'priya@example.org')
    assert.deepEqual(c.topics, ['screening', 'training'])
    assert.equal(c.size, '51–200')
    assert.equal(c.message, 'Twenty a month.')
    assert.equal(cleanContact({ ...ok, size: 'huge' }).size, '', 'unknown sizes are dropped')
  })

  test('names the field to fix', () => {
    assert.throws(() => cleanContact({ ...ok, name: ' ' }), /your name/)
    assert.throws(() => cleanContact({ ...ok, email: 'nope' }), /work email/)
    assert.throws(() => cleanContact({ ...ok, company: '' }), /your company/)
    assert.throws(() => cleanContact({ ...ok, topics: ['nonsense'] }), /at least one/)
    assert.throws(() => cleanContact({ ...ok, topics: 'screening' }), /at least one/)
  })

  test('a few per address a day', () => {
    _resetContactLimits()
    for (let i = 0; i < 5; i++) assert.equal(contactRateLimited('10.0.0.1'), false)
    assert.equal(contactRateLimited('10.0.0.1'), true)
    assert.equal(contactRateLimited('10.0.0.2'), false, 'another address is not affected')
    _resetContactLimits()
  })

  test('the owner’s email says who, what and how to reply', () => {
    const { subject, body } = contactEmail(cleanContact({ ...ok, role: 'Head of Talent' }))
    assert.match(subject, /Test Labs/)
    assert.match(subject, /AI screening interviews, Campus and team training/)
    assert.match(body, /Reply to: priya@example.org/)
  })
})
