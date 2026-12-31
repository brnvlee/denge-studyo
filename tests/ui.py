from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=[])
 c=b.new_context(viewport={'width':390,'height':844})
 p=c.new_page();p.set_default_timeout(3500)
 p.on("pageerror",lambda e:print("ERROR",e))
 p.goto('http://127.0.0.1:8173/')
 def click(a):p.locator('[data-a="'+a+'"]:visible').first.click()
 def fill(a,v):p.locator('input[name='+a+']:visible').first.fill(v)
 def submit():p.locator('dialog form>button').click();p.wait_for_timeout(150)
 def js(s):return p.evaluate(s)
 import json
 fixture=dict(students=[dict(id="a",name="Deneme",price=80,debt=20)],
              payments=[dict(studentId="a",amount=30,date="2025-01-02"),
                        dict(studentId="b",studentName="Arşiv",amount=50,date="2025-01-03")],
              otherIncomes=[dict(date="2025-01-04",source="Atölye",amount=10)],
              expenses=[dict(date="2025-01-04",amount=5,category="c")],
              expenseCats=[dict(key="c",label="Malzeme")])
 click('preview')
 p.locator('[name=old]').set_input_files(dict(name="fixture.json",mimeType="application/json",buffer=json.dumps(fixture).encode()))
 submit();submit()
 assert js("demo && people('Arşiv').length===1 && totals(period(mo)).total===8500")
 assert js("dues(d.students[0].id).balance===2000 && d.tx[2].cat==='Malzeme'")
 assert not js("read('main')")
 click('lock')
 click('demo')
 p.screenshot(path='/tmp/denge-test.png')
 for a in ['home','users','cash','chart','more']:
  click('go:'+a);print(a,js('document.body.scrollWidth'))
 click('lock')
 fill('pass','Test12345');fill('again','Test12345');p.locator('#local button').click()
 click('student');fill('name','Test');fill('price','1000,35');fill('lessons','5');submit()
 sid=js('d.students[0].id');bid=js('d.bills[0].id')
 click('pay:'+sid+':'+bid);fill('amount','200');fill('lessons','2');submit()
 assert js('dues(d.students[0].id).balance')==80035
 assert js('remaining(d.students[0])')==7
 tid=js('d.tx[0].id');click('tx:'+tid);click('void:'+tid);fill('reason','Test');submit()
 assert js('dues(d.students[0].id).balance')==100035 and js('remaining(d.students[0])')==5
 click('go:more')
 with p.expect_download() as file:click('export')
 file.value.save_as('/tmp/testbackup.json')
 assert 'Test' not in open('/tmp/testbackup.json').read()
 click('import');p.locator('input[type=file]').set_input_files('/tmp/testbackup.json');fill('pass','Test12345');submit();fill('confirm','YÜKLE');submit()
 click('lock');fill('pass','Test12345');p.locator('#local button').click();click('go:users')
 print(js('d.students.length'),js('rev'))
 js('navigator.serviceWorker.ready.then(()=>true)');c.set_offline(True);p.reload();click('demo');print('offline ok')
 assert js('''(()=>{let x=blank();split(x,'id',{count:3,due:'2028-01-31'},10001,'A');return sum(x.bills)===10001&&x.bills[1].date==='2028-02-29'&&x.bills[2].date==='2028-03-31'})()''')
 assert js('''(()=>{let {out}=migrate({students:[{id:"1",name:"A",debt:180}],payments:[{studentId:"1",amount:100,date:"2026-01-01"}]});return dues(out.students[0].id,out).balance===18000&&totals(out.tx).total===10000})()''')
 print('legacy, split ok')
 click('go:cash');click('expense');fill('amount','20,31');fill('cat','Test');submit()
 assert js('d.tx.at(-1).amount')==2031
 click('closing');submit();assert js('d.closed.length')==1
 click('closing');fill('reason','test');submit()
 click('go:users');sid=js('d.students[0].id');click('detail:'+sid);click('refund:'+sid);fill('amount','125,23');fill('note','test');submit()
 assert js('dues(d.students[0].id).balance')==12523
 click('detail:'+sid);click('revise:'+sid);fill('value','4100');fill('reason','test');submit()
 assert js('dues(d.students[0].id).balance')==22523
 click('detail:'+sid);click('pay:'+sid);fill('amount','300');p.locator('[name=method]').select_option('Karma');fill('cash','100');fill('pos','50');submit()
 assert js('dues(d.students[0].id).balance')==-7477
 print('expense, closing, refund, correction, mixed payment, credit ok')
 click('go:chart')
 with p.expect_download() as file:click('excel')
 file.value.save_as('/tmp/denge-report.xml')
 import xml.etree.ElementTree as ET
 ET.parse('/tmp/denge-report.xml')
 print('Excel XML OK')
