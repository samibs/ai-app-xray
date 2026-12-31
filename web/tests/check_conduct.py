"""Run: python3 tests/check_conduct.py"""
import asyncio, json, os, tempfile
from playwright.async_api import async_playwright
PAGE='file://'+os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','index.html')
MOCK="window.claude={use:async n=>n=='sample'?Object.assign(async p=>{window.P=p;return{text:'## Short answer\\n- ok',sources:[{url:'https://a.com',title:'A'}]}},{limits:async()=>({webSearch:true})}):null}"
def app(root,files):
    for f,c in {'package.json':'{"name":"demo","version":"1"}',**files}.items():
        p=os.path.join(root,f); os.makedirs(os.path.dirname(p),exist_ok=True); open(p,'w').write(c)
pk=lambda n,l:json.dumps({'name':n,'version':'1','license':l})
async def main():
    t=tempfile.mkdtemp()
    app(t+'/bare',{'node_modules/a/package.json':pk('a','MIT'),'node_modules/@s/b/package.json':pk('@s/b','GPL-3.0'),'node_modules/@s/b/LICENSE':'text'})
    app(t+'/notices',{'node_modules/a/package.json':pk('a','MIT'),'THIRD-PARTY-NOTICES.txt':'a by someone '*40})
    app(t+'/clean',{'node_modules/a/package.json':pk('a','MIT'),'node_modules/a/LICENSE.md':'text'})
    async with async_playwright() as p:
        b=await p.chromium.launch(); c=await b.new_context(viewport={'width':1600,'height':900}); await c.grant_permissions(['clipboard-read','clipboard-write']); pg=await c.new_page(); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e))); await pg.add_init_script(MOCK); await pg.goto(PAGE,wait_until='domcontentloaded')
        rule="[...document.querySelectorAll('#rules>div')][10].innerText.replace(/\\n/g,' | ')"
        await pg.click('#csum'); await pg.click('label:has(#app-other)'); assert 'No cases on file yet' in await pg.inner_text('#ccases')
        for d,want in (('bare','No disclosure found'),('notices','Nothing found'),('clean','Nothing found')):
            await pg.set_input_files('#dir',t+'/'+d); await pg.wait_for_timeout(300); x=await pg.evaluate(rule); print(d,x); assert x.startswith(want)
            if d=='bare': l=await pg.inner_text('#lists'); assert 'Free software it uses (2)' in l and 'Asks for sharing: @s/b' in l
        for a,maker,n in (('claude','Anthropic',7),('chatgpt','OpenAI',6)):
            await pg.click(f'label:has(#app-{a})'); assert maker in await pg.inner_text('#ctitle'); assert await pg.locator('#ccases article').count()==n
            await pg.locator('#cq [data-go]').first.click(); assert await pg.locator('#ccases details[open]').count()==1
            bad=await pg.evaluate("[...document.querySelectorAll('.claim')].filter(c=>!c.querySelector('a[href^=\"https://\"]')).length"); assert not bad
            await pg.click('#ccopy'); await pg.wait_for_timeout(100); assert maker in await pg.evaluate("navigator.clipboard.readText()")
            await pg.click('#goc'); await pg.wait_for_timeout(200); assert 'treats people' in await pg.evaluate('P') and 'behaves' in await pg.inner_text('#atitle')
            await pg.click('#go'); await pg.wait_for_timeout(200); assert 'hidden, undisclosed' in await pg.evaluate('P') and 'Public reports' in await pg.inner_text('#atitle')
            await pg.click('#keepans'); assert 'not checked yet' in await pg.inner_text('#kept')
            for i in range(n):
                await pg.locator('[data-letter]').nth(i).click(); await pg.wait_for_timeout(60); l=await pg.evaluate("navigator.clipboard.readText()"); assert 'My questions' in l and 'undefined' not in l
            await pg.locator('[data-prog]').first.select_option('1')
        await pg.reload(); await pg.click('#csum'); assert await pg.locator('[data-prog]').first.input_value()=='1' and await pg.locator('#kept article').count()==1
        await pg.locator('[data-drop]').first.click(); assert await pg.locator('#kept article').count()==0
        def f(n,x): open(t+'/'+n,'w').write(x); return t+'/'+n
        async def cmp(a,b):
            await pg.set_input_files('#oldf',a); await pg.set_input_files('#newf',b); await pg.click('#cmpgo'); await pg.wait_for_timeout(200)
            return await pg.inner_text('#chtitle') if await pg.is_visible('#changes') else 'ERR '+await pg.inner_text('#etext')
        o=f('o.csv','id,seq\n1,AAA\n2,BBB\n3,CCC\n3,CCC\n4,<b>D</b>\n')
        x=await cmp(o,f('n.csv','id,seq\r\n4,<b>D</b>\r\n1,AAA\r\n2,BXB\r\n3,CCC\r\n\r\n')); print(x); assert x=='1 line removed, 1 line altered'
        await pg.click('#chcopy'); await pg.wait_for_timeout(60); assert '2 now' not in x and 'was: 2,BBB' in await pg.evaluate("navigator.clipboard.readText()")
        assert await cmp(o,o)=='Nothing was removed or altered'
        x=await cmp(f('o.json','{"meta":1,"rows":[{"id":1,"s":"A"},{"id":2,"s":"B"}]}'),f('n.json','{"rows":[{"id":1,"s":"A"}]}')); print(x); assert x=='1 entry removed'
        open(t+'/x.bin','wb').write(b'\0'*50); x=await cmp(o,t+'/x.bin'); print(x); assert 'not a text file' in x
        await cmp(o,f('n2.csv','id,seq\n1,AAA\n')); await pg.click('#chclose'); assert not await pg.is_visible('#changes')
        await pg.evaluate("document.querySelectorAll('#ccases details').forEach(d=>d.open=true)")
        await pg.click('label:has(#app-claude)'); await pg.locator('#ccases summary').first.click()
        await pg.evaluate('scrollTo(0,0)'); await pg.wait_for_timeout(3600); await pg.screenshot(path=t+'/wide.png',full_page=True); await pg.set_viewport_size({'width':390,'height':844}); await pg.locator('#conduct').screenshot(path=t+'/phone.png')
        assert await pg.evaluate("document.documentElement.scrollWidth")<=390; print('errors',errs,t); assert not errs; await b.close()
asyncio.run(main())
