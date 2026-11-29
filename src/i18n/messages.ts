import type { Draft, EntryType, Lang } from '../domain/types';
import type { QueryResult } from '../domain/queries';
import { lastNDays } from '../domain/dates';

export type Field = 'type' | 'employer' | 'amount';

export interface Messages {
  /** Spoken read-back of a draft; the user must confirm it before it is saved. */
  readBack(d: Draft, today: string): string;
  clarify(field: Field): string;
  which(names: string[]): string;
  repeat: string;
  fallbackHint: string;
  saved: string;
  savedDetail(type: EntryType, employerName: string, amount: number, days: number): string;
  discarded: string;
  notUnderstood: string;
  unclearAmount: string;
  answer(r: QueryResult, period?: 'month' | 'all'): string;
}

const MONTHS: Record<Lang, string[]> = {
  'en-IN': ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  'hi-IN': ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
  'kn-IN': ['ಜನವರಿ', 'ಫೆಬ್ರವರಿ', 'ಮಾರ್ಚ್', 'ಏಪ್ರಿಲ್', 'ಮೇ', 'ಜೂನ್', 'ಜುಲೈ', 'ಆಗಸ್ಟ್', 'ಸೆಪ್ಟೆಂಬರ್', 'ಅಕ್ಟೋಬರ್', 'ನವೆಂಬರ್', 'ಡಿಸೆಂಬರ್'],
};
const TODAY: Record<Lang, string> = { 'en-IN': 'today', 'hi-IN': 'आज', 'kn-IN': 'ಇಂದು' };
const YESTERDAY: Record<Lang, string> = { 'en-IN': 'yesterday', 'hi-IN': 'कल', 'kn-IN': 'ನಿನ್ನೆ' };

const dayBefore = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
};

function datePhrase(lang: Lang, date: string | undefined, today: string): string {
  if (!date || date === today) return TODAY[lang];
  if (date === dayBefore(today)) return YESTERDAY[lang];
  const [, mm, dd] = date.split('-');
  return `${Number(dd)} ${MONTHS[lang][Number(mm) - 1]}`;
}

const capitalise = (s: string) => (/^[a-z]/.test(s) ? s[0].toUpperCase() + s.slice(1) : s);

/**
 * A date for headings and cards: "Today", "Yesterday", or "5 January 2026".
 * (Spoken read-backs use datePhrase, which leaves out the year.)
 */
export function friendlyDate(lang: Lang, date: string, today: string): string {
  if (date === today) return capitalise(TODAY[lang]);
  if (date === dayBefore(today)) return capitalise(YESTERDAY[lang]);
  const [yyyy, mm, dd] = date.split('-');
  return `${Number(dd)} ${MONTHS[lang][Number(mm) - 1]} ${yyyy}`;
}

const TYPE: Record<Lang, Record<EntryType, string>> = {
  'en-IN': { work: 'work', overtime: 'overtime', advance: 'advance', payment: 'payment' },
  'hi-IN': { work: 'काम', overtime: 'ओवरटाइम', advance: 'एडवांस', payment: 'भुगतान' },
  'kn-IN': { work: 'ಕೆಲಸ', overtime: 'ಓವರ್‌ಟೈಮ್', advance: 'ಮುಂಗಡ', payment: 'ಪಾವತಿ' },
};
/** Short spoken/written label for an entry type. */
export const typeLabel = (lang: Lang, type: EntryType): string => TYPE[lang][type];

const HOURS: Record<Lang, (h: number) => string> = {
  'en-IN': (h) => ` ${h} hours`,
  'hi-IN': (h) => ` ${h} घंटे`,
  'kn-IN': (h) => ` ${h} ಗಂಟೆ`,
};

const DAYS_WORD: Record<Lang, string> = { 'en-IN': 'days', 'hi-IN': 'दिन', 'kn-IN': 'ದಿನ' };
const USUAL_RATE: Record<Lang, string> = { 'en-IN': 'usual rate', 'hi-IN': 'रोज़ का रेट', 'kn-IN': 'ದಿನದ ರೇಟ್' };

const readBackFor = (lang: Lang, tail: string, rupees: string) => (d: Draft, today: string) => {
  const type = d.type ? TYPE[lang][d.type] : '';
  const hours = d.hours !== undefined ? HOURS[lang](d.hours) : '';
  const usual = d.amountFrom === 'rate' ? ` (${USUAL_RATE[lang]})` : '';
  if (d.days && d.days > 1 && d.amount !== undefined) {
    const dates = lastNDays(d.date ?? today, d.days)
      .map((x) => datePhrase(lang, x, today))
      .join(', ');
    return `${d.employerName ?? ''}. ${type}, ${d.days} ${DAYS_WORD[lang]}: ${dates}. ${d.days} × ${d.amount}${usual} = ${d.amount * d.days} ${rupees}. ${tail}`;
  }
  return `${d.employerName ?? ''}. ${type}${hours}. ${d.amount} ${rupees}${usual}. ${datePhrase(lang, d.date, today)}. ${tail}`;
};

