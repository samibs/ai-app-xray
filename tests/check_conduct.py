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
        rule="[...document.querySelectorAll('#rules>div')][7].innerText.replace(/\\n/g,' | ')"
        await pg.click('label:has(#app-other)'); assert 'No cases on file yet' in await pg.inner_text('#ccases')
        for d,want in (('bare','Ask the maker'),('notices','No sign found'),('clean','No sign found')):
            await pg.set_input_files('#dir',t+'/'+d); await pg.wait_for_timeout(300); x=await pg.evaluate(rule); print(d,x); assert x.startswith(want)
            if d=='bare': l=await pg.inner_text('#lists'); assert 'Free software it uses (2)' in l and 'Asks for sharing: @s/b' in l
        for a,maker,n in (('claude','Anthropic',2),('chatgpt','OpenAI',2)):
            await pg.click(f'label:has(#app-{a})'); assert maker in await pg.inner_text('#ctitle'); assert await pg.locator('#ccases article').count()==n
            await pg.locator('#cq [data-go]').first.click(); assert await pg.locator('#ccases details[open]').count()==1
            bad=await pg.evaluate("[...document.querySelectorAll('.claim')].filter(c=>!c.querySelector('a[href^=\"https://\"]')).length"); assert not bad
            await pg.click('#ccopy'); await pg.wait_for_timeout(100); assert maker in await pg.evaluate("navigator.clipboard.readText()")
            await pg.click('#goc'); await pg.wait_for_timeout(200); assert 'treats people' in await pg.evaluate('P') and 'behaves' in await pg.inner_text('#atitle')
            await pg.click('#go'); await pg.wait_for_timeout(200); assert 'hidden, undisclosed' in await pg.evaluate('P') and 'Public reports' in await pg.inner_text('#atitle')
        await pg.evaluate("document.querySelectorAll('#ccases details').forEach(d=>d.open=true)")
        await pg.click('label:has(#app-claude)'); await pg.locator('#ccases summary').first.click()
        await pg.locator('#conduct').screenshot(path=t+'/wide.png'); await pg.set_viewport_size({'width':390,'height':844}); await pg.locator('#conduct').screenshot(path=t+'/phone.png')
        assert await pg.evaluate("document.documentElement.scrollWidth")<=390; print('errors',errs,t); assert not errs; await b.close()
asyncio.run(main())
