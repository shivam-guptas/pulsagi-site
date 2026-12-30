const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
test('Vault and Chat product pages have canonical URLs, shared product navigation and distinct app links',()=>{
 for(const p of ['vault','chat']){
  const h=read(p+'/index.html');assert(h.includes('rel="canonical" href="https://pulsagi.com/'+p+'/"'));
  assert(h.includes('href="/vault/"'));assert(h.includes('href="/chat/"'));
  assert(h.includes('href="https://'+p+'.pulsagi.com/'+(p==='vault'?'app':'')+'"'));
  assert.match(h,/data-analytics="public"/);
  assert.doesNotMatch(h,/\/vault\.js|\/crypto-v2\.js|\/auth\/login/);
 }
});
test('moved legal documents are canonical, static, linked, and in sitemap',()=>{
 const sitemap=read('sitemap.xml'),landing=read('vault/index.html');
 for(const p of ['privacy','terms','security','security/disclosure','security/continuity']){
  const h=read('vault/'+p+'/index.html'),url='https://pulsagi.com/vault/'+p+'/';
  assert(h.includes('rel="canonical" href="'+url+'"'));assert(sitemap.includes('<loc>'+url+'</loc>'));
  assert.match(h,/Content-Security-Policy/);assert.doesNotMatch(h,/<script\b|<iframe\b|<form\b/);
  assert.doesNotMatch(h,/@gmail\.com|shivam@pulsagi\.com/i);
 }
 for(const p of ['privacy','terms','security'])assert(landing.includes('href="/vault/'+p+'/"'));
 assert.match(landing,/href="\/privacy\/#analytics-settings"/);
 assert.match(read('vault/privacy/index.html'),/Google API Services User Data Policy/);
 assert.match(read('vault/privacy/index.html'),/Supabase Auth/);
 assert.match(read('vault/privacy/index.html'),/Zoho Mail:/);
 assert.match(read('vault/security/index.html'),/https:\/\/vault\.pulsagi\.com\/security\/offline-reader\.html/);
 const paper=read('vault/security/whitepaper.md');
 assert.match(paper,/Canonical security overview: https:\/\/pulsagi\.com\/vault\/security\//);
 assert.match(paper,/has not yet\s+commissioned an independent audit/);
 assert.match(paper,/Security contact: security@pulsagi\.com/);
 assert.match(landing,/\$1<small>/);assert.match(landing,/\$30<small>/);
 assert.match(read('vault/landing.css'),/\.footer \.footer-layout\{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center/);
});
test('product documentation does not claim quantum-proof security or a completed audit',()=>{
 for(const p of ['vault/index.html','vault/security/index.html','vault/security/whitepaper.md']) {
  const s=read(p);assert.match(s,/post.quantum/i);assert.match(s,/independent/i);
 }
});
