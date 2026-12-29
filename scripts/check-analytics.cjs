// Run with node --test scripts/check-analytics.cjs. No network requests or real GA data.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const script=fs.readFileSync(path.join(__dirname,'../assets/analytics.js'),'utf8');
function mock({mode='public',stored=null,gpc=false,origin='https://pulsagi.com'}={}){
 const key='pulsagi-main-analytics-v1',events={},tags=[],preferences={}; if(stored)preferences[key]=stored;
 const make=tag=>({tag,children:[],dataset:{},handlers:{},setAttribute(k,v){this[k]=v},append(...items){this.children.push(...items)},addEventListener(k,fn){this.handlers[k]=fn},remove(){this.removed=true}});
 const allow=make('button'),deny=make('button'),status=make('p'); const body=make('body');
 const doc={currentScript:{dataset:{analytics:mode},src:'https://pulsagi.com/assets/analytics.js'},title:'Pulsagi',cookie:'',head:{append(t){tags.push(t)}},body,createElement:make,querySelector(sel){if(sel==='[data-analytics-status]')return status;return body.children.find(x=>x.className==='pulsagi-analytics-notice'&&!x.removed)},querySelectorAll(sel){return sel.includes('allow')?[allow]:[deny]},addEventListener(k,f){events['doc-'+k]=f}};
 const window={addEventListener(k,fn){events[k]=fn}};let reloads=0;
 vm.runInNewContext(script,{window,document:doc,navigator:{globalPrivacyControl:gpc},location:{origin,pathname:'/article/',search:'?private=not-sent',hash:'#secret',reload(){reloads++}},localStorage:{getItem(k){return preferences[k]??null},setItem(k,v){preferences[k]=v}},URL,Date});
 const panel=()=>body.children.find(x=>!x.removed);
 return {tags,doc,window,allow,deny,status,preferences,panel,events,reloads:()=>reloads};
}
test('fresh page does not load a remote tag; decline persists without tracking',()=>{
 const m=mock();assert.equal(m.tags.length,0);assert(m.panel());const buttons=m.panel().children[2].children;buttons[1].handlers.click();assert.equal(m.tags.length,0);assert.equal(m.preferences['pulsagi-main-analytics-v1'],'denied');assert.equal(m.panel(),undefined);
});
test('explicit allow loads original GA property, not GTM, and sends sanitized page view',()=>{
 const m=mock();m.panel().children[2].children[0].handlers.click();
 assert.equal(m.tags.length,1);assert.match(m.tags[0].src,/gtag\/js\?id=G-S55MNPYJF8/);
 const commands=m.window.dataLayer.map(x=>Array.from(x));const page=commands.find(x=>x[0]==='event'&&x[1]==='page_view');
 assert.equal(page[2].page_location,'https://pulsagi.com/article/');assert.equal(page[2].page_referrer,'');
 const config=commands.find(x=>x[0]==='config');assert.equal(config[2].send_page_view,false);assert.equal(config[2].allow_google_signals,false);
 const consent=commands.find(x=>x[0]==='consent'&&x[1]==='update');assert.equal(consent[2].ad_storage,'denied');assert.equal(consent[2].analytics_storage,'granted');
});
test('persisted denial and GPC keep analytics off',()=>{assert.equal(mock({stored:'denied'}).tags.length,0);const m=mock({stored:'allowed',gpc:true});assert.equal(m.tags.length,0);assert.equal(m.allow.disabled,true);});
test('settings page edits preference but never loads a tag',()=>{const m=mock({mode:'settings'});m.allow.handlers.click();assert.equal(m.tags.length,0);assert.equal(m.preferences['pulsagi-main-analytics-v1'],'allowed');m.deny.handlers.click();assert.equal(m.preferences['pulsagi-main-analytics-v1'],'denied');assert.equal(m.window['ga-disable-G-S55MNPYJF8'],true);});
test('preview/noncanonical host cannot load production analytics',()=>{assert.equal(mock({stored:'allowed',origin:'http://localhost:8000'}).tags.length,0);});
test('cross-tab withdrawal disables future hits and reloads an active public page',()=>{const m=mock({stored:'allowed'});assert.equal(m.tags.length,1);m.preferences['pulsagi-main-analytics-v1']='denied';m.events.storage({key:'pulsagi-main-analytics-v1'});assert.equal(m.window['ga-disable-G-S55MNPYJF8'],true);assert.equal(m.reloads(),1);});
test('consented product click only tracks the allowlisted product and safe path',()=>{const m=mock({stored:'allowed'});m.events['doc-click']({target:{closest(){return {href:'https://vault.pulsagi.com/app?secret=do-not-send',classList:{contains(){return true}}}}}});const cmd=m.window.dataLayer.map(x=>Array.from(x)).find(x=>x[1]==='vault_link_click');assert.equal(cmd[2].product,'vault');assert(!JSON.stringify(cmd).includes('secret'));});
