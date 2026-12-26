"""Aggregate Lighthouse results from two output directories into a CSV and Markdown."""
import csv, json, statistics, sys
from pathlib import Path

metrics = 'Perf FCP_ms LCP_ms TBT_ms CLS SI_ms SEO A11y BP Requests Total_B Image_B JS_B CSS_B Font_B'.split()
def extract(report):
    a = report['audits']
    score = lambda name: report['categories'][name]['score'] * 100
    resources = {r['resourceType']: r['transferSize'] for r in a['resource-summary']['details']['items']}
    return [score('performance'), *[a[name]['numericValue'] for name in (
        'first-contentful-paint','largest-contentful-paint','total-blocking-time','cumulative-layout-shift','speed-index')],
        score('seo'),score('accessibility'),score('best-practices'),len(a['network-requests']['details']['items']),
        a['total-byte-weight']['numericValue'],*[resources.get(key,0) for key in ('image','script','stylesheet','font')]]

def display(n, i):
    return str(round(n,5 if i==4 else 2)) if i in (1,2,3,4,5) else str(round(n))

before,after,dest=sys.argv[1:]
rows=[]
with open(dest+'.csv','w',newline='') as stream:
    writer=csv.writer(stream,lineterminator='\n')
    writer.writerow(['version','device','path','sample','UTC',*metrics,'LCP element','candidate count','long tasks','style_layout_ms'])
    for folder in [before,after]:
        assert len(list(Path(folder).glob('*.json')))==48
    for device in ('mobile','desktop'):
        counts=[[0]*9 for _ in range(2)]
        rows.append('## '+device.title()+' medians and ranges\n')
        rows.append('| Route | Metric | V8.2 median [min, max] | V8.3 median [min, max] | Delta |')
        rows.append('|---|---|---:|---:|---:|')
        for i in range(8):
            series=[]
            for stage,folder in enumerate([before,after]):
                samples=[]
                for run in range(3):
                    report=json.loads((Path(folder)/f'{device}{i}-{run}.json').read_text())
                    probe=report['probe']
                    path=probe['path']
                    assert probe['view']['visible'] and probe['view']['theme']=='day' and probe['device']==device and probe['n']==run
                    assert probe['view']['url']==('/guide/tea/?photos=1' if i==3 else path)
                    assert report['configSettings']['formFactor']==device and report['requestedUrl'].endswith(path)
                    a=report['audits']
                    selector=a['lcp-breakdown-insight'].get('details',{}).get('items',[{}])[-1].get('selector','unavailable')
                    values=extract(report)
                    writer.writerow(['V8.'+str(2+stage),device,path,run+1,report['fetchTime'],*values,selector,
                        sum('candidateIndex' in (e or {}) for e in probe['events']),len(a['long-tasks']['details']['items']),round(probe['tasks'],3)])
                    samples.append(values)
                cols=list(zip(*samples))
                series.append(cols)
                med=list(map(statistics.median,cols))
                passed=[med[0]>=(90 if device=='mobile' else 95),med[1]<=1800,med[2]<=2500,med[3]<=200,med[4]<=.1,*[m==100 for m in med[6:9]]]
                for k,ok in enumerate(passed+[all(passed)]): counts[stage][k]+=ok
                print(stage,device,path,[display(n,k) for k,n in enumerate(med[:9])])
            for j,name in enumerate(metrics):
                pair=[s[j] for s in series]
                cells=[display(statistics.median(v),j)+' ['+display(min(v),j)+', '+display(max(v),j)+']' for v in pair]
                delta=statistics.median(pair[1])-statistics.median(pair[0])
                rows.append('| '+' | '.join([path,name,*cells,display(delta,j)])+' |')
        print(device,'Perf FCP LCP TBT CLS SEO A11y BP all',counts)
        rows.append('')
Path(dest+'.md').write_text('\n'.join(rows))
