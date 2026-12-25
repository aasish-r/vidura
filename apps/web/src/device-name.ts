/** What to call this device in the list of devices: the browser and what it runs on, and nothing finer. */
export function deviceName(ua: string): string {
  const first = (all: [RegExp, string][]) => all.find(([is]) => is.test(ua))?.[1];
  const browser = first([[/Edg/, 'Edge'], [/OPR/, 'Opera'], [/SamsungBrowser/, 'Samsung Internet'], [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']]) ?? 'Browser';
  const on = first([[/iPhone/, 'iPhone'], [/iPad/, 'iPad'], [/Android/, 'Android'], [/CrOS/, 'Chromebook'], [/Mac/, 'Mac'], [/Windows/, 'Windows'], [/Linux/, 'Linux']]);
  return on ? `${browser} on ${on}` : browser;
}
