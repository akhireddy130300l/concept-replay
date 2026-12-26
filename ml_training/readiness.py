"""Fail-closed research readiness; never a promise of trading profits."""
from __future__ import annotations
import math


def foundation_readiness(metrics: dict, baselines: dict) -> dict:
    reasons = []
    wf = metrics.get("walk_forward", {})
    cal = metrics.get("calibration", {})
    test = metrics.get("test_calibrated", {})
    def finite_at_least(value, minimum):
        return isinstance(value, (int, float)) and math.isfinite(value) and value >= minimum
    if wf.get("folds", 0) < 3:
        reasons.append("fewer than three usable walk-forward folds")
    if not finite_at_least(wf.get("roc_auc_mean"), 0.55):
        reasons.append("walk-forward discrimination not demonstrated")
    if not finite_at_least(wf.get("ev_per_trade_mean"), 0.01):
        reasons.append("positive walk-forward trade return not demonstrated")
    if not cal.get("fitted"):
        reasons.append("probabilities not calibrated on independent data")
    error = test.get("calibration_error")
    if not finite_at_least(error, 0) or error > 0.10:
        reasons.append("held-out calibration error exceeds limit or is missing")
    if not finite_at_least(test.get("roc_auc"), 0.55):
        reasons.append("held-out discrimination not demonstrated")
    baseline = baselines.get("rule_engine", {}).get("ev_per_trade")
    if not finite_at_least(test.get("ev_per_trade"), 0.01) or not isinstance(baseline, (int, float)) or not math.isfinite(baseline) or test["ev_per_trade"] <= baseline:
        reasons.append("held-out trade return does not beat the rule baseline")
    # The current historical universe lacks point-in-time delisted membership.
    if metrics.get("survivorship_bias_warning", True):
        reasons.append("point-in-time universe not verified")
    return {"eligible": not reasons, "reasons": reasons, "policy": "foundation-v1"}