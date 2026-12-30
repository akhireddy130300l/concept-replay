import {encodeMail,decodeMail,periods} from './market-mail.ts';
Deno.test('weekly and daily columns, missing history, safe handoff',()=>{
  const w=periods({periodLabel:'7-day',percentGainRaw:13,todayChangeRaw:-2});
  if(w.oneDayPct!==-2 || w.sevenDayPct!==13 ||
    periods({periodLabel:'since-listing',percentGainRaw:5}).sevenDayPct!==undefined ||
    periods({percentGainRaw:4}).oneDayPct!==4) throw Error('periods');
  const marker=encodeMail([{ticker:'PTC',...w}],[{ticker:'PTC',status:'watch_only',newsScore:2,riskScore:4}]);
  const data=decodeMail('private text'+marker);
  if(data.length!==1 || data[0].ticker!=='PTC' || JSON.stringify(data).includes('private') ||
     decodeMail(marker+marker).length || decodeMail('<!--bucks-v1:bad-->').length) throw Error('mail');
});