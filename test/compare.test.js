import test from 'node:test';
import assert from 'node:assert/strict';
import { compareReports } from '../src/compare.js';

test('compares finding regressions',()=>{
  const before={id:'a',findings:[{id:'old',title:'Old'},{id:'kept',title:'Kept'}]};
  const after={id:'b',findings:[{id:'kept',title:'Kept'},{id:'new',title:'New'}]};
  const result=compareReports(before,after);
  assert.deepEqual(result.counts,{introduced:1,resolved:1,persistent:1});
  assert.equal(result.introduced[0].id,'new');
  assert.equal(result.resolved[0].id,'old');
});

test('keeps same rule at separate source locations distinct',()=>{
  const before={findings:[{id:'unsafe-evaluation',evidence:{location:'api/a.ts:3'}},{id:'unsafe-evaluation',evidence:{location:'api/b.ts:4'}}]};
  const after={findings:[{id:'unsafe-evaluation',evidence:{location:'api/b.ts:4'}}]};
  const result=compareReports(before,after);
  assert.deepEqual(result.counts,{introduced:0,resolved:1,persistent:1});
  assert.equal(result.resolved[0].location,'api/a.ts:3');
});
