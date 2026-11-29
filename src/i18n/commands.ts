import type { Lang } from '../domain/types';
import { inr } from './ui';

/** Spoken/written text for v2 features: per-day amounts, multi-day saves and voice commands. */
export interface CommandMessages {
  askPerDay: string;
  savedDays(n: number): string;
  sayName: string;
  openingStatement(name: string): string;
  nothingToRemind(name: string): string;
  confirmRemind(name: string, amount: number): string;
  /** The WhatsApp message the worker sends to the employer. */
  reminderText(name: string, amount: number, workerName?: string): string;
  openingWhatsApp: string;
  nothingToUndo: string;
  confirmDelete(label: string): string;
  deleted: string;
  confirmRate(name: string, rate: number): string;
  rateSaved(name: string, rate: number): string;
  badRate: string;
}

const sign = (w?: string) => (w && w.trim() ? `\n— ${w.trim()}` : '');

const en: CommandMessages = {
  askPerDay: 'Got it! How many rupees per day was that?',
  savedDays: (n) => `Awesome! Saved all ${n} days in your khata.`,
  sayName: "Sure! Please say the employer's name too, like: Ramesh ka hisab dikhao.",
  openingStatement: (name) => `Sure thing! Opening ${name}'s statement for you right now.`,
  nothingToRemind: (name) => `Good news! ${name} doesn't owe you anything pending right now.`,
  confirmRemind: (name, a) => `${name} owes you ${a} rupees. Should I open the reminder to send?`,
  reminderText: (name, a, w) => `Hello ${name} ji 🙏\nMy pending wages: ${inr(a)}\nPlease pay soon.${sign(w)}\n(Sent from BoliHisab)`,
  openingWhatsApp: 'Happy to help! Opening WhatsApp with your friendly reminder ready to send.',
  nothingToUndo: 'Everything looks clean — there is no recent entry to delete.',
  confirmDelete: (label) => `Delete this entry: ${label}? Say yes or no.`,
  deleted: 'No problem at all! I removed that last entry for you.',
  confirmRate: (name, r) => `Set ${name}'s daily rate to ${r} rupees? Say yes or no.`,
  rateSaved: (name, r) => `Got it! Set ${name}'s daily rate to ${r} rupees and I'll remember it next time.`,
  badRate: 'Please say the rate in rupees, like: Ramesh ka rate 750 hai.',
};

const hi: CommandMessages = {
  askPerDay: 'जी ज़रूर! रोज़ के कितने रुपये थे?',
  savedDays: (n) => `शाबाश! सभी ${n} दिन आपके खाते में सेव हो गए हैं।`,
  sayName: 'ज़रूर! बस मालिक का नाम भी बोलिए, जैसे: रमेश का हिसाब दिखाओ।',
  openingStatement: (name) => `जी बिल्कुल! अभी ${name} का पूरा हिसाब खोल रहा हूँ।`,
  nothingToRemind: (name) => `अच्छी बात है! ${name} पर अभी कोई बकाया नहीं बचा है।`,
  confirmRemind: (name, a) => `${name} पर ${a} रुपये बाकी हैं। क्या यह संदेश भेजूँ?`,
  reminderText: (name, a, w) => `नमस्ते ${name} जी 🙏\nमेरी बाकी मज़दूरी: ${inr(a)}\nकृपया जल्दी भुगतान करें।${sign(w)}\n(बोलीहिसाब से भेजा गया)`,
  openingWhatsApp: 'जी ज़रूर! आपका रिमाइंडर मैसेज तैयार है, अभी व्हाट्सऐप खोल रहा हूँ।',
  nothingToUndo: 'सब साफ़ है — हटाने के लिए अभी कोई एंट्री नहीं बची है।',
  confirmDelete: (label) => `यह एंट्री हटाऊँ: ${label}? हाँ या नहीं बोलिए।`,
  deleted: 'कोई बात नहीं! मैंने आखिरी एंट्री हटा दी है।',
  confirmRate: (name, r) => `${name} का रोज़ का रेट ${r} रुपये कर दूँ? हाँ या नहीं बोलिए।`,
  rateSaved: (name, r) => `बिल्कुल! ${name} का रोज़ का रेट अब ${r} रुपये सेट कर दिया है, आगे भी याद रखूँगा।`,
  badRate: 'रेट रुपये में बोलिए, जैसे: रमेश का रेट 750 है।',
};

