import assert from 'node:assert/strict'
import {workspace} from './workspace.mjs'

function join(team, user, role) {
  const id = team.invite('lead', user, role, 1000)
  assert.ok(id)
  assert.equal(team.accept(id, user), true)
}

export const controls = {
  'Invitation expiry'() {
    for (const elapsed of [99, 100, 101]) {
      let time = 500
      const team = workspace('lead', () => time)
      const id = team.invite('lead', 'sam', 'editor', 100)
      assert.ok(id)
      assert.equal(team.accept(id, 'lee'), false)
      time += elapsed
      assert.equal(team.accept(id, 'sam'), elapsed < 100)
      assert.equal(team.role('sam'), elapsed < 100 ? 'editor' : null)
      assert.equal(team.accept(id, 'sam'), false)
    }
  },
  'Membership and roles'() {
    const team = workspace('lead', () => 0)
    join(team, 'sam', 'editor')
    assert.ok(team.create('sam', 'invoice'))
    assert.equal(team.invite('sam', 'lee', 'editor', 100), null)
    assert.equal(team.remove('sam', 'lead'), false)
    assert.ok(team.remove('lead', 'sam'))
    assert.equal(team.role('sam'), null)
    assert.equal(team.create('sam', 'second'), false)
    assert.equal(team.read('sam', 'invoice'), false)
    assert.ok(team.read('lead', 'invoice'))
    join(team, 'sam', 'reader')
    assert.equal(team.create('sam', 'second'), false)
    assert.equal(team.read('sam', 'invoice'), false)
  },
  'Document ownership'() {
    const team = workspace('lead', () => 0)
    join(team, 'sam', 'editor')
    join(team, 'lee', 'reader')
    assert.ok(team.create('lead', 'invoice'))
    assert.ok(team.share('lead', 'invoice', 'lee'))
    assert.ok(team.read('lee', 'invoice'))
    assert.equal(team.move('lee', 'invoice', 'sam'), false)
    assert.equal(team.move('lead', 'invoice', 'lee'), false)
    assert.ok(team.move('lead', 'invoice', 'sam'))
    assert.ok(team.read('sam', 'invoice'))
    assert.equal(team.read('lead', 'invoice'), false)
    assert.equal(team.read('lee', 'invoice'), false)
    assert.equal(team.share('lead', 'invoice', 'lee'), false)
    assert.ok(team.share('sam', 'invoice', 'lee'))
    assert.ok(team.read('lee', 'invoice'))
  }
}
