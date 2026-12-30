"""Run: python3 tests/check_apps.py (needs Playwright with Chromium)."""
import asyncio, os, json, tempfile
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__)); PAGE='file://'+os.path.join(HERE,'..','index.html')
MOCK="window.claude={use:async n=>n=='sample'?Object.assign(async p=>{window.P=p;return{text:'## Short answer\\n- ok',sources:[{url:'https://a.com',title:'A'}]}},{limits:async()=>({webSearch:true})}):null}"
def tree(root,name,ver,js,extra={}):
    os.makedirs(root); open(root+'/package.json','w').write(json.dumps({'name':name,'version':ver})); open(root+'/main.js','w').write(js)
    for k,v in extra.items(): open(root+'/'+k,'wb').write(v)
async def main():
    t=tempfile.mkdtemp()
    tree(t+'/c-old','Claude','20.3155.1',"native.umberFinchAsk();post('/device_check_token')",{'umber-finch.bin':os.urandom(255597)})
    tree(t+'/c-new','Claude','20.3155.2',"get('/api/desktop/features')")
    tree(t+'/g','ChatGPT','26.1212.1',"open('skysight');fetch('https://ab.chatgpt.com/v1')",{'devicecheck.node':b'x'*50})
    tree(t+'/cli','@anthropic-ai/claude-code','2.1.0',"event_logging")
    tree(t+'/chatgpt-resources','x','1',"hello()"); tree(t+'/plain','mystery','1',"hello()")
    async with async_playwright() as p:
        b=await p.chromium.launch(); c=await b.new_context(viewport={'width':1600,'height':900}); pg=await c.new_page(); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e))); await pg.add_init_script(MOCK); await pg.goto(PAGE,wait_until='domcontentloaded')
        pick=lambda a:pg.click(f'label:has(#app-{a})')
        async def scan(d):
            await pg.set_input_files('#dir',t+'/'+d); await pg.wait_for_timeout(250); await pg.wait_for_selector('#busy',state='hidden')
            return await pg.evaluate("({app:document.querySelector('[name=app]:checked').value,title:rtitle.textContent,found:[...document.querySelectorAll('#appchecks article')].filter(a=>a.textContent.startsWith('Found')).map(a=>a.querySelector('h3').textContent),text:appchecks.innerText,cards:[...document.querySelectorAll('#find article')].map(a=>a.id)})")
        r=await scan('c-old'); print(r['app'],r['title'],r['found'],r['cards']); assert r['app']=='claude' and len(r['found'])==2 and 'f-locked' in r['cards'] and 'f-known' not in r['cards'] and 'contains Umber Finch' in r['text']
        r=await scan('c-new'); assert len(r['found'])==1 and 'was removed' in r['text']
        await pg.select_option('#cmp',index=1); d=await pg.inner_text('#diff'); print(d[:260]); assert 'Umber Finch' in d
        r=await scan('g'); print(r['app'],r['title'],r['found']); assert r['app']=='chatgpt' and len(r['found'])==3
        assert (await scan('cli'))['app']=='other'
        assert (await scan('chatgpt-resources'))['app']=='chatgpt'
        await pick('claude'); r=await scan('plain'); assert r['app']=='claude' and 'do not say which app' in r['text']
        for a,n in (('claude',22),('chatgpt',24),('other',15)):
            await pick(a); await pg.click('#test'); await pg.wait_for_timeout(400); x=await pg.inner_text('#pattern'); print(a,x[:60]); assert f'{n} of {n}' in x
            if a!='other':
                await pg.evaluate("document.querySelector('#where').parentElement.open=true"); await c.grant_permissions(['clipboard-read','clipboard-write'])
                for i in (0,1,2):
                    await pg.locator('[data-copy]').nth(i).click(); await pg.wait_for_timeout(80); print('  ',await pg.evaluate("navigator.clipboard.readText()"))
                assert not await pg.is_visible('#q'); await pg.click('#go'); await pg.wait_for_timeout(200); assert 'ok' in await pg.inner_text('#atext')
            await pg.click('#copy')
        assert await pg.is_visible('#q'); await pick('chatgpt'); await pg.reload(); assert await pg.is_checked('#app-chatgpt')
        for w,s in ((390,'phone'),(1600,'wide')):
            await pg.set_viewport_size({'width':w,'height':844}); await pg.screenshot(path=t+f'/{s}-home.png',full_page=True)
            await pg.click('#test'); await pg.wait_for_timeout(500); await pg.screenshot(path=t+f'/{s}.png',full_page=True); assert await pg.evaluate("document.documentElement.scrollWidth")<=w
            await pg.reload()
        print('errors',errs,t); assert not errs; await b.close()
asyncio.run(main())
