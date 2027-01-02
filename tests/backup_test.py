# Full backup ZIP (admin): records (JSON + CSV), backup.json for Import, attachments; monthly reminder on Overview
import os,sys,zipfile,json
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
import harness
SEED=r'''(function(){const D=window.__DEMO;const w=D.docs.find(d=>d.coll==='workorders');w.data.files=[{id:'workorders/'+w.id+'/a1-photo.jpg',name:'photo.jpg',kind:'Photo',ct:'image/jpeg',size:1000}];
const p=D.docs.find(d=>d.coll==='purchases');if(p){p.data.lines=(p.data.lines||[]);p.data.invoices=[{no:'INV1',files:[{id:'purchases/'+p.id+'/b2-inv.pdf',name:'inv.pdf',kind:'Invoice'}]}];}})();'''
harness.FAKE=open(os.path.join(HERE,'demo-data.js')).read()+'\n'+SEED+'\n'+open(os.path.join(HERE,'fake-supabase.js')).read()
from playwright.sync_api import sync_playwright
res=[];ok=lambda n,c,i='':res.append(('PASS' if c else 'FAIL',n,i))
with sync_playwright() as p:
    br=p.chromium.launch(args=['--lang=en-GB'])
    ctx=harness.new_ctx(br,viewport={'width':1440,'height':900},accept_downloads=True);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    harness.login(pg)
    ok('admin sees backup reminder on Overview',pg.is_visible('#bkDue'))
    pg.click('#bkDue button');pg.wait_for_timeout(600)
    ok('goes to Settings with backup button',pg.is_visible('#bkZip'))
    with pg.expect_download(timeout=30000) as dl: pg.click('#bkZip')
    pg.wait_for_timeout(800)
    f=os.path.join(HERE,'out','cmms_backup.zip');os.makedirs(os.path.dirname(f),exist_ok=True);dl.value.save_as(f)
    z=zipfile.ZipFile(f);names=z.namelist();ok('zip valid',z.testzip() is None)
    man=json.loads(z.read('manifest.json'));bj=json.loads(z.read('backup.json'))
    n=pg.evaluate("COLLS.concat('config').reduce((a,c)=>a+Object.keys(S[c]||{}).length,0)")
    ok('backup.json holds every record (Import format)',len(bj['docs'])==n and bj['app']=='GFB Asset & Maintenance',(len(bj['docs']),n))
    ok('CSV per collection','tables/workorders.csv' in names and 'tables/assets.json' in names)
    ok('attachments incl. nested invoice files',man['files']>=2 and any(x.endswith('a1-photo.jpg') for x in names) and any(x.endswith('b2-inv.pdf') for x in names),[x for x in names if x.startswith('files/')])
    ok('status message','\u2713' in pg.inner_text('#bkZipMsg'),pg.inner_text('#bkZipMsg'))
    ok('last backup recorded',bool(pg.evaluate("S.settings.lastBackup")))
    pg.evaluate("go('dash')");pg.wait_for_timeout(400);ok('reminder gone',not pg.is_visible('#bkDue'))
    ok('no errors',not errs,errs)
    br.close()
for r in res:print(*r)
