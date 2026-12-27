import unittest,tempfile,zipfile,hashlib
from pathlib import Path
from unittest.mock import patch
import numpy as np
import pandas as pd
from bucks_runner.features import build_features,calibrated,select_universe,FEATURES
from bucks_runner.artifacts import verify_archive
class ContractTests(unittest.TestCase):
    def fixture(self):
        sessions=pd.bdate_range('2026-01-01',periods=80); c=np.arange(100.,180.); p=pd.DataFrame({'open':c,'high':c+2,'low':c-2,'close':c,'adj_close':c,'volume':1000},index=sessions)
        return sessions,p,p.close,p.close/10
    def test_exact_18_fraction_features(self):
        sessions,p,s,v=self.fixture();x=build_features(p,s,v,sessions)
        self.assertEqual(len(x),18);self.assertEqual(x.dtype,np.float64);self.assertAlmostEqual(x[0],179/178-1);self.assertAlmostEqual(x[4],179/119-1);self.assertAlmostEqual(x[12],0)
    def test_missing_session_not_compressed(self):
        sessions,p,s,v=self.fixture();p=p.drop(sessions[-10])
        with self.assertRaises(ValueError):build_features(p,s,v,sessions)
    def test_zero_volume_blocks_features(self):
        sessions,p,s,v=self.fixture();p.loc[sessions[-1],'volume']=0
        with self.assertRaises(ValueError):build_features(p,s,v,sessions)
    def test_negative_calibration_slope_preserved(self):
        x=calibrated('LightGBM',np.array([0.,1.]),{'LightGBM':[-0.7,0.5]});self.assertGreater(x[0],x[1])
    def test_past_only_universe_ticker_tie(self):
        sessions,p,_,_=self.fixture();raw={'ZZZ':p.copy(),'AAA':p.copy()};raw['ZZZ'].loc[sessions[-1],'volume']=999999999
        self.assertEqual(select_universe(raw,sessions[-2],sessions),['AAA','ZZZ'])
    def test_archive_rejects_wrong_hash_before_extraction(self):
        with tempfile.TemporaryDirectory() as tmp:
            a=Path(tmp)/'bad.zip';a.write_bytes(b'bad')
            with self.assertRaisesRegex(ValueError,'hash'):verify_archive(a,Path(tmp)/'out')
    def test_archive_rejects_traversal_even_matching_digest(self):
        with tempfile.TemporaryDirectory() as tmp:
            a=Path(tmp)/'bad.zip'
            with zipfile.ZipFile(a,'w') as z:z.writestr('../escape','bad')
            with patch('bucks_runner.artifacts.CONTRACT',{'archive_sha256':hashlib.sha256(a.read_bytes()).hexdigest(),'members':{}}):
                with self.assertRaisesRegex(ValueError,'unsafe'):verify_archive(a,Path(tmp)/'out')
if __name__=='__main__':unittest.main()

class UniverseConsistencyTests(unittest.TestCase):
    def test_spy_excluded_before_top500_without_consuming_a_slot(self):
        sessions=pd.bdate_range('2026-01-01',periods=63)
        p=pd.DataFrame({'close':100.,'volume':10000.},index=sessions)
        raw={'T'+str(i):p for i in range(500)};raw['SPY']=p.assign(volume=1e12)
        selected=select_universe(raw,sessions[-1],sessions)
        self.assertEqual(len(selected),500);self.assertNotIn('SPY',selected);self.assertIn('SPY',raw)
