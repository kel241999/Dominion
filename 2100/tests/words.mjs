// 2100 has to talk like 2100, and the two sides of a battle must never look alike.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const code=src.replace(/\/\*[\s\S]*?\*\//g,'').replace(/[A-Za-z0-9+/]{400,}/g,'');
const shown=code.match(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`|>[^<>]{3,}</g).filter(t=>/ /.test(t));
const banned=/\b(television|TV|reporters?|newspapers?|front[- ]page|morning news|helicopters?|wheeled|diesel|gasoline|jeeps?|the papers call|2030)\b/i,bad=shown.filter(t=>(banned.test(t)||/\bRPG\b/.test(t))&&t.length<4000).map(t=>{const m=t.match(banned)||t.match(/RPG/);return t.slice(Math.max(0,m.index-50),m.index+60)});
assert.deepEqual(bad,[],'old words are still on show');
assert(/apple-mobile-web-app-title" content="Dominion 2100"/.test(src));
const x={};new Function('D','globalThis','x',src.slice(src.indexOf('const rgb=h=>[1,3,5]'),src.indexOf('const B=D.Battle;if(!B)return;'))+';x.D=D')({},{},x);
const cols=[...src.slice(src.indexOf('D.NCOL='),src.indexOf('D.NCOL=')+1200).matchAll(/\['(#[0-9a-f]{6})','(#[0-9a-f]{6})'\]/g)].map(m=>[m[1],m[2]]);
assert(cols.length>=12);let moved=0;
for(const a of cols)for(const b of cols){const L=x.D.contrast2100([{col:a[0],col2:a[1]},{col:b[0],col2:b[1]}]);assert(x.D.apart(L[0].col,L[1].col)>=52,a[0]+' against '+b[0]);if(L[1].home)moved++;assert.equal(L[0].col,a[0])}
console.log('Words and colors of 2100 passed · '+cols.length**2+' pairings, '+moved+' recolored');