/** A short description of a saved entry, used when asking to delete it. */
export function entryLabel(lang: Lang, e: { type: EntryType; amount: number; date: string }, employerName: string, today: string): string {
  const rupees = { 'en-IN': 'rupees', 'hi-IN': 'रुपये', 'kn-IN': 'ರೂಪಾಯಿ' }[lang];
  return `${employerName}, ${TYPE[lang][e.type]}, ${e.amount} ${rupees}, ${datePhrase(lang, e.date, today)}`;
}

const en: Messages = {
  readBack: readBackFor('en-IN', 'Should I save this for you? Say yes or no.', 'rupees'),
  clarify: (f) =>
    ({
      type: 'Happy to save that! Was it work, an advance, or a payment?',
      employer: 'Sure! Which employer was this with?',
      amount: 'Got it! How many rupees should I note down?',
    })[f],
  which: (names) => `I found a few matches — which one did you mean: ${names.join(' or ')}?`,
  repeat: "Sorry, I almost missed that! Could you please say it once more?",
  fallbackHint: "I'm having a little trouble hearing clearly right now. Feel free to type it below!",
  saved: 'Got it! All saved nicely in your khata.',
  savedDetail: (type, employerName, amount, days) => {
    if (days > 1) return `Awesome! Logged all ${days} days of work for ${employerName}, ${amount * days} rupees total.`;
    switch (type) {
      case 'work':
        return `Got it! Saved ${amount} rupees work for ${employerName}. Nice work!`;
      case 'overtime':
        return `Great job on the extra hours! Saved ${amount} rupees overtime with ${employerName}.`;
      case 'advance':
        return `Done! Noted ${amount} rupees advance from ${employerName} in your ledger.`;
      case 'payment':
        return `Wonderful! Recorded ${amount} rupees payment received from ${employerName}.`;
    }
  },
  discarded: "No problem at all, I cancelled that cleanly. Tell me whenever you're ready!",
  notUnderstood: "I didn't quite catch that — please tell me the work, advance, or payment once more.",
  unclearAmount: "I couldn't hear the amount clearly. How many rupees was it?",
  answer: (r, period) => {
    const emp = r.employerName;
    switch (r.key) {
      case 'owed': {
        const a = r.amount ?? 0;
        if (a === 0) return 'All settled! Nothing is pending right now.';
        if (a < 0) return `Just a heads-up: you have taken ${-a} rupees more than earned${emp ? ` from ${emp}` : ''}.`;
        return emp ? `Here's the update: ${emp} owes you ${a} rupees.` : `Good news! In total you are owed ${a} rupees.`;
      }
      case 'earned':
        return `Great job! You earned ${r.amount} rupees${period === 'month' ? ' this month' : ''}${emp ? ` from ${emp}` : ''}.`;
      case 'advances':
        return `So far, you have taken ${r.amount} rupees as advance${emp ? ` from ${emp}` : ''}.`;
      case 'days':
        return `Nice work! You worked ${r.amount} days${emp ? ` for ${emp}` : ''}.`;
      case 'unknown_employer':
        return `I don't see anyone named ${emp} in your khata yet.`;
      case 'ambiguous_employer':
        return `More than one employer is called ${emp}. Could you please say their full name?`;
    }
  },
};

