/* loads the engine into node. usage: const {D}=require('./eng')(dir) */
const fs=require('fs'),vm=require('vm'),path=require('path');
module.exports=(dir='src',files=dir==='new'?['core','data','geo','sim','econ','pol','dip','war','me','more','action','systems','battle','stand']:['core','data','geo','sim','econ','pol','dip','war','me','battle'])=>{globalThis.D={};for(const f of files)vm.runInThisContext(fs.readFileSync(path.join(__dirname,'..',dir,f+'.js'),'utf8'),{filename:dir+'/'+f+'.js'});return globalThis.D};
