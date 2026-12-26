from ml_training.readiness import foundation_readiness
from ml_training.incremental import DataSnapshot, decide
from ml_training import registry
import numpy as np
import pandas as pd

def test_legacy_evaluation_is_never_ready():
    assert not foundation_readiness({"test": {"roc_auc": .9}}, {})["eligible"]

def test_good_metrics_do_not_hide_unverified_universe():
    metrics={"walk_forward":{"folds":4,"roc_auc_mean":.65,"ev_per_trade_mean":2},
        "calibration":{"fitted":True}, "test_calibrated":{"roc_auc":.65,"calibration_error":.04,"ev_per_trade":2},
        "survivorship_bias_warning":True}
    assert not foundation_readiness(metrics,{"rule_engine":{"ev_per_trade":1}})["eligible"]
    metrics["survivorship_bias_warning"]=False
    assert foundation_readiness(metrics,{"rule_engine":{"ev_per_trade":1}})["eligible"]

def test_contract_and_corrected_evidence_require_reevaluation():
    prev=DataSnapshot(1000,"2026-12-01","v1","10_session","old","aligned-evaluation-v2")
    corrected=DataSnapshot(1000,"2026-12-01","v1","10_session","new","aligned-evaluation-v2")
    assert decide(corrected,prev).should_train
    legacy=DataSnapshot(1000,"2026-12-01","v1","10_session")
    assert decide(corrected,legacy).should_train

def test_each_model_uses_its_own_calibrator():
    class Pipe:
        def predict_proba(self,x): return np.array([[.2,.8]])
    class Cal:
        is_fitted=True
        def transform(self,p): return np.array([.4])
    captured=[]
    def log(*args,**kwargs):
        captured.append(args[3][0]["probability"]); return {"inserted":1}
    class Settings: pass
    registry.log_shadow_predictions_for_models(Settings(),[{"name":"other","pipeline":Pipe(),"calibrator":Cal(),"model_version_id":"x","version":"v"}],
        pd.DataFrame([{"ticker":"ARM","decision_date":"2026-12-01","example_id":"e","current_price":1}]),["current_price"],"best",None,lambda df:df,lambda text:None,log_predictions_fn=log)
    assert captured==[.4]
