import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { summarize, renderHistory } from '../tools/reader/history.mjs';

const csv = readFileSync('evidence/d013-actions.csv','utf8');
const original = JSON.parse(readFileSync('data/d013/data.json','utf8')).values;
const report = () => summarize(csv,original);

test('three selected actions bridge the original gap but all 39 actions give a different cumulative total',()=>{
  const x=report();
  assert.equal(x.count,99);
  assert.deepEqual(x.followOn,['P00003','P00009']);
  assert.deepEqual(x.shares,[11,56,33]);
  assert.equal(x.initial,65026100000);
  assert.equal(x.difference,25700000);
  assert.equal(x.atFunding.n,39);
  assert.equal(x.atFunding.o,66313686525);
  assert.equal(x.atFunding.v,x.atFunding.o);
});

test('the two February modifications account for the entire closing spread',()=>{
  const x=report();
  assert.equal(x.prior.n,92);
  assert.equal(x.prior.v,71134922006);
  assert.equal(x.prior.v,x.prior.o);
  assert.equal(x.equalAfterFunding,53);
  assert.equal(x.first.v-x.prior.v,63874231843);
  assert.equal(x.first.o-x.prior.o,-28649200);
  assert.equal(x.first.gap,63902881043);
  assert.equal(x.second.gap,63945651643);
  assert.equal(x.end.o,71238277401);
  assert.equal(x.end.v,135183929044);
  assert.equal(x.end.gap,x.second.gap);
  assert.equal(x.end.date,'2026-08-03');
});

test('changes to the snapshot, dates, or accepted case invalidate the story',()=>{
  const lines=csv.trim().split('\n');
  for(const bad of [lines.slice(0,-1).join('\n'), csv+lines[1]+'\n',csv.replace('638742318.43','638742318.44'),csv.replace('2026-02-09','2026-02-08')]){
    assert.throws(()=>summarize(bad,original));
  }
  assert.throws(()=>summarize(csv,{...original,exercised_cents:0}));
});

test('the published story includes the records, uncertainty, scale and a permanent source path without JS',()=>{
  const html=renderHistory(report());
  for(const key of ['638,742,318.43','286,492','639,456,516.43','650,518,000','650,261,000','257,000','A00078','A00079','P00003','P00009','FPDS','USAspending','d013-actions.csv','<svg','og:image','/help-build/defense-contract-corrections','/release/d013/']) assert.ok(html.includes(key),key);
  assert.doesNotMatch(html,/undefined|NaN|\[object Object\]/);
});

test('the actual ledger links the case and the release includes the exact extract and social card',async t=>{
  const {mkdtempSync,cpSync,rmSync,existsSync}=await import('node:fs');
  const {tmpdir}=await import('node:os');
  const path=await import('node:path');
  const {execFileSync}=await import('node:child_process');
  const temp=mkdtempSync(path.join(tmpdir(),'d013-ledger-'));
  t.after(()=>rmSync(temp,{recursive:true,force:true}));
  for(const file of ['data/d013/data.json','findings/d013.json','tasks/d013.json','evidence/d013-actions.csv','project-slug.txt']){
    cpSync(file,path.join(temp,file));
  }
  execFileSync(process.execPath,[path.resolve('tools/reader/build.mjs')],{cwd:temp});
  const page=f=>readFileSync(path.join(temp,f),'utf8');
  assert.match(page('index.html'),/href="release\/d013\/"/);
  assert.equal(page('release/d013/d013-actions.csv'),csv);
  assert.equal(page('release/d013/index.html'),renderHistory(report()));
  const card=readFileSync(path.join(temp,'release/d013/share.png'));
  assert.equal(card.readUInt32BE(16),1200);
  assert.equal(card.readUInt32BE(20),630);
  rmSync(path.join(temp,'data/d013'),{recursive:true});
  rmSync(path.join(temp,'release'),{recursive:true});
  execFileSync(process.execPath,[path.resolve('tools/reader/build.mjs')],{cwd:temp});
  assert(!existsSync(path.join(temp,'release/d013/index.html')));
  assert(!page('index.html').includes('href="release/d013/"'));
});
