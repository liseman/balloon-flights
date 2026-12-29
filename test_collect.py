import tempfile, unittest
import collect as c
from pathlib import Path
import json
class Flight(unittest.TestCase):
 def test_launch(self):
    with tempfile.TemporaryDirectory() as tmp:
        before=c.OUT
        self.addCleanup(setattr,c,'OUT',before)
        c.OUT=Path(tmp)
        rows=[]
        for j,h in enumerate([0,290,320,650,1800,3500,3200,2600,1550,1400,980]):
            data={'deviceInfo':{'deviceName':'a5'},'time':f'2026-12-29T00:{j:02d}:00Z','object':{'latitude':36,'longitude':-120,'altitude_m':h},'extra':'private'}
            rows.append({'value':json.dumps(data)[:-3]})
            c.update(rows[::-1])
        c.update(rows)
        output=(c.OUT/'A5.json').read_text()
        self.assertEqual([x[3] for x in json.loads(output)],[320,650,1800,3500,3200,2600,1550])
        self.assertNotIn('private',output)
        self.assertFalse((c.OUT/'A6.json').exists())
 def test_archive(self):
    for i,h in enumerate([26798,28376,22843,28632,27382]):
        p=json.loads((c.OUT/f'A{i}.json').read_text())
        self.assertEqual(p,sorted(p))
        self.assertEqual(round(max(x[3] for x in p)),h)
        self.assertTrue(all(len(x)==5 and x[3]>=304.8 and x[4] in (f'A{i}',f'Z{i}') for x in p))
        self.assertGreater(p[-1][3],1500)
if __name__=='__main__':unittest.main()
