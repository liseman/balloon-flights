"""Convert a private working set to a minimal public track. Never log source rows."""
import os, re, json, datetime as dt, math, urllib.request, pathlib
OUT=pathlib.Path('docs/data')
def time(s): return int(dt.datetime.fromisoformat(s.replace('Z','+00:00')).timestamp())
def parse(rows,ids,start,end):
    fixes=set()
    for row in rows:
        try:
            # Adafruit may truncate the envelope after the complete decoded object.
            v=row['value']
            name=json.loads(re.search(r'"deviceName"\s*:\s*("[a-zA-Z0-9]+")',v)[1]).upper()
            if name not in ids: continue
            t=time(json.loads(re.search(r'"time"\s*:\s*("[^"]+")',v)[1]))
            if not start<=t<end: continue
            obj=json.JSONDecoder().raw_decode(v[re.search(r'"object"\s*:\s*',v).end():])[0]
            a,b,h=[obj[k] for k in ('latitude','longitude','altitude_m')]
            if not all(type(n) in (int,float) and math.isfinite(n) for n in (a,b,h)):continue
            if abs(a)>90 or abs(b)>180 or (not a and not b) or not -500<h<50000:continue
            fixes.add((t,round(a,5),round(b,5),h,name))
        except (TypeError,ValueError,KeyError,AttributeError,IndexError):pass
    return sorted(fixes)
def redact(points,terrain=1200):
    # ASL launch gate; conservatively stop at first crossing on return.
    floor=max(1500,terrain+305)
    result=[]; peak=-500; descending=False
    for p in points:
        h=p[3]
        if not result and h<304.8:continue
        peak=max(peak,h)
        if h<peak-100:descending=True
        if descending and h<=floor or h<304.8:break
        result.append(p)
    # Hold descending fixes until a later report is >=305 m lower.
    if result and descending:
        high=max(range(len(result)),key=lambda j:result[j][3])
        low=min(p[3] for p in points[points.index(result[high]):])
        while len(result)>high+1 and result[-1][3]<low+305: result.pop()
    return result
def update(rows):
    for i in range(5,10):
        label=f'A{i}';path=OUT/(label+'.json')
        old=json.loads(path.read_text()) if path.exists() else []
        fixes=parse(rows,[label],time('2026-12-29T00:00:00Z'),int(dt.datetime.now(dt.timezone.utc).timestamp())+60)
        if not fixes:continue
        points=sorted(set(map(tuple,old))|set(fixes))
        # Require observed climb, not bench measurements at an elevated site.
        if not old:
            first=next((j for j,p in enumerate(points[:-1]) if p[3]>=304.8 and
                        any(0<q[0]-p[0]<=1200 and q[3]>p[3]+100 for q in points[j+1:])),None)
            if first is None:continue
            points=points[first:]
        else:points=[p for p in points if p[0]>=old[0][0]]
        public=redact([p for p in points if p[0]<points[0][0]+6*3600])
        if public and (not old or len(public)>len(old)):
            path.write_text(json.dumps(public,separators=(',',':'))+'\n')
if __name__=='__main__':
    with urllib.request.urlopen(os.environ['FEED_URL'],timeout=25) as response:
        update(json.load(response))
