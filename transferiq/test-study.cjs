const fs=require('fs'),assert=require('assert/strict')
const html=fs.readFileSync('index.html','utf8')
const ids=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],{add(){},value:'',selectedIndex:m[1]=='cap'?2:0}]))
global.document={querySelectorAll:q=>q.includes('select')?[ids.priority,ids.search]:[],getElementById:id=>ids[id]}
global.Option=class{}
Function(['players.js','evaluation.js','board.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n')+';return ranks')().forEach(p=>assert(Math.abs(p.score-.7*p.output-.3*p.cheap)<.001))
assert.equal(ids.count.textContent,'138 players')
ids.priority.selectedIndex=2;ids.priority.oninput();assert(ids.report.textContent.includes('60% affordability'))
ids.search.value='Woltemade';ids.search.oninput();assert(ids.detail.innerHTML.includes('€75m'))
ids.search.value='zzzzz';ids.search.oninput();assert(ids.next.disabled)
console.log('passed')
