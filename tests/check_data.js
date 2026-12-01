require('../js/chem.js'); require('../js/data.js');
const C = globalThis.Chem, D = globalThis.LabData;
let bad = 0, ids = {};
D.REACTIONS.forEach(r => {
  if (ids[r.id]) { console.log('DUP', r.id); bad++; } ids[r.id] = 1;
  [...r.r, ...r.p, ...(r.cat||[])].forEach(x => { if (!D.CHEM[x]) { console.log('MISSING', r.id, x); bad++; } });
  const rf = r.r.map(x => D.CHEM[x].f), pf = r.p.map(x => D.CHEM[x].f);
  let coef = r.coef || C.balance(rf, pf);
  if (!coef) { console.log('UNBALANCEABLE', r.id, rf.join('+'), '->', pf.join('+')); bad++; return; }
  const L = C.tally(rf.map((f,i)=>({formula:f,coef:coef[i]}))), Rt = C.tally(pf.map((f,i)=>({formula:f,coef:coef[rf.length+i]})));
  const ok = JSON.stringify(Object.keys(L).sort().map(k=>[k,L[k]])) === JSON.stringify(Object.keys(Rt).sort().map(k=>[k,Rt[k]]));
  if (!ok) { console.log('NOT BALANCED', r.id, coef); bad++; }
});
Object.keys(D.CHEM).forEach(k => { const c = D.CHEM[k]; if (c.f) { try { C.molarMass(c.f) } catch(e) { console.log('BADF', k, e.message); bad++; } } });
console.log('reactions:', D.REACTIONS.length, 'chemicals:', Object.keys(D.CHEM).length, 'shelf:', Object.keys(D.CHEM).filter(k=>D.CHEM[k].shelf!==false).length, 'problems:', bad);
const samp = D.REACTIONS.filter(r=>r.gen).slice(0,200).filter((_,i)=>i%9==0);
samp.forEach(r=>{const rf=r.r.map(x=>D.CHEM[x].f),pf=r.p.map(x=>D.CHEM[x].f);const c=C.balance(rf,pf);console.log(r.id, rf.join(' + '),'->',pf.join(' + '), c)});
