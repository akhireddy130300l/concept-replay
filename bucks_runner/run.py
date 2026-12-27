"""Unattended external predictions. All financial decisions remain server-side."""
import argparse,hashlib,json,os,tempfile,zipfile
from pathlib import Path
from datetime import datetime,timezone
import numpy as np
import pandas as pd
import requests
import exchange_calendars as xcals
from .artifacts import CONTRACT,verify_archive
from .features import FEATURES,build_features,select_universe,calibrated
from .parity import verify_reference
from .market import Market,vix_series,normalize_actions
MODELS=['BalancedRF','ExtraTrees','NeuralNet','ElasticNet','LightGBM','XGBoost','CatBoost','HistGB','Logistic','Ridge','Ensemble']
def digest(x):return hashlib.sha256(json.dumps(x,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def call(name,body):
    base=os.environ['BUCKS_FUNCTIONS_URL'].rstrip('/')
    if not base.startswith('https://'):raise ValueError('HTTPS endpoint required')
    r=requests.post(base+'/'+name,json=body,headers={'Authorization':'Bearer '+os.environ['BUCKS_RUNNER_TOKEN']},timeout=120)
    if not r.ok:raise RuntimeError(f'{name} rejected request ({r.status_code}): '+str(r.json().get('error','request failed')))
    return r.json()
def candidates(archive):
    local=Path('bucks_runner/candidates.csv')
    if local.exists():frame=pd.read_csv(local,keep_default_na=False)
    else:
        with zipfile.ZipFile(archive) as z:
            members=[n for n in z.namelist() if Path(n).name in ('assets.csv','coverage.csv')]
            if not members:raise ValueError('Provide original candidate list as private bucks_runner/candidates.csv; never silently use only surviving training tickers')
            with z.open(sorted(members)[0]) as f:frame=pd.read_csv(f,keep_default_na=False)
    col='symbol' if 'symbol' in frame else 'ticker'
    if col not in frame:raise ValueError('candidate file requires symbol or ticker')
    import re
    return sorted({str(t).upper() for t in frame[col].dropna() if re.fullmatch(r'[A-Z][A-Z0-9.\-]{0,9}',str(t).upper())})
def load_models(paths):
    import joblib
    manifest=json.loads(paths['manifest.json'].read_text());features=json.loads(paths['features.json'].read_text());calibration=json.loads(paths['calibration.json'].read_text())
    ordered=features if isinstance(features,list) else features.get('features',features.get('feature_order'))
    if ordered!=FEATURES:raise ValueError('feature-order mismatch; inspect original schema before loading')
    if calibration!=CONTRACT['calibration']:raise ValueError('calibration contract mismatch')
    for k in ('target','feature_version','return_unit','ensemble'):
        if manifest.get(k)!=CONTRACT['manifest'][k]:raise ValueError('manifest mismatch: '+k)
    # Original calibration shapes must be confirmed; supplied pairs are pinned by archive.
    scaler=joblib.load(paths['scaler.joblib']);estimators={m:joblib.load(paths[m+'.joblib']) for m in MODELS if m!='Ensemble'}
    return scaler,estimators,manifest,calibration

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--dry-run',action='store_true');args=parser.parse_args()
    for k in ('BUCKS_FUNCTIONS_URL','BUCKS_RUNNER_TOKEN','ALPACA_DATA_KEY','ALPACA_DATA_SECRET'):
        if not os.getenv(k):raise ValueError('Setup incomplete: missing '+k)
    config=call('bucks-control',{'action':'artifact'})
    cal=xcals.get_calendar('XNYS');now=pd.Timestamp.now(tz='UTC');today=now.tz_convert('America/New_York').date().isoformat()
    session=cal.date_to_session(today,direction='previous')
    if now<cal.session_close(session)+pd.Timedelta(minutes=30):session=cal.previous_session(session)
    day=session.date().isoformat()
    if config.get('last_session')==day:print('Already committed this session; no duplicate execution.');return
    with tempfile.TemporaryDirectory() as tmp:
        archive=Path(tmp)/'SwingResults.zip'
        r=requests.get(config['url'],timeout=180);r.raise_for_status();archive.write_bytes(r.content)
        paths=verify_archive(archive,Path(tmp)/'models');scaler,estimators,manifest,_=load_models(paths)
        parity=verify_reference(os.getenv('BUCKS_REFERENCE_FILE'),os.getenv('BUCKS_REFERENCE_SHA256'),scaler,estimators,CONTRACT)
        if not parity['verified']:
            print('Inference parity pending: '+parity['reason'])
            call('bucks-control',{'action':'report','phase':'inference_parity','message':'Pending trusted reference verification: '+parity['reason']})
            raise ValueError('Trusted numerical inference parity pending')
        symbols=candidates(archive)
        if len(symbols)<500:raise ValueError('Candidate universe too small; reconcile the original collection list')
        month_end=pd.Timestamp(session).replace(day=1)-pd.Timedelta(days=1);month_session=cal.date_to_session(month_end,direction='previous')
        start=cal.session_offset(month_session,-125).date().isoformat();end=(session+pd.Timedelta(days=1)).date().isoformat()
        evidence_start=cal.session_offset(session,-40).date().isoformat()
        state=config.get('state') or {}
        market=Market();raw=market.bars(sorted(set(symbols)|{'ARM','SPY'}),start,end,'raw');adj=market.bars(sorted(set(symbols)|{'ARM','SPY'}),start,end,'all')
        sessions=cal.sessions_in_range(start,day).tz_localize(None) if cal.sessions_in_range(start,day).tz is not None else cal.sessions_in_range(start,day)
        universe=select_universe(raw,month_session.date().isoformat(),sessions)
        if not universe:raise ValueError('No eligible universe; cannot commit an empty batch')
        if 'SPY' not in adj:raise ValueError('Missing SPY regime')
        vix=vix_series();spy=adj['SPY'].close
        rows={m:[] for m in MODELS};features_by={};momentum=[];failed={}
        for t in universe:
            try:
                p=raw[t].copy();p['adj_close']=adj[t].close
                x=build_features(p.loc[:day],spy.loc[:day],vix.loc[:day],sessions)
                features_by[t]=x.tolist();momentum.append({'ticker':t,'value':float(x[3])})
            except (KeyError,ValueError) as e:failed[t]=str(e)[:200]
        if not features_by:raise ValueError('No complete inference features')
        valid=sorted(features_by);matrix=np.array([features_by[t] for t in valid],dtype=np.float64);scaled=scaler.transform(matrix)
        output={};raw_probability={}
        for m,est in estimators.items():
            try:
                if m=='Ridge':output[m]=est.predict(scaled)
                else:
                    classes=list(est.classes_)
                    if classes!=[0,1]:raise ValueError('positive class ordering mismatch')
                    raw_probability[m]=est.predict_proba(scaled)[:,1];output[m]=calibrated(m,raw_probability[m],CONTRACT['calibration'])
            except Exception as e:output[m]=None;print(m+': inference unavailable')
        ensemble_members=CONTRACT['manifest']['ensemble']
        output['Ensemble']=calibrated('Ensemble',np.mean([raw_probability[m] for m in ensemble_members],axis=0),CONTRACT['calibration']) if all(m in raw_probability for m in ensemble_members) else None
        lookup={t:i for i,t in enumerate(valid)}
        for m in MODELS:
            for t in universe:
                v=None if t in failed or output[m] is None else float(output[m][lookup[t]])
                row={'ticker':t,'output_type':'expected_net_fraction' if m=='Ridge' else 'probability_net_positive','value':v}
                if v is None:row['failure']=failed.get(t,'model inference unavailable')
                if v is not None and not np.isfinite(v):row.update(value=None,failure='non-finite inference')
                rows[m].append(row)
        # Include actions for exited/matured tickers outside this month's universe.
        recent_tickers={w['ticker'] for w in config.get('recent_work',[])}
        missing=recent_tickers-set(raw)
        if missing:
            raw.update(market.bars(sorted(missing),start,end,'raw'));adj.update(market.bars(sorted(missing),start,end,'all'))
        # After verification, explicitly mark setup before the owner enables the workflow.
        call('bucks-control',{'action':'verify','sha256':CONTRACT['archive_sha256'],'members':CONTRACT['members'],'feature_digest':digest(FEATURES),'provider':'alpaca_sip','parity_verified':parity['verified']})
        action_map=normalize_actions(market.actions(sorted(set(universe)|recent_tickers|{'ARM','SPY'}|{l['ticker'] for a in state.get('accounts',[]) for l in a.get('lots',[])}),start,day))
        evidence=[];rid=digest({'session':day,'retrieved':datetime.now(timezone.utc).isoformat()})
        held={l['ticker'] for a in state.get('accounts',[]) for l in a.get('lots',[])}|{i['ticker'] for a in state.get('accounts',[]) for i in a.get('intents',[])}
        missing=held-set(raw)
        if missing:
            raw.update(market.bars(sorted(missing),start,end,'raw'));adj.update(market.bars(sorted(missing),start,end,'all'))
        # Include current marks plus exact mature-outcome windows, not 41 days for every stock.
        needed={t:{day} for t in set(universe)|held|{'ARM','SPY'}}
        action_start=max(evidence_start,state.get('last_session') or day)
        for t in held:
            needed[t].update(d.date().isoformat() for d in cal.sessions_in_range(action_start,day))
        for w in config.get('recent_work',[]):
            if w['exit_session']<=day:
                needed.setdefault(w['ticker'],set()).update(d.date().isoformat() for d in cal.sessions_in_range(w['entry_session'],w['exit_session']))
        for t,dates in sorted(needed.items()):
            if t not in raw or t not in adj:continue
            for d,p in raw[t].iterrows():
                sd=d.date().isoformat()
                if sd not in dates or d not in adj[t].index:continue
                evidence.append({'ticker':t,'session':sd,'open':float(p.open),'close':float(p.close),'adj_close':float(adj[t].loc[d,'close']),'volume':float(p.volume),'source':'alpaca_sip','retrieval_id':rid,'actions_complete':True,'actions':action_map.get((t,sd),[])})
        # Reconcile old windows independently; never widen the full-universe request.
        old=[];windows=sorted({(w['ticker'],w['entry_session'],w['exit_session']) for w in config.get('reconciliation_work',[]) if w['exit_session']<=day and w['entry_session']<evidence_start})
        for t,lo,hi in windows:
            stop=(pd.Timestamp(hi)+pd.Timedelta(days=1)).date().isoformat()
            rr=market.bars([t],lo,stop,'raw');aa=market.bars([t],lo,stop,'all');acts=normalize_actions(market.actions([t],lo,hi))
            if t not in rr or t not in aa:continue
            for d,p in rr[t].iterrows():
                if d not in aa[t].index:continue
                sd=d.date().isoformat();old.append({'ticker':t,'session':sd,'open':float(p.open),'close':float(p.close),'adj_close':float(aa[t].loc[d,'close']),'volume':float(p.volume),'source':'alpaca_sip','retrieval_id':rid,'actions_complete':True,'actions':acts.get((t,sd),[])})
        evidence=list({(b['ticker'],b['session']):b for b in evidence+old}.values())
        if len(evidence)>25000:raise ValueError('Evidence exceeds bounded reconciliation limit')
        body={'experiment_id' :config['experiment_id'],'model_version':'all_models_v1:'+CONTRACT['archive_sha256'][:12],'batch_id':digest({'session':day,'features':features_by,'rows':rows}),'archive_sha256':CONTRACT['archive_sha256'],'signal_session':day,'availability_cutoff':datetime.now(timezone.utc).isoformat().replace('+00:00','Z'),'feature_digest':digest(features_by),'universe_digest':digest(universe),'expected_count':len(universe),'feature_eligible':valid,'candidate_audit':{'attempted':len(set(symbols)|{'ARM','SPY'}),'raw_covered':len(set(raw)&(set(symbols)|{'ARM','SPY'})),'adjusted_covered':len(set(adj)&(set(symbols)|{'ARM','SPY'})),'rejected':market.rejected},'models':rows,'momentum':momentum,'evidence':evidence,'dry_run':args.dry_run}
        if not config.get('active') and not args.dry_run:raise ValueError('Setup verified; activate Bucks in the private app before scheduled simulation')
        # Same serialized payload on bounded network retries; never infer again mid-retry.
        for attempt in range(3):
            try:result=call('bucks-prediction-intake',body);break
            except requests.RequestException:
                if attempt==2:raise
        if args.dry_run and not result.get('verified'):raise ValueError('Dry-run coverage or deadline not met')
        if not args.dry_run and not result.get('accepted'):raise ValueError('Forecast coverage/deadline failed; scheduled exits still reconciled')
        print(json.dumps({k:v for k,v in result.items() if k not in ('snapshot','issues')}))
def entrypoint():
    try:main()
    except Exception as e:
        # Do not leak signed archive URLs, credentials or arbitrary provider responses.
        name=type(e).__name__
        try:call('bucks-control',{'action':'report','phase':'daily_pipeline','message':'Runner failed: '+name+'. Inspect private workflow; no results fabricated.'})
        except Exception:print('Durable report unavailable; private workflow remains failed.')
        raise RuntimeError('Bucks daily pipeline failed ('+name+'); inspect private configuration and coverage.') from None
if __name__=='__main__':entrypoint()
