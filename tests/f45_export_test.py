# F45: Word download and print with photo + PDF report appendix
import sys,os,zipfile,re;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from harness import *
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out');os.makedirs(OUT,exist_ok=True)
res=[]
def ok(n,c,x=''):res.append(c);print(('PASS ' if c else 'FAIL ')+n,x)
with sync_playwright() as p:
    br=p.chromium.launch();ctx=new_ctx(br,accept_downloads=True);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));login(pg)
    wid=pg.evaluate("Object.keys(S.workorders).find(k=>S.workorders[k].status==='Completed')")
    pg.evaluate(f"""(async()=>{{window.__DEMO.files={{'workorders/{wid}/r.pdf':'tests/demo-report.pdf'}};const w=S.workorders['{wid}'];
      await put('workorders','{wid}',{{...w,recommendations:'Replace valve seal\\nCheck monthly',files:[{{id:'workorders/{wid}/p.jpg',name:'after repair.jpg',ct:'image/jpeg',kind:'Photo'}},{{id:'workorders/{wid}/r.pdf',name:'service report.pdf',ct:'application/pdf',kind:'Supplier report'}}]}},'t')}})()""");pg.wait_for_timeout(600)
    pg.evaluate(f"openDetail('wo','{wid}')");pg.wait_for_timeout(400)
    ok('word button label','Word' in pg.locator('#dF45').inner_text())
    with pg.expect_download(timeout=30000) as dl: pg.click('#dF45')
    f=os.path.join(OUT,'F45_test.docx');dl.value.save_as(f)
    z=zipfile.ZipFile(f);names=z.namelist();doc=z.read('word/document.xml').decode()
    imgs=[n for n in names if n.startswith('word/media/') and not n.endswith('/')]
    ok('docx has photo + 2 pdf pages',len(imgs)==3,imgs)
    ok('docx has sections',all(t in doc for t in ['1. Machine / Item Details','2. Maintenance Performed','3. Compliance','4. Recommendations','5. Checked &amp; Verified by','Appendix – Reference &amp; Photo','Supplier report: service report.pdf']))
    ok('header form no',b'Form No: F45' in z.read('word/header1.xml'))
    with pg.expect_popup() as pop: pg.click('#dF45p')
    w2=pop.value;w2.wait_for_function("document.querySelectorAll('.apx img').length>=3",timeout=30000);w2.wait_for_timeout(500)
    n=w2.locator('.apx img').count();ok('print shows photo + 2 pdf pages',n==3,n)
    w2.screenshot(path=os.path.join(OUT,'f45_print.png'),full_page=True)
    ok('no page errors',not errs,errs)
print('ALL PASS' if all(res) else 'SOME FAILED')
