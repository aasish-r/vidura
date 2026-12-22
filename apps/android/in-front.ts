/** Is this app in front? `out` is what `dumpsys activity activities` says. The first press of "Say it" also brings Android's own question about the
 *  microphone. That question lies on the app, in the app's own task, so the app was opened. The same question from another app does not count. */
export function inFront(out: string, app: string): boolean {
  const top = out.match(/ResumedActivity: .*/)?.[0] ?? '';
  if (top.includes(` ${app}/`)) return true;
  const task = top.match(/\.GrantPermissionsActivity (t\d+)\b/)?.[1];
  return !!task && new RegExp(`ActivityRecord\\{\\S+ u\\d+ ${app.replaceAll('.', '\\.')}/\\S+ ${task}\\b`).test(out);
}
