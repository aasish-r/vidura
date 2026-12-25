/** Is this app in front? `out` is what `dumpsys activity activities` says. The first press of "Say it" also brings Android's own question about the
 *  microphone. That question lies on the app, in the app's own task, so the app was opened. The same question from another app does not count. */
export function inFront(out: string, app: string): boolean {
  const top = out.match(/ResumedActivity: .*/)?.[0] ?? '';
  if (top.includes(` ${app}/`)) return true;
  const task = top.match(/\.GrantPermissionsActivity (t\d+)\b/)?.[1];
  return !!task && new RegExp(`ActivityRecord\\{\\S+ u\\d+ ${app.replaceAll('.', '\\.')}/\\S+ ${task}\\b`).test(out);
}

/** The rings that Android still has to ring for this app, from what `dumpsys alarm` says. Each waiting alarm is a few lines: the app is named in the first and what it is for in a later one.
 *  Further down the same words come again, in lists of what has rung already, and those do not count. */
export const toRing = (out: string, app: string): number =>
  out.split(/^(?=\s*\S+ #\d+: Alarm\{)/m).slice(1).filter((a) => { const [first, ...rest] = a.split('\n'); return first.includes(` ${app}}`) && rest.slice(0, 3).some((l) => /^\s*tag=.*:day\.vidura\.app\.RING\b/.test(l)); }).length;
