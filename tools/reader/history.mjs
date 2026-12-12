// Case d013. Dollar strings become integer cents before any aggregation.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';

const digest='1ceed07d4c3a1bd2bac79ca8451fe5eb3a8a7492db6aad35108b623288f59a0b';
const money=v=>'$'+(v/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const src=f=>new URL(f,import.meta.url);
export function summarize(csv,accepted){
  assert.equal(createHash('sha256').update(csv).digest('hex'),digest,'Review changed snapshot');
  let o=0,v=0,a=0;
  const rows=csv.trim().split('\n').slice(1).map((line,i)=>{
    const [mod,date,...fields]=line.split(',');
    const [ob,val,all]=fields.map(f=>Number(f.replace('.','')));
    o+=ob;v+=val;a+=all;
    assert([o,v,a].every(Number.isSafeInteger));
    return {mod,date,ob,val,all,o,v,a,gap:v-o,n:i+1};
  });
  const [base]=rows;
  assert.equal(accepted.contract_id,'W912DR19C0013');
  assert.equal(accepted.obligation_cents,base.ob);
  assert.equal(accepted.exercised_cents,base.val);
  assert.equal(accepted.all_options_cents,base.all);
  assert.equal(accepted.corrected_cents,65051800000);
  const funded=rows.slice(1).filter(r=>r.ob>0 && r.val===0 && r.all===0);
  const initial=base.ob+funded.reduce((s,r)=>s+r.ob,0);
  assert.equal(initial,base.val);
  const followOn=funded.map(r=>r.mod);
  const shares=[base,...funded].map(r=>r.ob*100/initial);
  const atFunding=funded.at(-1),end=rows.at(-1);
  const ix=rows.findIndex(r=>r.mod==='A00078');
  const [prior,first,second]=rows.slice(ix-1,ix+2);
  const equalAfterFunding=rows.slice(atFunding.n,ix).filter(r=>r.val===r.ob).length;
  const difference=accepted.corrected_cents-base.val;
  return {count:rows.length,initial,difference,followOn,shares,atFunding,equalAfterFunding,prior,first,second,end,rows};
}

function chart({rows,atFunding}){
  // True elapsed time, with changes applied as steps on action dates.
  const date=s=>Date.parse(s+'T00:00:00Z');
  const left=date(atFunding.date),right=date(rows.at(-1).date);
  const x=s=>+(34+838*(date(s)-left)/(right-left)).toFixed(2);
  const y=value=>+(261-232*value/140000000000).toFixed(2);
  const series=rows.slice(atFunding.n-1);
  const path=k=>series.map((r,i)=>(i?'H':'M')+x(r.date)+(i?'V':' ')+y(r[k])).join('');
  const years=[2022,2023,2024,2025,2026].map(n=>'<text x="'+x(n+'-01-01')+'" y="291">'+n+'</text>').join('');
  const split=x('2026-02-09');
  return '<svg class="plot" viewBox="0 0 930 306" role="img" aria-label="Cumulative contract value and obligations track together from March 2021 to November 2025. Contract value jumps on February 9, 2026. Obligations remain near 711 million dollars.">'+
    '<path d="M34 29H872M34 145H872M34 261H872" class="grids"/>'+
    '<g class="axis"><text x="34" y="20">$1.4B</text><text x="34" y="120">$700M</text><text x="34" y="251">$0</text><text x="34" y="291">2021</text>'+years+'</g>'+
    '<path d="'+path('v')+'" class="val"/><path d="'+path('o')+'" class="ob"/>'+
    '<circle cx="'+split+'" cy="'+y(135009153849)+'" r="6" fill="#de6035"/>'+
    '<g class="labels"><text x="'+(split-22)+'" y="46" text-anchor="end">Feb 9, 2026</text><text x="872" y="192" text-anchor="end">Obligations</text></g></svg>';
}
export function renderHistory(x){
  const amounts=[x.prior,x.first,x.second,x.end].map((r,i)=>
    '<tr><th scope="row">'+['Nov 21, 2025','Feb 9, 2026','Feb 23, 2026','Aug 3, 2026'][i]+'</th><td>'+money(r.v)+'</td><td>'+money(r.o)+'</td><td>'+money(r.gap)+'</td></tr>').join('\n');
  return readFileSync(src('history.html'),'utf8')
    .replace('<!--CSS-->',()=>readFileSync(src('history.css'),'utf8'))
    .replace('<!--PLOT-->',()=>chart(x)).replace('<!--BALANCES-->',()=>amounts);
}
export function publishHistory(accepted){
  const csv=readFileSync('evidence/d013-actions.csv','utf8');
  const folder='release/d013/';
  const html=renderHistory(summarize(csv,accepted));
  mkdirSync(folder,{recursive:true});
  writeFileSync(folder+'index.html',html);
  writeFileSync(folder+'d013-actions.csv',csv);
  copyFileSync(src('d013-share.png'),folder+'share.png');
}
