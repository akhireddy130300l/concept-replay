import numpy as np
import pandas as pd
FEATURES=['r1','r5','r10','r20','r60','vol5','vol20','range','intraday','volume_ratio','drawdown','trend','relative','spy5','spy20','spyvol','vix','vix5']
EXCLUDED={'DWT','FNGU','FXE','GLD','GLDM','PHYS','PSLV','QQQ','UWT'}
def build_features(prices, spy, vix, sessions):
    """Exact handoff contract: never compress a gap or use future observations."""
    p=prices.reindex(sessions).astype(float); s=spy.reindex(sessions).astype(float); v=vix.reindex(sessions).astype(float)
    if len(p)<61 or p.iloc[-61:].isna().any().any() or (p.iloc[-61:]['volume']<=0).any():
        raise ValueError('61 uninterrupted positive-volume sessions required')
    if s.iloc[-61:].isna().any() or v.iloc[-6:].isna().any(): raise ValueError('missing regime context')
    c=p.adj_close; returns=c.pct_change(fill_method=None); sr=s.pct_change(fill_method=None)
    if (p.iloc[-61:][['open','high','low','close','adj_close']]<=0).any().any(): raise ValueError('non-positive price')
    r=lambda n:float(c.iloc[-1]/c.iloc[-1-n]-1)
    spy_r=lambda n:float(s.iloc[-1]/s.iloc[-1-n]-1)
    dv=p.close*p.volume; med=dv.iloc[-20:].median()
    x=[r(1),r(5),r(10),r(20),r(60),returns.iloc[-5:].std(ddof=1),returns.iloc[-20:].std(ddof=1),
       (p.high.iloc[-1]-p.low.iloc[-1])/p.close.iloc[-1],p.close.iloc[-1]/p.open.iloc[-1]-1,
       np.log(dv.iloc[-1]/med),c.iloc[-1]/c.iloc[-61:].max()-1,c.iloc[-1]/c.iloc[-61:].mean()-1,
       r(20)-spy_r(20),spy_r(5),spy_r(20),sr.iloc[-20:].std(ddof=1),v.iloc[-1],v.iloc[-1]/v.iloc[-6]-1]
    x=np.clip(np.asarray(x,dtype=np.float64),-10,100)
    if not np.isfinite(x).all():raise ValueError('non-finite features')
    return x

def select_universe(raw, month_end, sessions):
    """Prospective tie policy: dollar volume descending then ticker ascending."""
    selected=[]; window=sessions[sessions<=pd.Timestamp(month_end)][-63:]
    for ticker,p in raw.items():
        if ticker=='SPY':continue  # Context/benchmark only; never consume a stock slot.
        p=p.reindex(window); positive=p[(p.close>0)&(p.volume>0)]
        if len(positive)<40 or pd.isna(p.close.iloc[-1]) or p.close.iloc[-1]<5:continue
        selected.append((ticker,float((positive.close*positive.volume).median())))
    return [t for t,_ in sorted(selected,key=lambda x:(-x[1],x[0]))[:500] if t not in EXCLUDED]

def calibrated(model, raw, calibration):
    w,b=calibration[model]; z=np.clip(w*np.asarray(raw,dtype=np.float64)+b,-709,709)
    return 1/(1+np.exp(-z))
