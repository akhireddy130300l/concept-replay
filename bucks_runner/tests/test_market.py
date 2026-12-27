import unittest
from unittest.mock import patch
import requests
from bucks_runner.market import Market
from bucks_runner.run import candidates
class MarketTests(unittest.TestCase):
 def market(self):
  m=Market.__new__(Market);m.rejected={};return m
 def failure(self,status,message):
  r=requests.Response();r.status_code=status;r._content=message.encode();return requests.HTTPError(response=r)
 def test_recursively_isolates_only_invalid_symbols(self):
  m=self.market()
  def get(path,params):
   if 'BAD' in params['symbols'].split(','):raise self.failure(422,'invalid symbol BAD')
   return {'bars':{s:[{'ok':True}] for s in params['symbols'].split(',')}}
  with patch.object(m,'get',side_effect=get):p=m.isolated('/v2/stocks/bars',['AAA','BAD','NA'],{})
  self.assertEqual(set().union(*(set(x['bars']) for x in p)),{'AAA','NA'});self.assertEqual(set(m.rejected),{'BAD'})
 def test_provider_configuration_and_auth_fail_closed(self):
  for status,message in [(400,'invalid timeframe'),(422,'feed unavailable'),(401,'unauthorized'),(403,'invalid symbol because subscription denied'),(500,'invalid symbol service failure')]:
   m=self.market()
   with patch.object(m,'get',side_effect=self.failure(status,message)):
    with self.assertRaises(requests.HTTPError):m.isolated('/v2/stocks/bars',['AAA','BAD'],{})
   self.assertEqual(m.rejected,{})
 def test_original_candidates_preserve_NA(self):
  c=candidates(None);self.assertEqual(len(c),7359);self.assertIn('NA',c)
 def test_invalid_symbol_on_second_page_discards_partial_and_retries_valid(self):
  m=self.market()
  def get(path,p):
   if 'BAD' in p['symbols']:
    if 'page_token' in p:raise self.failure(400,'symbol BAD is invalid')
    return {'bars':{'AAA':[1]},'next_page_token':'next'}
   return {'bars':{p['symbols']:[1]}}
  with patch.object(m,'get',side_effect=get):result=m.isolated('/bars',['AAA','BAD'],{})
  self.assertEqual(result,[{'bars':{'AAA':[1]}}])
