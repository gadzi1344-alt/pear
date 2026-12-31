const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert');
(async()=>{const browser=await chromium.launch({});
try{for(const width of [320,390,430,768]){
let page=await browser.newPage({viewport:{width,height:760},hasTouch:true,isMobile:true});
let errors=[];page.on('pageerror',e=>errors.push(e.message))
await page.route('**/*',r=>{let path=new URL(r.request().url()).pathname;
if(path==='/')return r.fulfill({contentType:'text/html',body:'<div class="shell"><aside class="sidebar"><a href="/bots">Боты</a></aside><div class="workspace"><input><button>Выдать</button></div></div>'});
if(path==='/api/session')return r.fulfill({json:{actor:'creator',permissions:width===768?['accounts.read']:['*']}})
if(path==='/api/dashboard')return r.fulfill({json:{counts:{Users:28456,OnlineUsers:1242,Bots:194,BroadcastChannels:350},host:{Ready:true,CPUPercent:12,MemUsedBytes:5,MemTotalBytes:16}}});
if(path==='/api/accounts')return r.fulfill({json:{rows:[{ID:45,Username:'creator',FirstName:'Test'}]}})
return r.abort()
})
await page.goto('https://peargram-admin.duckdns.org/');
await page.evaluate(fs.readFileSync('shared/mobile.js','utf8'))
await page.evaluate(()=>window.pearPanel())
await page.locator('input[type=search]').fill('creator')
await page.locator('button',{hasText:'Найти'}).tap()
await page.locator('#results button').filter({hasText:'@creator'}).waitFor({timeout:2000})
assert.equal(await page.locator('#nums b').count(),width===768?0:6)
assert.equal(await page.locator('section').evaluate(n=>n.scrollWidth<=n.clientWidth),true)
assert.equal(await page.locator('section button').evaluateAll(bs=>bs.every(b=>b.offsetHeight>=44)),true)
await page.screenshot({path:'preview-'+width+'.png'})
await page.getByText('Все разделы').tap()
assert(await page.locator('.sidebar').isVisible())
assert.deepEqual(errors,[])
console.log(width,'passed')
await page.close()
}}finally{await browser.close()}})()
