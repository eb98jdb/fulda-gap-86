// Prints every RADIO.say line written out in full, with the station that says it; conditional station and text on the same test are paired
const fs=require('fs'),path=require('path'),R=path.join(__dirname, '..');const acorn=require(path.join(R,'node_modules/acorn'));
const out=[];
for(const f of fs.readdirSync(R+'/src').filter(f=>f.endsWith('.js')).sort()){const s=fs.readFileSync(R+'/src/'+f,'utf8');const a=acorn.parse(s,{ecmaVersion:2022,locations:true,allowReturnOutsideFunction:true});
 const src=n=>s.slice(n.start,n.end);
 const lits=(n,c)=>{if(!n)return[];switch(n.type){case'Literal':return typeof n.value==='string'?[[n.value,c]]:[];case'TemplateLiteral':return n.expressions.length?[]:[[n.quasis[0].value.cooked,c]];
  case'ConditionalExpression':{const t=src(n.test);return t in c?lits(c[t]?n.consequent:n.alternate,c):[...lits(n.consequent,{...c,[t]:true}),...lits(n.alternate,{...c,[t]:false})]}
  case'ArrayExpression':return n.elements.flatMap(e=>lits(e,c));case'LogicalExpression':return[...lits(n.left,c),...lits(n.right,c)];case'CallExpression':return /^e?pick$/.test(n.callee.name||'')?lits(n.arguments[0],c):[];}return[]};
 (function w(n){if(!n||typeof n!=='object')return;if(Array.isArray(n))return n.forEach(w);if(n.type==='CallExpression'&&n.callee.type==='MemberExpression'&&n.callee.object.name==='RADIO'&&n.callee.property.name==='say')
  for(const[fr,c]of lits(n.arguments[0],{}))for(const[t]of lits(n.arguments[1],c))out.push([fr,t,f+':'+n.loc.start.line]);for(const k in n)if(k!=='loc')w(n[k])})(a)}
console.log(JSON.stringify(out));
