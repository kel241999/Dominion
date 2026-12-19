// Run from the website source folder, or use the standalone Site checkout.
import fs from 'node:fs';
const read=p=>fs.readFileSync(p,'utf8');
const source=read(fs.existsSync('game.html')?'game.html':'../index.html');
const marker='\nD.ui.boot();';
if(!source.includes(marker))throw Error('Missing game boot');
const game=source.replace(marker,()=> '\n'+read('client.js')+marker);
fs.mkdirSync('worker',{recursive:true});
fs.writeFileSync('worker/index.js','const GAME='+JSON.stringify(game)+';\n'+read('server.mjs'));
