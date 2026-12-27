import os,time,hashlib,json,re
import pandas as pd
import requests
class Market:
    BASE='https://data.alpaca.markets'
    def __init__(self):
        self.rejected={}
        self.headers={'APCA-API-KEY-ID':os.environ['ALPACA_DATA_KEY'],'APCA-API-SECRET-KEY':os.environ['ALPACA_DATA_SECRET']}
    def get(self,path,params):
        for attempt in range(3):
            r=requests.get(self.BASE+path,params=params,headers=self.headers,timeout=60)
            if r.status_code in (429,500,502,503,504) and attempt<2:time.sleep(min(60,float(r.headers.get('Retry-After',60 if r.status_code==429 else 2**attempt))));continue
            if r.status_code in (401,403):raise RuntimeError('SIP data access unavailable; no provider downgrade')
            r.raise_for_status();return r.json()
        raise RuntimeError('market request failed')
    def isolated(self,path,symbols,params):
        """Bisect ONLY explicit invalid-symbol responses, never generic HTTP failures."""
        try:
            query=dict(params,symbols=','.join(symbols));items=[]
            while True:
                payload=self.get(path,query);items.append(payload)
                token=payload.get('next_page_token')
                if not token:return items
                query['page_token']=token
        except requests.HTTPError as e:
            response=e.response
            message=response.text.lower() if response is not None else ''
            symbol_error=bool(re.search(r'(invalid|unknown|unsupported|not found|not valid|cannot find).*?(symbol|ticker)|(symbol|ticker).*?(invalid|unknown|unsupported|not found|not valid)',message))
            if response is None or response.status_code not in (400,422) or not symbol_error:raise
            if len(symbols)>1:
                mid=len(symbols)//2
                return self.isolated(path,symbols[:mid],params)+self.isolated(path,symbols[mid:],params)
            self.rejected[symbols[0]]=f'{response.status_code}: {message[:200]}'
            print('Rejected market symbol: '+symbols[0]+' ('+str(response.status_code)+')')
            return []
    def bars(self,symbols,start,end,adjustment):
        data={s:[] for s in symbols}
        for i in range(0,len(symbols),100):
            params={'start':str(start),'end':str(end),'timeframe':'1Day','feed':'sip','adjustment':adjustment,'limit':10000,'sort':'asc'}
            for payload in self.isolated('/v2/stocks/bars',symbols[i:i+100],params):
                for symbol,rows in payload.get('bars',{}).items():data.setdefault(symbol,[]).extend(rows)
        out={}
        for symbol,rows in data.items():
            if not rows:continue
            frame=pd.DataFrame(rows);frame['date']=pd.to_datetime(frame.t,utc=True).dt.tz_convert('America/New_York').dt.tz_localize(None).dt.normalize()
            if frame.date.duplicated().any():raise ValueError('duplicate provider bars')
            out[symbol]=frame.set_index('date').rename(columns={'o':'open','h':'high','l':'low','c':'close','v':'volume'})[['open','high','low','close','volume']].sort_index()
        return out
    def actions(self,symbols,start,end):
        out=[]
        for i in range(0,len(symbols),100):
            params={'start':str(start),'end':str(end),'limit':1000,'data_quality':'all'}
            for payload in self.isolated('/v1/corporate-actions',symbols[i:i+100],params):
                for typ,rows in payload.get('corporate_actions',{}).items():
                    for row in rows:out.append((typ,row))
        return out

def vix_series():
    # Cboe public historical daily VIX, no brokerage or paid fallback.
    r=requests.get('https://cdn.cboe.com/api/global/us_indices/daily_prices/VIX_History.csv',timeout=60);r.raise_for_status()
    import io
    f=pd.read_csv(io.StringIO(r.text));f.columns=f.columns.str.strip();f['DATE']=pd.to_datetime(f.DATE);return f.set_index('DATE').CLOSE.astype(float).sort_index()

def normalize_actions(actions):
    normalized={}
    for typ,a in actions:
        symbol=a.get('symbol') or a.get('old_symbol');day=a.get('ex_date') or a.get('effective_date')
        if not symbol or not day:raise ValueError('corporate action identity/date unresolved')
        event={'id':str(a.get('id') or hashlib.sha256(json.dumps(a,sort_keys=True).encode()).hexdigest()),'type':'unsupported'}
        if typ in ('forward_splits','reverse_splits','forward_split','reverse_split') and a.get('old_rate') and a.get('new_rate'):
            event.update(type='split',factor=float(a['new_rate'])/float(a['old_rate']))
        elif typ in ('cash_dividends','cash_dividend') and a.get('rate') is not None and a.get('payable_date'):
            event.update(type='dividend',amount=float(a['rate']),pay_date=a['payable_date'])
        normalized.setdefault((symbol,day),[]).append(event)
    return normalized