const hi: Messages = {
  readBack: readBackFor('hi-IN', 'क्या इसे सेव कर दूँ? हाँ या नहीं बोलिए।', 'रुपये'),
  clarify: (f) =>
    ({
      type: 'जी ज़रूर! बस यह बताइए कि यह काम था, एडवांस था या भुगतान?',
      employer: 'ठीक है! यह किस मालिक के यहाँ का हिसाब है?',
      amount: 'जी बिल्कुल! कितने रुपये लिखने हैं?',
    })[f],
  which: (names) => `इनमें से कौन से मालिक: ${names.join(' या ')}?`,
  repeat: 'माफ़ कीजिए, मैं ठीक से सुन नहीं पाया। कृपया एक बार फिर बोलिए?',
  fallbackHint: 'आवाज़ साफ़ नहीं आ रही है — आप चाहें तो नीचे टाइप भी कर सकते हैं।',
  saved: 'बिल्कुल! आपका हिसाब अच्छे से सेव हो गया है।',
  savedDetail: (type, employerName, amount, days) => {
    if (days > 1) return `शाबाश! ${employerName} के यहाँ ${days} दिन का काम, कुल ${amount * days} रुपये सेव हो गया है।`;
    switch (type) {
      case 'work':
        return `बढ़िया! ${employerName} के यहाँ ${amount} रुपये का काम सेव कर दिया है।`;
      case 'overtime':
        return `बहुत अच्छे! ${employerName} के यहाँ ${amount} रुपये का ओवरटाइम लिख लिया है।`;
      case 'advance':
        return `ठीक है! ${employerName} से लिए ${amount} रुपये एडवांस खाते में लिख लिए हैं।`;
      case 'payment':
        return `अच्छी बात है! ${employerName} से मिले ${amount} रुपये का भुगतान दर्ज कर लिया है।`;
    }
  },
  discarded: 'कोई बात नहीं, इसे रद्द कर दिया है। जब चाहें फिर से बताइएगा!',
  notUnderstood: 'माफ़ कीजिए, समझ नहीं आया — कृपया काम, एडवांस या भुगतान के बारे में फिर से बताइए।',
  unclearAmount: 'रकम ठीक से समझ नहीं आई — बताइए कितने रुपये लिखूँ?',
  answer: (r, period) => {
    const emp = r.employerName;
    switch (r.key) {
      case 'owed': {
        const a = r.amount ?? 0;
        if (a === 0) return 'बहुत बढ़िया! सब हिसाब बराबर है, कुछ भी बाकी नहीं है।';
        if (a < 0) return `ध्यान रहे, आपने ${emp ? `${emp} से ` : ''}कमाई से ${-a} रुपये ज़्यादा लिए हैं।`;
        return emp ? `आपके हिसाब के मुताबिक, ${emp} को आपको ${a} रुपये देने हैं।` : `अच्छी बात है! कुल मिलाकर आपके ${a} रुपये बाकी हैं।`;
      }
      case 'earned':
        return `शाबाश! ${period === 'month' ? 'इस महीने ' : ''}${emp ? `${emp} से ` : ''}आपने ${r.amount} रुपये कमाए हैं।`;
      case 'advances':
        return `अब तक ${emp ? `${emp} से ` : ''}आपने ${r.amount} रुपये एडवांस लिया है।`;
      case 'days':
        return `बहुत अच्छे! ${emp ? `${emp} के यहाँ ` : ''}आपने ${r.amount} दिन काम किया है।`;
      case 'unknown_employer':
        return `आपके खाते में अभी ${emp} नाम का कोई मालिक नहीं है।`;
      case 'ambiguous_employer':
        return `${emp} नाम के एक से ज़्यादा मालिक हैं। कृपया पूरा नाम बोलिए।`;
    }
  },
};