const kn: CommandMessages = {
  askPerDay: 'ಸರಿ! ದಿನಕ್ಕೆ ಎಷ್ಟು ರೂಪಾಯಿ ಎಂದು ಹೇಳುತ್ತೀರಾ?',
  savedDays: (n) => `ಸೂಪರ್! ಎಲ್ಲಾ ${n} ದಿನಗಳ ಕೆಲಸವನ್ನು ಉಳಿಸಿದ್ದೇನೆ.`,
  sayName: 'ಖಂಡಿತ! ಮಾಲೀಕರ ಹೆಸರನ್ನೂ ಹೇಳಿ, ಹೀಗೆ: ರಮೇಶ್ ಅವರ ಲೆಕ್ಕ ತೋರಿಸಿ.',
  openingStatement: (name) => `ಖಂಡಿತ! ಈಗಲೇ ${name} ಅವರ ಲೆಕ್ಕವನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇನೆ.`,
  nothingToRemind: (name) => `ಒಳ್ಳೆಯ ಸುದ್ದಿ! ${name} ಅವರಿಂದ ಈಗ ಯಾವುದೇ ಬಾಕಿ ಉಳಿದಿಲ್ಲ.`,
  confirmRemind: (name, a) => `${name} ಅವರಿಂದ ${a} ರೂಪಾಯಿ ಬಾಕಿ ಇದೆ. ಈ ಸಂದೇಶ ಕಳುಹಿಸಲೇ?`,
  reminderText: (name, a, w) => `ನಮಸ್ಕಾರ ${name} ಅವರೇ 🙏\nನನ್ನ ಬಾಕಿ ಕೂಲಿ: ${inr(a)}\nದಯವಿಟ್ಟು ಬೇಗ ಪಾವತಿಸಿ.${sign(w)}\n(ಬೋಲಿಹಿಸಾಬ್‌ನಿಂದ ಕಳುಹಿಸಲಾಗಿದೆ)`,
  openingWhatsApp: 'ಖಂಡಿತ! ನಿಮ್ಮ ಸಂದೇಶ ಸಿದ್ಧವಾಗಿದೆ, ಈಗಲೇ ವಾಟ್ಸಾಪ್ ತೆರೆಯುತ್ತಿದ್ದೇನೆ.',
  nothingToUndo: 'ಎಲ್ಲವೂ ಸ್ವಚ್ಛವಾಗಿದೆ — ಅಳಿಸಲು ಯಾವುದೇ ದಾಖಲೆ ಇಲ್ಲ.',
  confirmDelete: (label) => `ಈ ದಾಖಲೆ ಅಳಿಸಲೇ: ${label}? ಹೌದು ಅಥವಾ ಇಲ್ಲ ಎನ್ನಿ.`,
  deleted: 'ಚಿಂತೆ ಬೇಡ! ಕೊನೆಯ ದಾಖಲೆಯನ್ನು ತೆಗೆದುಹಾಕಿದ್ದೇನೆ.',
  confirmRate: (name, r) => `${name} ಅವರ ದಿನದ ರೇಟ್ ${r} ರೂಪಾಯಿ ಮಾಡಲೇ? ಹೌದು ಅಥವಾ ಇಲ್ಲ ಎನ್ನಿ.`,
  rateSaved: (name, r) => `ಸರಿ! ${name} ಅವರ ದಿನದ ರೇಟ್ ಈಗ ${r} ರೂಪಾಯಿ — ಮುಂದೆಯೂ ನೆನಪಿಟ್ಟುಕೊಳ್ಳುತ್ತೇನೆ.`,
  badRate: 'ರೇಟ್ ಅನ್ನು ರೂಪಾಯಿಯಲ್ಲಿ ಹೇಳಿ, ಹೀಗೆ: ರಮೇಶ್ ಅವರ ರೇಟ್ 750.',
};

const ALL: Record<Lang, CommandMessages> = { 'en-IN': en, 'hi-IN': hi, 'kn-IN': kn };
export const commandMessages = (lang: Lang): CommandMessages => ALL[lang];
