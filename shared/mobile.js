(()=>{
if(location.origin!=='https://peargram-admin.duckdns.org'||window.pearPanel)return;
let viewport=document.querySelector('meta[name=viewport]');
if(!viewport){viewport=document.createElement('meta');viewport.name='viewport';document.head.append(viewport)}
viewport.content='width=device-width, initial-scale=1';
const css=document.createElement('style');css.textContent=`
@media(max-width:900px){
html body .shell, html body .shell.shell--nav-collapsed{display:block;min-width:0}
html body .shell .sidebar{display:none}
html body .shell .workspace{min-width:0;width:100%;margin:0}
html body .shell .topbar{position:static;display:flex;flex-flow:row wrap;gap:8px;align-items:center;padding:12px}
html body .shell .topbar-actions,html body .topbar-page-actions{flex-wrap:wrap;max-width:100%}
html body .shell .topbar .nav-toggle{display:none}
html body .shell .content{padding:12px;min-width:0;max-width:100%;box-sizing:border-box}
html body :is(.content,.modal-body,.table-wrap,.data-table-wrap){overflow-x:auto}
html body :is(.modal,.dialog){box-sizing:border-box;max-width:calc(100vw - 16px);max-height:92dvh;overflow:auto}
html body :is(input:not([type=checkbox]):not([type=radio]),select,textarea){font-size:16px!important;max-width:100%;box-sizing:border-box}
html body :is(.btn,.icon-btn,button:not(.switch),input:not([type=checkbox]):not([type=radio]):not([type=range]),select){min-height:44px}
html body :is(button,a,input,select,textarea,[role=button],tr){touch-action:manipulation}
html body .icon-btn{min-width:44px}
html body .shell .actor-pill{overflow-wrap:anywhere}
html body :is(.modal-backdrop,.topbar){backdrop-filter:none!important}
html body :is(.nav-list,.topbar,.btn){transition:none!important}
html body .sticker-doc-cell{content-visibility:auto;contain-intrinsic-size:84px}
}
html.pg-show-nav .shell .sidebar{display:flex!important;position:static!important;width:auto!important;max-height:none;height:auto}
html.pg-show-nav .sidebar .nav-list{display:flex;flex-direction:column}
html.pg-show-nav .sidebar .sidebar-status{display:flex;flex-wrap:wrap}
`;document.head.append(css)
const host=document.createElement('div');document.body.append(host)
const root=host.attachShadow({mode:'open'})
root.innerHTML=`<style>
*{box-sizing:border-box}section{font:15px/1.45 system-ui,sans-serif;position:fixed;inset:0;background:#0d1117;color:#f2f5fc;z-index:2147483640;overflow:auto;overscroll-behavior:contain;color-scheme:dark;-webkit-text-size-adjust:100%}
main{max-width:680px;margin:auto;padding:16px 16px 36px}
header,.row{display:flex;align-items:center;justify-content:space-between;gap:10px}
h1{font-size:24px;letter-spacing:-.7px;margin:6px 0 14px}h2{font-size:13px;font-weight:600;letter-spacing:.5px;color:#9daaba;margin:22px 0 9px}
small{display:block;color:#a6b1c2;font-size:13px}b{font-size:23px}
button,input{font:inherit;touch-action:manipulation;color:inherit;min-width:0;min-height:48px;border-radius:14px;border:1px solid #29313e;background:#191f29;padding:11px 13px;text-align:left;overflow-wrap:anywhere}
button{cursor:pointer;font-weight:550}button:active{background:#374635;transform:scale(.986)}button:focus-visible,input:focus-visible{outline:2px solid #b6f577}
input{font-size:16px;flex:1}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.tile{border-radius:16px;background:#1a222e;padding:14px 12px}
.tile:first-child{background:linear-gradient(130deg,#23543e,#123834)}.tile:first-child b{color:#c3ff95}
.accent{background:#b6f577;color:#102012;text-align:center}.accent:active{background:#8acb57}
#results button{width:100%;margin-top:7px;display:block}
#status{color:#b6f577;font-size:13px;margin:12px 0}
@media(min-width:570px){.grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
</style><section hidden><main>
<header><h1>PearGram Admin</h1><button id="close">Закрыть</button></header>
<div id="status" role="status"></div><div class="grid" id="nums"></div>
<form hidden><h2>ПОИСК АККАУНТА</h2><div class="row"><input aria-label="Поиск аккаунта" placeholder="Имя или @username" type="search" maxlength="96" autocomplete="off" required><button class="accent">Найти</button></div><div id="results"></div></form>
<h2>РАЗДЕЛЫ</h2><div class="grid" id="routes"></div>
<h2>ПАНЕЛЬ</h2><div class="grid"><button id="nav">Все разделы</button><button id="refresh">Обновить</button></div>
</main></section>`
const el=s=>root.querySelector(s), panel=el('section')
let controller,lastOverflow='',search=0
function close(){
 if(panel.hidden)return
 panel.hidden=true;controller?.abort();search++;document.documentElement.style.overflow=lastOverflow
 el('#results').replaceChildren();el('#nums').replaceChildren();el('input').value=''
}
function route(url){
 close();document.documentElement.classList.remove('pg-show-nav')
 const link=document.querySelector('.sidebar a[href="'+url+'"]')
 if(link)link.click();else location.assign(url)
}
const links=[
['Обзор','/',''],['Аккаунты','/accounts','accounts.read'],['Подарки','/star-gift-catalog','stargifts.read'],['Выдать подарок','/give-gifts','stargifts.manage'],['Закрытые NFT','/pear-exclusive-gifts','stargifts.manage'],['Premium','/premium','premium.manage'],['Рейтинги','/account-ratings','ratings.read'],['Боты','/bots','bots.read'],['Группы и каналы','/channels','channels.read'],['Жалобы','/moderation','moderation.review'],['Хранилище','/storage','storage.read'],['Настройки','/server-settings','server.manage']]
function button(id,title,fn){const b=document.createElement('button');b.type='button';b.textContent=title;b.onclick=fn;el(id).append(b)}
async function get(path,signal){
 const r=await fetch(path,{credentials:'same-origin',cache:'no-store',redirect:'error',signal})
 if(!r.ok)throw Error();return r.json()
}
async function open(){
 if(!document.querySelector('.shell .workspace'))return false
 if(panel.hidden){lastOverflow=document.documentElement.style.overflow;document.documentElement.style.overflow='hidden'}
 panel.hidden=false;controller?.abort();controller=new AbortController();const {signal}=controller
 el('#nums').replaceChildren();el('#routes').replaceChildren();el('form').hidden=true
 el('#status').textContent='Загружаем сводку…'
 try{
 const s=await get('/api/session',signal);if(signal.aborted)return true
 const can=k=>!k||s.permissions?.includes('*')||s.permissions?.includes(k)
 el('form').hidden=!can('accounts.read')
 links.filter(l=>can(l[2])).forEach(([title,url])=>button('#routes',title,()=>route(url)))
 el('#status').textContent=s.actor||'PearGram'
 if(can('dashboard.read')){
 const {counts:c,host:h}=await get('/api/dashboard',signal);if(signal.aborted)return true
 const items=[['В сети',c.OnlineUsers],['Аккаунты',c.Users],['Боты',c.Bots],['Каналы',c.BroadcastChannels]]
 if(h?.Ready&&h.MemTotalBytes>0)items.push(['Процессор',Math.round(h.CPUPercent)+'%'],['Память',Math.round(h.MemUsedBytes*100/h.MemTotalBytes)+'%'])
 for(const [key,value] of items){if(value==null)continue;const a=document.createElement('div');a.className='tile';const b=document.createElement('b'),k=document.createElement('small');b.textContent=value.toLocaleString('ru-RU');k.textContent=key;a.append(b,k);el('#nums').append(a)}
 }
 }catch(e){if(!signal.aborted)el('#status').textContent='Не удалось загрузить данные. Проверьте вход и подключение.'}
 return true
}
el('form').onsubmit=async e=>{
 e.preventDefault();const q=el('input').value.trim();if(!q)return
 const i=++search,box=el('#results');box.textContent='Ищем…'
 try{const {rows}=await get('/api/accounts?limit=20&q='+encodeURIComponent(q),controller.signal);if(i!==search)return
 box.textContent=rows?.length?'':'Совпадений нет'
 for(const r of rows||[])if(Number.isSafeInteger(r.ID))button('#results',[(r.FirstName||''),r.Username?'@'+r.Username:'',String(r.ID)].filter(Boolean).join(' · '),()=>route('/accounts/'+r.ID))
 }catch{if(i===search)box.textContent='Не удалось выполнить поиск.'}
}
el('#nav').onclick=()=>{close();document.documentElement.classList.add('pg-show-nav');window.scrollTo(0,0)}
document.addEventListener('click',e=>{if(e.target.closest?.('.sidebar a'))document.documentElement.classList.remove('pg-show-nav')},true)
el('#close').onclick=close;el('#refresh').onclick=open
window.pearPanel=()=>{if(panel.hidden)open();else close()}
window.pearBack=()=>{if(!panel.hidden){close();return true}return false}
window.addEventListener('pagehide',close)
document.addEventListener('visibilitychange',()=>{if(document.hidden)close()})
})();
