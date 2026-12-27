"""Compare against independently exported, owner-pinned reference data; never self-generate expected outputs."""
import hashlib,json
from pathlib import Path
import numpy as np
import pandas as pd
from .features import FEATURES,build_features,calibrated

# Fixed float64 feature/scaler tolerances; estimators allow small library/CPU variation.
TOLERANCES={'features':(1e-9,1e-10),'scaled':(1e-8,1e-9),'raw':(1e-6,1e-8),'predictions':(1e-6,1e-8)}
def verify_reference(path,expected_sha,scaler,estimators,contract):
    if not path or not expected_sha:
        return {'verified':False,'reason':'Supply BUCKS_REFERENCE_FILE and its independently confirmed BUCKS_REFERENCE_SHA256; see docs/BucksSetup.md.'}
    blob=Path(path).read_bytes()
    if hashlib.sha256(blob).hexdigest()!=expected_sha:raise ValueError('reference checksum mismatch')
    ref=json.loads(blob)
    if ref.get('schema')!='bucks_inference_reference_v1' or ref.get('archive_sha256')!=contract['archive_sha256'] or ref.get('feature_order')!=FEATURES:
        raise ValueError('reference contract mismatch')
    cases=ref.get('cases',[])
    if not cases:raise ValueError('empty reference cases')
    def compare(actual,expected,stage):
        a=np.asarray(actual,dtype=np.float64);e=np.asarray(expected,dtype=np.float64)
        if a.shape!=e.shape or not np.isfinite(a).all() or not np.isfinite(e).all():raise ValueError('reference shape/nonfinite: '+stage)
        rtol,atol=TOLERANCES[stage]
        if not np.allclose(a,e,rtol=rtol,atol=atol):raise ValueError('reference numerical mismatch: '+stage)
    matrix=[]
    for case in cases:
        sessions=pd.DatetimeIndex(case['sessions'])
        if sessions.has_duplicates or not sessions.is_monotonic_increasing:raise ValueError('invalid reference session order')
        p=pd.DataFrame(case['prices']);p.index=pd.DatetimeIndex(p.pop('date'))
        spy=pd.Series(case['spy'],index=sessions,dtype=float);vix=pd.Series(case['vix'],index=sessions,dtype=float)
        x=build_features(p,spy,vix,sessions);compare(x,case['expected_features'],'features');matrix.append(x)
    scaled=scaler.transform(np.asarray(matrix,dtype=np.float64))
    compare(scaled,[c['expected_scaled'] for c in cases],'scaled')
    raw={};predictions={}
    required=set(contract['calibration'])|{'Ridge'}
    if set(estimators)!=required-{'Ensemble'}:raise ValueError('reference requires all ten estimators')
    for name,est in estimators.items():
        if name=='Ridge':raw[name]=np.asarray(est.predict(scaled));predictions[name]=raw[name]
        else:
            if list(est.classes_)!=[0,1]:raise ValueError('reference class ordering mismatch')
            raw[name]=est.predict_proba(scaled)[:,1];predictions[name]=calibrated(name,raw[name],contract['calibration'])
    raw['Ensemble']=np.mean([raw[m] for m in contract['manifest']['ensemble']],axis=0)
    predictions['Ensemble']=calibrated('Ensemble',raw['Ensemble'],contract['calibration'])
    if any(set(c['expected_raw'])!=required or set(c['expected_predictions'])!=required for c in cases):raise ValueError('incomplete reference model outputs')
    for name in sorted(required):
        compare(raw[name],[c['expected_raw'][name] for c in cases],'raw')
        compare(predictions[name],[c['expected_predictions'][name] for c in cases],'predictions')
    return {'verified':True,'fixture_sha256':expected_sha,'cases':len(cases),'schema':ref['schema']}
