import asyncio,time
from playwright.async_api import async_playwright as P
MOCK="""window.__saved=[];window.claude={use:async n=>n=='downloads'?{save:async f=>{__saved.push(f)}}:n=='sample'?Object.assign(async(p,o)=>{if(p.includes('SLOW'))await new Promise(()=>{});o.onText({text:'## Short answer\\n- hi <img src=x onerror=1>'});return{text:'## Short answer\\n- hi **b** <img src=x>',sources:[{url:'https://a.com/x',title:'A<b>'},{url:'javascript:1',title:'no'}]}},{limits:async()=>({webSearch:true})}):null}"""
async def main():
  async with P() as p:
    b=await p.chromium.launch()
    for mock in (True,False):
      c=await b.new_context(viewport={'width':390,'height':844});pg=await c.new_page();errs=[]
      pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'ERR_' not in m.text else None)
      if mock:await pg.add_init_script(MOCK)
      await pg.goto('file://'+str(__import__('pathlib').Path(__file__).resolve().parent.parent/'index.html'),wait_until='domcontentloaded')
      if not mock:
        await pg.click('label:has(#app-other)');await pg.fill('#q','X');await pg.click('#go');await pg.wait_for_timeout(500);print('nosample:',await pg.inner_text('#etext'),errs);continue
      await pg.screenshot(path='home.png',full_page=True)
      async def scan(f):
        t=time.time();await pg.set_input_files('#file',f);await pg.wait_for_selector('#busy',state='hidden',timeout=300000)
        if await pg.is_visible('#err'):print(f,'ERR',await pg.inner_text('#etext'));return
        r=await pg.evaluate("({l:rsub.textContent,t:rtitle.textContent,f:[...document.querySelectorAll('#find article')].map(a=>a.id+':'+a.querySelector('.tag')?.textContent+':'+a.querySelector('summary')?.textContent),x:lists.innerText.slice(0,350)})")
        print(f.split('/')[-1],round(time.time()-t,1),'s',r)
      for f in ['d.vsix','z64.zip','p.crx','nest.zip','real.asar','bad.zip','x.dmg','empty.bin','asar.tgz']: await scan(f)
      import glob
      for f in sorted(glob.glob('../pk/*.tgz')):await scan(f)
      await pg.evaluate("document.querySelectorAll('#find details').forEach(d=>d.open=true)")
      print((await pg.inner_text('#find'))[:3500])
      # compare
      await pg.select_option('#cmp',index=3);print('DIFF',(await pg.inner_text('#diff'))[:300])
      await c.grant_permissions(['clipboard-read','clipboard-write']);await pg.click('#copy');await pg.wait_for_timeout(300);print('toast',await pg.inner_text('#toast'))
      await pg.click('#save');await pg.wait_for_timeout(200);print('saved',await pg.evaluate("[__saved.length,__saved[0].filename,__saved[0].data.length]"))
      await pg.locator('#strip button').first.click(force=True);print('strip',await pg.inner_text('#stripnote'))
      n=await pg.locator('#hlist article').count();await pg.locator('[data-del]').first.click();print('del',n,await pg.locator('#hlist article').count())
      await pg.locator('[data-open]').nth(1).click();print('open',await pg.inner_text('#rsub'))
      await pg.click('#test');await pg.wait_for_selector('#busy',state='hidden');print('TEST',await pg.inner_text('#pattern'))
      await pg.wait_for_timeout(300);await pg.screenshot(path='res.png',full_page=True)
      print('overflow',await pg.evaluate("document.documentElement.scrollWidth"))
      await pg.click('#again')
      await pg.fill('#q','Cursor');await pg.click('#go');await pg.wait_for_timeout(300);print('ANS',await pg.inner_html('#atext'),await pg.inner_html('#asrc'))
      await pg.fill('#q','SLOW');await pg.click('#go');await pg.wait_for_timeout(200);await pg.click('#stop');await pg.wait_for_timeout(200);print('stop',await pg.inner_text('#toast'),await pg.is_enabled('#go'))
      await pg.set_input_files('#file',glob.glob('../pk/google*')[0]);await pg.wait_for_timeout(500);await pg.click('#cancel');await pg.wait_for_timeout(200);print('cancel',await pg.inner_text('#toast'),await pg.is_enabled('#pick'))
      await pg.reload();print('persist',await pg.locator('#hlist article').count())
      await pg.click('#clear');await pg.click('#clear');print('clear',await pg.is_visible('#hist'))
      await pg.click('summary');print('where',len(await pg.inner_text('#where')))
      await pg.set_viewport_size({'width':1600,'height':900})
      await pg.set_input_files('#dir','src');await pg.wait_for_timeout(1500);print('dir',await pg.inner_text('#rsub'))
      async with pg.expect_file_chooser() as fc: await pg.click('#pick')
      print('pickdir visible',await pg.is_visible('#pickdir'))
      await pg.click('#test');await pg.wait_for_timeout(1500);await pg.emulate_media(color_scheme='dark');await pg.screenshot(path='wide.png',full_page=True)
      print('errs',errs)
    await b.close()
asyncio.run(main())
