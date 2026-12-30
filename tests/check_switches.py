"""Numbered remote switches: found, named again when the name is in the files, and not invented in ordinary apps."""
import asyncio,http.server,threading,functools,os,tempfile,pathlib
from playwright.async_api import async_playwright
ROOT=str(pathlib.Path(__file__).resolve().parent.parent)
def h(s):
    x=0
    for c in s:x=(x*31+ord(c))&0xffffffff
    return str(x)
A={'package.json':'{"name":"x","version":"1.0.0"}',
 'main.js':'var api={isQuietCaptureOn:()=>q,z:1};function q(){return Y("3000000001")}var K="3000000002";function u(){log("[sync] upload stopped by the maker");return Y(K)}initGrowthBook();'+''.join(f'Y("{2000000000+i}");' for i in range(12))+f'Y("{h("secret_night_mode")}");n.includes("3111111119");d="20261230";R={{3000000004:{{rule:"remote"}},9:{{flag:"3000000005"}}}};Y(z?"3000000006":"3000000007");V("view","3000000008",f)',
 'ui.js':'const a=lz("__gb__3000000003"),b=lz("amber_direct_name"),c=["secret_night_mode"];x("other_word_here")'}
B={'package.json':'{"name":"y","version":"1.0.0"}','main.js':'call("3000000001");id="3000000002";show("some_long_name")'}
C={**A,'package.json':'{"name":"x","version":"1.1.0"}','main.js':A['main.js']+'Y("3999999999");'}
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
async def main():
    sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT));threading.Thread(target=sv.serve_forever,daemon=True).start();bad=[]
    def ok(c,m):
        print('ok  ' if c else 'FAIL',m)
        if not c:bad.append(m)
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':390,'height':844});er=[];pg.on('pageerror',lambda e:er.append(str(e)))
        await pg.goto(f'http://127.0.0.1:{sv.server_port}/index.html')
        async def scan(F):
            d=tempfile.mkdtemp()
            for k,v in F.items():open(os.path.join(d,k),'w').write(v)
            await pg.set_input_files('#dir',d);await pg.wait_for_timeout(300);await pg.wait_for_selector('#busy',state='hidden');return {x[0]:x for x in await pg.evaluate("JSON.parse(localStorage.getItem('ai-xray-scans'))[0].sw")}
        s=await scan(A)
        ok(s.get('3000000001',[0]*5)[2]=='isQuietCaptureOn','number in a call, with the function name');ok('upload stopped' in s.get('3000000002',['']*5)[3],'number kept in a variable, with nearby words')
        ok(all(f'300000000{i}' in s for i in range(4,9)),'numbers in tables, settings and choices')
        ok('3000000003' in s,'number in the web part');ok(s.get(h('secret_night_mode'),['']*5)[1]=='secret_night_mode','name put back');ok(s.get(h('amber_direct_name'),['']*5)[1]=='amber_direct_name','switch used by name')
        ok('3111111119' not in s and '20261230' not in s and h('other_word_here') not in s,'ordinary numbers and words left out')
        await pg.fill('#swq','night');ok(await pg.locator('#swl li').count()==1,'search box');await pg.fill('#swq','zzzz');ok('No switch matches' in await pg.inner_text('#swn'),'empty search says so')
        await pg.fill('#swq','');await pg.select_option('#swg','watch');ok('isQuietCaptureOn' in await pg.inner_text('#swl'),'group filter');ok(await pg.evaluate('document.documentElement.scrollWidth')<=390,'fits a phone')
        await scan(C);await pg.select_option('#cmp',index=1);ok('3999999999' in await pg.inner_text('#diff'),'comparison shows the new switch')
        ok(not await scan(B),'app without a switch service: none invented');print('errors',er,'fails',len(bad));await b.close()
asyncio.run(main())
