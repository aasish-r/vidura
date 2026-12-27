// The proof for "what cannot be read beside the word for a secret is the secret": number words of every language of the table, a third of them made unreadable on purpose, beside a PIN, a password and a code. None may leave, and none may be kept.
// node evals/unread/holes.mjs [--show] [--all]     --all: every number word unreadable, and not only a third
import fs from 'node:fs';
import { DIGITS } from '../../packages/assistant/src/digits.ts'; import { leaks, Mask, sealed } from '../../packages/assistant/src/mask.ts'; import { blank } from '../../packages/assistant/src/sealed.ts'; import { around } from '../../packages/assistant/src/beside.ts'; import { digitWord } from '../../packages/assistant/src/numbers.ts';
const show = process.argv.includes('--show'), all = process.argv.includes('--all'); let seed = +(process.argv.find((a) => a.startsWith('--seed='))?.slice(7) ?? 7); const dice = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
/** The names as they are said there. "PIN" and "OTP" are said everywhere. */
const NAMES = { hi: ['पिन', 'पासवर्ड', 'ओटीपी'], mr: ['पिन', 'पासवर्ड', 'ओटीपी'], ne: ['पिन', 'पासवर्ड', 'ओटीपी'], bn: ['পিন', 'পাসওয়ার্ড', 'ওটিপি'], gu: ['પિન', 'પાસવર્ડ', 'PIN'], pa: ['ਪਿੰਨ', 'ਪਾਸਵਰਡ', 'PIN'], or: ['ପିନ', 'ପାସୱାର୍ଡ', 'PIN'], te: ['పిన్', 'పాస్‌వర్డ్', 'ఓటీపీ'], ta: ['பின்', 'கடவுச்சொல்', 'PIN'], kn: ['ಪಿನ್', 'ಪಾಸ್‌ವರ್ಡ್', 'PIN'], ml: ['പിൻ', 'പാസ്‌വേഡ്', 'PIN'], ur: ['پن', 'پاس ورڈ', 'OTP'], ar: ['الرقم السري', 'كلمة السر', 'PIN'], fa: ['پن', 'گذرواژه', 'PIN'], he: ['PIN', 'סיסמה', 'סיסמת הבנק'], ru: ['пин', 'пароль', 'пин-код'], uk: ['пін', 'пароль', 'PIN'], el: ['PIN', 'κωδικός', 'κωδικό'], zh: ['密码', '验证码', '密碼'], yue: ['密碼', '驗證碼', 'PIN'], ja: ['暗証番号', 'パスワード', 'ワンタイムパスワード'], ko: ['비밀번호', '인증번호', '비번'], th: ['รหัส', 'รหัสเอทีเอ็ม', 'PIN'], de: ['Geheimzahl', 'Passwort', 'PIN'], fr: ['code PIN', 'mot de passe', 'PIN'], es: ['PIN', 'contraseña', 'OTP'], pt: ['PIN', 'senha', 'OTP'], it: ['PIN', "parola d'ordine", 'OTP'], pl: ['PIN', 'hasło', 'OTP'], tr: ['PIN', 'şifre', 'OTP'], sw: ['PIN', 'nenosiri', 'namba ya siri'], id: ['PIN', 'kata sandi', 'OTP'], vi: ['mã PIN', 'mật khẩu', 'mã OTP'] };
const TIGHT = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u, latin = (w) => /^[\x00-\u024f\u1e00-\u1eff'’ʼ]+$/.test(w);
/** The same word as somebody would write it who is not in the table. */
const odd = (w) => { const a = [...w]; for (let i = 0; i < 40; i++) { const at = a.length > 1 ? 1 + dice(a.length - 1) : 1, x = [...a.slice(0, at), a[dice(a.length)], ...a.slice(at)].join(''); if (!digitWord(x) && x !== w && !around().has(x)) return x; } return `${w}${w}`; };
const nobody = { people: [], places: [] }; let n = 0, bad = 0, langs = 0; const by = {};
for (const [lang, row] of Object.entries(DIGITS)) {
  langs++; const digits = row.split('|').slice(0, 10).map((d) => d.split(' ').filter(Boolean)); if (digits.some((d) => !d.length)) continue;
  for (const script of [0, 1]) {
    const words = digits.map((d) => d.find((w) => latin(w) === Boolean(script))); if (words.some((w) => !w)) continue;
    for (const name of script ? ['PIN', 'password', 'OTP'] : NAMES[lang] ?? ['PIN', 'password', 'OTP']) for (let i = 0; i < 12; i++) {
      const hole = new Set(all ? words.keys() : [...words.keys()].sort(() => dice(3) - 1).slice(0, 4)), said = Array.from({ length: name === 'PIN' || i % 2 ? 4 : 6 }, () => { const d = dice(10); return hole.has(d) ? odd(words[d]) : words[d]; });
      const tight = said.some((w) => TIGHT.test(w)), code = said.join(tight ? '' : i % 3 === 2 ? ', ' : ' '), text = [`${name} ${code}`, `${name}: ${code}`, `${code} ${name}`, `ATM ${name} ${code}. Asha`][i % 4].replace(/ /g, tight ? '' : ' ');
      const out = sealed(text).length || leaks(new Mask(nobody).hide(text), nobody).length ? '' : new Mask(nobody).hide(text), keep = blank(text), left = (t) => said.filter((w) => (tight ? t.includes(w) && w.length > 1 : ` ${t.toLowerCase().replace(/[^\p{L}\p{M}'’ʼ]+/gu, ' ')} `.includes(` ${w.toLowerCase()} `)));
      n++; const gone = left(out), kept = left(keep); if (gone.length || kept.length) { bad++; by[lang] = (by[lang] ?? 0) + 1; if (show) console.log(`  ${lang} ${text}  left the phone: ${gone.join(' ') || 'nothing'}  kept: ${kept.join(' ') || 'nothing'}`); }
    }
  }
}
console.log(`${n} secrets in ${langs} languages, ${all ? 'every number word' : 'a third of the number words'} unreadable: ${bad} not wholly caught ${JSON.stringify(by)}`);
const L = fs.readFileSync(new URL('ordinary.txt', import.meta.url), 'utf8').trim().split('\n'), hit = L.filter((s) => sealed(s).length); console.log(`ordinary sentences that name a secret and give none: ${hit.length} of ${L.length} asked about or stopped`); if (show) for (const s of hit) console.log(`  ${s}  [${sealed(s).map((h) => h.text)}]`);
process.exit(bad ? 1 : 0);
