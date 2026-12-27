"""Optional real estimator tests; all market observations here are synthetic."""
import os,json,hashlib,tempfile,zipfile,unittest,sys
from pathlib import Path
from unittest.mock import patch
import numpy as np
import pandas as pd
import exchange_calendars as xcals
from bucks_runner import run
from bucks_runner.artifacts import CONTRACT
@unittest.skipUnless(os.getenv('BUCKS_TEST_MODELS_DIR'),'Private verified model fixtures not supplied')
class PipelineTests(unittest.TestCase):
 def test_verified_members_through_market_features_all_eleven_and_intake(self):
  root=Path(os.environ['BUCKS_TEST_MODELS_DIR']);cal=xcals.get_calendar('XNYS');now=pd.Timestamp.now(tz='UTC');session=cal.date_to_session(now.tz_convert('America/New_York').date().isoformat(),direction='previous')
  if now<cal.session_close(session)+pd.Timedelta(minutes=30):session=cal.previous_session(session)
  sessions=cal.sessions_in_range(cal.session_offset(session,-180),session).tz_localize(None)
  c=100+np.arange(len(sessions))*.1;frame=pd.DataFrame({'open':c-.05,'high':c+1,'low':c-1,'close':c,'volume':10000},index=sessions)
  symbols=['T'+str(i) for i in range(500)];raw={t:frame.copy() for t in symbols+['ARM','SPY']}
  class FixtureMarket:
   rejected={}
   def bars(self,symbols,start,end,adjustment):return {t:raw[t] for t in symbols if t in raw}
   def actions(self,*args):return []
  calls=[]
  def call(name,body):
   calls.append((name,body))
   if body.get('action')=='artifact':return {'url':'https://private.invalid/fixture','experiment_id':'11111111-1111-4111-8111-111111111111','state':{},'active':False}
   if name=='bucks-prediction-intake':
    self.assertEqual(len(body['models']),11);self.assertEqual(len(body['feature_eligible']),500);self.assertLessEqual(len(body['evidence']),25000)
    for model,rows in body['models'].items():self.assertEqual(len(rows),500);self.assertTrue(all(r['value'] is not None and np.isfinite(r['value']) for r in rows),model)
    return {'ok':True,'dry_run':True,'verified':True}
   if body.get('action')=='verify':self.assertTrue(body['parity_verified'])
   return {'ok':True}
  with tempfile.TemporaryDirectory() as tmp:
   archive=Path(tmp)/'fixture.zip'
   with zipfile.ZipFile(archive,'w') as z:
    for name,sha in CONTRACT['members'].items():
     content=(root/name).read_bytes();self.assertEqual(hashlib.sha256(content).hexdigest(),sha,name);z.writestr(name,content)
   content=archive.read_bytes();contract={**CONTRACT,'archive_sha256':hashlib.sha256(content).hexdigest()}
   class Download:
    def raise_for_status(self):pass
   download=Download();download.content=content
   with patch.dict(os.environ,{k:'test-only' for k in ('BUCKS_FUNCTIONS_URL','BUCKS_RUNNER_TOKEN','ALPACA_DATA_KEY','ALPACA_DATA_SECRET')}),patch.object(sys,'argv',['run','--dry-run']),patch.object(run,'call',side_effect=call),patch.object(run,'verify_reference',return_value={'verified':True}),patch.object(run,'Market',FixtureMarket),patch.object(run,'candidates',return_value=symbols),patch.object(run,'vix_series',return_value=pd.Series(20.,index=sessions)),patch.object(run.requests,'get',return_value=download),patch('bucks_runner.artifacts.CONTRACT',contract):run.main()
  self.assertEqual([name for name,_ in calls],['bucks-control','bucks-control','bucks-prediction-intake'])
