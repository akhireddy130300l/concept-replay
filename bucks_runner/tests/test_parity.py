"""Validator tests use explicit toy expectations, NOT trusted historical parity evidence."""
import copy,json,hashlib,math,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
import numpy as np
from bucks_runner.parity import verify_reference
from bucks_runner.features import FEATURES
class Scaler:
    def transform(self,x):return x+1
class Classifier:
    classes_=[0,1]
    def predict_proba(self,x):return np.tile([.75,.25],(len(x),1))
class Ridge:
    def predict(self,x):return np.full(len(x),.02)
class ParityTests(unittest.TestCase):
    def fixture(self):
        import pandas as pd
        names=['BalancedRF','ExtraTrees','NeuralNet','ElasticNet','LightGBM','XGBoost','CatBoost','HistGB','Logistic']
        estimators={n:Classifier() for n in names};estimators['Ridge']=Ridge()
        contract={'archive_sha256':'a'*64,'calibration':{n:[1,0] for n in names+['Ensemble']},'manifest':{'ensemble':names[:6]}}
        dates=pd.bdate_range('2026-01-01',periods=61).strftime('%Y-%m-%d').tolist()
        features=[0.]*18;features[16]=20.
        case={'sessions':dates,'prices':[{'date':d,'open':100,'high':100,'low':100,'close':100,'adj_close':100,'volume':100} for d in dates],'spy':[100]*61,'vix':[20]*61,'expected_features':features,'expected_scaled':[v+1 for v in features],'expected_raw':{n:.25 for n in names+['Ensemble']},'expected_predictions':{n:1/(1+math.exp(-.25)) for n in names+['Ensemble']}}
        case['expected_raw']['Ridge']=.02;case['expected_predictions']['Ridge']=.02
        return {'schema':'bucks_inference_reference_v1','archive_sha256':'a'*64,'feature_order':FEATURES,'cases':[case]},estimators,contract
    def check(self,ref,estimators,contract,sha=None):
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/'reference.json';blob=json.dumps(ref).encode();path.write_bytes(blob)
            return verify_reference(path,sha or hashlib.sha256(blob).hexdigest(),Scaler(),estimators,contract)
    def test_missing_trusted_fixture_is_pending(self):
        self.assertFalse(verify_reference(None,None,None,None,None)['verified'])
    def test_checks_features_preprocessing_all_raw_and_calibrated_outputs(self):
        ref,estimators,contract=self.fixture();self.assertTrue(self.check(ref,estimators,contract)['verified'])
    def test_each_numerical_stage_fails_on_mismatch(self):
        ref,estimators,contract=self.fixture()
        for stage in ('expected_features','expected_scaled','expected_raw','expected_predictions'):
            changed=copy.deepcopy(ref);values=changed['cases'][0][stage]
            if isinstance(values,list):values[0]+=.001
            else:values['Ridge']+=.001
            with self.subTest(stage=stage),self.assertRaisesRegex(ValueError,'numerical mismatch'):self.check(changed,estimators,contract)
        for model in ('Ensemble','LightGBM'):
            changed=copy.deepcopy(ref);changed['cases'][0]['expected_predictions'][model]+=.001
            with self.assertRaisesRegex(ValueError,'numerical mismatch'):self.check(changed,estimators,contract)
    def test_checksum_order_and_missing_model_cannot_pass(self):
        ref,estimators,contract=self.fixture()
        with self.assertRaisesRegex(ValueError,'checksum'):self.check(ref,estimators,contract,'b'*64)
        changed=copy.deepcopy(ref);changed['feature_order']=list(reversed(FEATURES))
        with self.assertRaisesRegex(ValueError,'contract mismatch'):self.check(changed,estimators,contract)
        del ref['cases'][0]['expected_raw']['Ensemble']
        with self.assertRaisesRegex(ValueError,'incomplete'):self.check(ref,estimators,contract)
    def test_runner_never_verifies_or_ingests_without_trusted_reference(self):
        from bucks_runner import run
        import os,sys
        class Download:
            content=b'fixture'
            def raise_for_status(self):pass
        with patch.dict(os.environ,{k:'test-only' for k in ('BUCKS_FUNCTIONS_URL','BUCKS_RUNNER_TOKEN','ALPACA_DATA_KEY','ALPACA_DATA_SECRET')}),patch.object(sys,'argv',['run','--dry-run']),patch.object(run,'call',return_value={'url':'https://private.invalid/fixture'}) as call,patch.object(run.requests,'get',return_value=Download()),patch.object(run,'verify_archive',return_value={}),patch.object(run,'load_models',return_value=(None,None,None,None)),patch.object(run,'verify_reference',return_value={'verified':False,'reason':'Missing trusted fixture'}):
            with self.assertRaisesRegex(ValueError,'parity pending'):run.main()
        self.assertEqual([c.args[1]['action'] for c in call.call_args_list],['artifact','report'])
