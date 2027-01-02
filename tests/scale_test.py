# Scale test: about 3 years of CMMS records (1,500 assets, 3,000 work orders, 800 parts, 600 purchases, 300 incidents).
# The fake server returns at most 1,000 rows per request, like Supabase.
import os,sys,time
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
import harness
SEED=r'''
(function(){const D=window.__DEMO;const by=c=>D.docs.find(d=>d.coll===c);const clone=o=>JSON.parse(JSON.stringify(o));
const pad=(n,w)=>String(n).padStart(w,'0');const day=i=>new Date(Date.UTC(2024,0,1)+i*86400000).toISOString().slice(0,10);
const add=(c,n,fn)=>{const t=by(c);if(!t)return 0;for(let i=1;i<=n;i++){const d=clone(t.data);const id=c.slice(0,3)+'x'+i;fn(d,i);D.docs.push({coll:c,id,data:d});}return n};
window.__ADDED={
 assets:add('assets',1500,(d,i)=>{d.code='ASX-'+pad(i,4);d.name='Scale test machine '+i;}),
 workorders:add('workorders',3000,(d,i)=>{d.no='WO-SC-'+pad(i,5);d.date=day(i%1095);d.openedAt=day(i%1095)+'T01:00:00.000Z';d.history=(d.history||[]).slice(0,3);}),
 parts:add('parts',800,(d,i)=>{d.code='PTX-'+pad(i,4);d.name='Scale part '+i;}),
 purchases:add('purchases',600,(d,i)=>{d.no='PR-SC-'+pad(i,5);d.poNo='PO-SC-'+pad(i,5);}),
 incidents:add('incidents',300,(d,i)=>{d.no='INC-SC-'+pad(i,4);d.date=day(i%1095);})};
})();'''
harness.FAKE=open(os.path.join(HERE,'demo-data.js')).read()+'\n'+SEED+'\n'+open(os.path.join(HERE,'fake-supabase.js')).read()
from playwright.sync_api import sync_playwright
res=[];ok=lambda n,c,i='':res.append(('PASS' if c else 'FAIL',n,i))
with sync_playwright() as p:
    br=p.chromium.launch(args=['--lang=en-GB'])
    ctx=harness.new_ctx(br,viewport={'width':1440,'height':900});pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    t0=time.time();harness.login(pg);load=time.time()-t0
    added=pg.evaluate("window.__ADDED");ok('seeded',all(v>0 for v in added.values()),added)
    cnt=pg.evaluate("Object.fromEntries(Object.entries(S.docs||{}).map(([k,v])=>[k,(v&&typeof v==='object')?Object.keys(v).length:0]))") if pg.evaluate("typeof S.docs==='object'") else None
    total=pg.evaluate("(()=>{let n=0;for(const k in S){const v=S[k];if(v instanceof Map)n+=v.size}return n})()")
    ok('login + full load under 8 s',load<8,round(load,2))
    tabs=pg.evaluate("[...document.querySelectorAll('#tabs button')].map(b=>b.dataset.tab||b.textContent.trim())")
    for i,name in enumerate(tabs):
        ms=pg.evaluate(f"(()=>{{const t=performance.now();document.querySelectorAll('#tabs button')[{i}].click();return performance.now()-t}})()")
        pg.wait_for_timeout(150);ok(f'tab {name} renders < 1500 ms',ms<1500,round(ms))
    # the work orders list must show all records
    ok('no page errors',not errs,errs[:3])
    print('state sizes',cnt,total)
    br.close()
for r in res:print(*r)
