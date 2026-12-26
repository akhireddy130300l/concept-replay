export function speakingDate(timezone: string, now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
}
export function validSpeakingAttempt(rounds: {opening:string;pressure:string;close:string}, feedback: {meaningful_attempt?:boolean}) {
  return feedback.meaningful_attempt === true && [rounds.opening,rounds.pressure,rounds.close].every(text=>text.trim().length>=40);
}