const kn: Messages = {
  readBack: readBackFor('kn-IN', 'ಇದನ್ನು ಉಳಿಸಲೇ? ಹೌದು ಅಥವಾ ಇಲ್ಲ ಎನ್ನಿ.', 'ರೂಪಾಯಿ'),
  clarify: (f) =>
    ({
      type: 'ಖಂಡಿತ! ಇದು ಕೆಲಸವೇ, ಮುಂಗಡವೇ ಅಥವಾ ಪಾವತಿಯೇ ತಿಳಿಸಿ?',
      employer: 'ಸರಿ! ಇದು ಯಾವ ಮಾಲೀಕರ ಲೆಕ್ಕ ಎಂದು ಹೇಳಿ?',
      amount: 'ಖಂಡಿತ! ಎಷ್ಟು ರೂಪಾಯಿ ಎಂದು ಹೇಳುತ್ತೀರಾ?',
    })[f],
  which: (names) => `ಇವರಲ್ಲಿ ಯಾರು: ${names.join(' ಅಥವಾ ')}?`,
  repeat: 'ಕ್ಷಮಿಸಿ, ನನಗೆ ಸರಿಯಾಗಿ ಕೇಳಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಇನ್ನೊಮ್ಮೆ ಹೇಳಿ?',
  fallbackHint: 'ಧ್ವನಿ ಸ್ಪಷ್ಟವಾಗಿ ಕೇಳಿಸುತ್ತಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.',
  saved: 'ಆಯಿತು! ನಿಮ್ಮ ಲೆಕ್ಕವನ್ನು ಖುಷಿಯಿಂದ ಉಳಿಸಿದ್ದೇನೆ.',
  savedDetail: (type, employerName, amount, days) => {
    if (days > 1) return `ಸೂಪರ್! ${employerName} ಅವರ ಬಳಿ ${days} ದಿನದ ಕೆಲಸ, ಒಟ್ಟು ${amount * days} ರೂಪಾಯಿ ಉಳಿಸಿದ್ದೇನೆ.`;
    switch (type) {
      case 'work':
        return `ಒಳ್ಳೆಯದು! ${employerName} ಅವರ ${amount} ರೂಪಾಯಿ ಕೆಲಸವನ್ನು ಉಳಿಸಿದ್ದೇನೆ.`;
      case 'overtime':
        return `ಚೆನ್ನಾಗಿದೆ! ${employerName} ಅವರ ${amount} ರೂಪಾಯಿ ಓವರ್‌ಟೈಮ್ ಸೇರಿಸಿದ್ದೇನೆ.`;
      case 'advance':
        return `ಸರಿ! ${employerName} ಅವರಿಂದ ತೆಗೆದುಕೊಂಡ ${amount} ರೂಪಾಯಿ ಮುಂಗಡವನ್ನು ಬರೆದಿದ್ದೇನೆ.`;
      case 'payment':
        return `ತುಂಬಾ ಒಳ್ಳೆಯದು! ${employerName} ಅವರಿಂದ ಬಂದ ${amount} ರೂಪಾಯಿ ಪಾವತಿ ಉಳಿಸಿದ್ದೇನೆ.`;
    }
  },
  discarded: 'ಚಿಂತೆ ಇಲ್ಲ, ಇದನ್ನು ರದ್ದುಗೊಳಿಸಿದ್ದೇನೆ. ನಿಮಗೆ ಬೇಕಾದಾಗ ಮತ್ತೆ ಹೇಳಿ!',
  notUnderstood: 'ಕ್ಷಮಿಸಿ, ಅರ್ಥವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಲಸ, ಮುಂಗಡ ಅಥವಾ ಪಾವತಿಯ ಬಗ್ಗೆ ಮತ್ತೆ ಹೇಳಿ.',
  unclearAmount: 'ಮೊತ್ತ ಸರಿಯಾಗಿ ಕೇಳಿಸಲಿಲ್ಲ. ಎಷ್ಟು ರೂಪಾಯಿ ಬರೆಯಲಿ?',
  answer: (r, period) => {
    const emp = r.employerName;
    switch (r.key) {
      case 'owed': {
        const a = r.amount ?? 0;
        if (a === 0) return 'ತುಂಬಾ ಚೆನ್ನಾಗಿದೆ! ಯಾವುದೇ ಬಾಕಿ ಉಳಿದಿಲ್ಲ.';
        if (a < 0) return `ಗಮನಿಸಿ, ನೀವು ${emp ? `${emp} ಅವರಿಂದ ` : ''}ಗಳಿಕೆಗಿಂತ ${-a} ರೂಪಾಯಿ ಹೆಚ್ಚು ತೆಗೆದುಕೊಂಡಿದ್ದೀರಿ.`;
        return emp ? `ನಿಮ್ಮ ಲೆಕ್ಕದ ಪ್ರಕಾರ, ${emp} ಅವರು ನಿಮಗೆ ${a} ರೂಪಾಯಿ ಕೊಡಬೇಕು.` : `ಒಳ್ಳೆಯ ಸುದ್ದಿ! ಒಟ್ಟು ನಿಮಗೆ ${a} ರೂಪಾಯಿ ಬಾಕಿ ಇದೆ.`;
      }
      case 'earned':
        return `ಶಭಾಷ್! ${period === 'month' ? 'ಈ ತಿಂಗಳು ' : ''}${emp ? `${emp} ಅವರಿಂದ ` : ''}ನೀವು ${r.amount} ರೂಪಾಯಿ ಗಳಿಸಿದ್ದೀರಿ.`;
      case 'advances':
        return `ಇದುವರೆಗೆ ${emp ? `${emp} ಅವರಿಂದ ` : ''}ನೀವು ${r.amount} ರೂಪಾಯಿ ಮುಂಗಡ ತೆಗೆದುಕೊಂಡಿದ್ದೀರಿ.`;
      case 'days':
        return `ಚೆನ್ನಾಗಿ ಕೆಲಸ ಮಾಡಿದ್ದೀರಿ! ${emp ? `${emp} ಅವರ ಬಳಿ ` : ''}ನೀವು ${r.amount} ದಿನ ಕೆಲಸ ಮಾಡಿದ್ದೀರಿ.`;
      case 'unknown_employer':
        return `${emp} ಎಂಬ ಮಾಲೀಕರು ನನಗೆ ತಿಳಿದಿಲ್ಲ.`;
      case 'ambiguous_employer':
        return `${emp} ಎಂಬ ಹೆಸರಿನ ಒಂದಕ್ಕಿಂತ ಹೆಚ್ಚು ಮಾಲೀಕರಿದ್ದಾರೆ. ದಯವಿಟ್ಟು ಪೂರ್ಣ ಹೆಸರು ಹೇಳಿ.`;
    }
  },
};

const ALL: Record<Lang, Messages> = { 'en-IN': en, 'hi-IN': hi, 'kn-IN': kn };

export const messages = (lang: Lang): Messages => ALL[lang];
