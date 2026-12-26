// Whom to call, country by country: data, and nothing in a screen asks which country it is. Small, and without the lists of care.ts, because the line beside a note names the number too.

export interface Call { name: string; tel: string; note?: string }
/** Every number was read on the page named beside it. Check them all again before release and every three months: a dead number here is the worst fault this product can have. */
/** `danger`: whom to call for a body. `harm`: where somebody who may hurt themselves is told another number than the ambulance. `says`: the note, in the other languages. No `line`: no official page that could be read names one, so there the emergency number stands alone. */
export const LINES: Record<string, { line?: Call; says?: 'note' | 'noteIndia' | 'noteDay'; danger?: string; harm?: string; checked: string; source: string[] }> = {
  IN: { line: { name: 'Tele-MANAS', tel: '14416', note: 'Free, day and night, in many Indian languages.' }, says: 'noteIndia', danger: '112', checked: '2026-12-22',
    source: ['https://dghs.mohfw.gov.in/national-mental-health-programme.php', 'https://cdac.gov.in/index.aspx?id=blog_ni_erss'] },
  GB: { line: { name: 'Samaritans', tel: '116123', note: 'Free, day and night.' }, danger: '999', checked: '2026-12-25',
    source: ['https://www.samaritans.org/how-we-can-help/contact-samaritan/', 'https://www.gov.uk/guidance/999-and-112-the-uks-national-emergency-numbers', 'https://www.nhs.uk/nhs-services/urgent-and-emergency-care-services/when-to-call-999/'] },
  IE: { line: { name: 'Samaritans', tel: '116123', note: 'Free, day and night.' }, danger: '112', checked: '2026-12-25', source: ['https://www2.hse.ie/mental-health/services-support/get-urgent-help/'] },
  US: { line: { name: '988 Lifeline', tel: '988', note: 'Free, day and night. You can call or text.' }, danger: '911', checked: '2026-12-25', source: ['https://988lifeline.org/', 'https://www.cdc.gov/heart-disease/about/heart-attack.html'] },
  CA: { line: { name: '9-8-8 Suicide Crisis Helpline', tel: '988', note: 'Free to call, day and night, in English and French.' }, danger: '911', checked: '2026-12-25',
    source: ['https://www.canada.ca/en/public-health/services/mental-health-services/mental-health-get-help.html', 'https://988.ca/get-help/what-to-expect'] },
  AU: { line: { name: 'Lifeline', tel: '131114', note: 'Day and night.' }, says: 'noteDay', danger: '000', checked: '2026-12-25', source: ['https://www.healthdirect.gov.au/mental-health-helplines', 'https://www.healthdirect.gov.au/chest-pain'] },
  NZ: { line: { name: '1737', tel: '1737', note: 'Free, day and night. You can call or text.' }, danger: '111', checked: '2026-12-25', source: ['https://1737.org.nz/how-1737-works', 'https://www.police.govt.nz/contact-us/calling-emergency-111'] },
  SG: { line: { name: 'Samaritans of Singapore', tel: '1767', note: 'Day and night.' }, says: 'noteDay', danger: '995', checked: '2026-12-25',
    source: ['https://www.moh.gov.sg/seeking-healthcare/find-a-facility-or-service/mental-health-services/', 'https://www.sos.org.sg/', 'https://www.scdf.gov.sg/'] },
  AE: { danger: '998', harm: '999', checked: '2026-12-25', source: ['https://u.ae/en/information-and-services/justice-safety-and-the-law/Safety/handling-emergencies', 'https://www.adphc.gov.ae/en/Public-Health-Programs/Mental-Health'] },
  BR: { line: { name: 'CVV', tel: '188', note: 'Free, day and night.' }, danger: '192', checked: '2026-12-25', source: ['https://cvv.org.br/', 'https://www.gov.br/saude/pt-br/composicao/saes/samu-192'] },
  MX: { danger: '911', checked: '2026-12-25', source: ['https://www.gob.mx/911'] },
  ES: { line: { name: 'Línea 024', tel: '024', note: 'Free, day and night.' }, danger: '112', checked: '2026-12-25', source: ['https://www.sanidad.gob.es/linea024/home.htm', 'https://digital-strategy.ec.europa.eu/en/policies/112'] },
  EU: { danger: '112', checked: '2026-12-25', source: ['https://digital-strategy.ec.europa.eu/en/policies/112'] },
};
/** Where nobody can tell the country: the numbers most people would need, each beside the names of its countries, in the language of the page. No number is said to be the right one. */
const LIKELY = [['EU', 'IN'], ['US', 'CA', 'MX'], ['GB']] as const;
export const likely = (lang: string): Call[] => { let of: Intl.DisplayNames | undefined; try { of = new Intl.DisplayNames([lang, 'en'], { type: 'region' }); } catch { /* a browser without the names shows the short ones */ } return LIKELY.map((c) => ({ name: c.map((x) => of?.of(x) ?? x).join(', '), tel: LINES[c[0]].danger! })); };
/** The country whose numbers count: where the phone is now, and not where somebody lives. Empty where nobody can tell. */
export const nearOf = (me: { stands?: string; country: string }): string => me.stands ?? me.country;
/** The number for an emergency, where one was checked. */
export const emergency = (country: string): string | undefined => LINES[country]?.danger;
