// Regular NYSE calendar. Exceptional exchange closures must be explicitly versioned.
const iso=(d:Date)=>d.toISOString().slice(0,10);
export const addDays=(s:string,n:number)=>iso(new Date(Date.parse(s+'T12:00:00Z')+n*86400000));
const weekday=(s:string)=>new Date(s+'T12:00:00Z').getUTCDay();
const observed=(s:string)=>weekday(s)===6?addDays(s,-1):weekday(s)===0?addDays(s,1):s;
function nth(y:number,m:number,d:number,n:number){let s=`${y}-${String(m).padStart(2,'0')}-01`;while(weekday(s)!==d)s=addDays(s,1);return addDays(s,(n-1)*7);}
function easter(y:number){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),day=(h+l-7*m+114)%31+1;return `${y}-${String(mo).padStart(2,'0')}-${String(day).padStart(2,'0')}`;}
export function isSession(s:string){const y=Number(s.slice(0,4));if(y<2026||y>2035)throw Error('calendar_outside_supported_years');if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||iso(new Date(s+'T12:00:00Z'))!==s)throw Error('invalid_session');const holidays=[weekday(`${y}-01-01`)===6?`${y}-01-01`:observed(`${y}-01-01`),nth(y,1,1,3),nth(y,2,1,3),addDays(easter(y),-2),nth(y,5,1,5),observed(`${y}-06-19`),observed(`${y}-07-04`),nth(y,9,1,1),nth(y,11,4,4),observed(`${y}-12-25`)]; // Last Monday in May, not always the fifth.
let memorial=`${y}-05-31`;while(weekday(memorial)!==1)memorial=addDays(memorial,-1);holidays[4]=memorial;return weekday(s)!==0&&weekday(s)!==6&&!holidays.includes(s);}
export function nextSession(s:string){let r=addDays(s,1);while(!isSession(r))r=addDays(r,1);return r;}
export function heldExit(entry:string){let r=entry;for(let i=1;i<10;i++)r=nextSession(r);return r;}
export function nyTime(s:string,h:number,m=0){let t=Date.parse(`${s}T${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:00Z`);for(let i=0;i<2;i++){const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).formatToParts(new Date(t));const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));const local=Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`);t+=Date.parse(`${s}T${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:00Z`)-local;}return t;}
export function closeTime(s:string){const y=Number(s.slice(0,4));const early=s===addDays(nth(y,11,4,4),1)||(s.endsWith('-12-24')&&isSession(s))||(s.endsWith('-07-03')&&isSession(s));return nyTime(s,early?13:16);}
export const deadline=(signal:string)=>nyTime(nextSession(signal),9,15);
