/** Where somebody sits. An iPad calls itself a Mac, and has a screen for fingers. `none`: an iPhone or an iPad, for which there is no app. Looked at here and told to nobody. */
export const machine = (n: { userAgent: string; maxTouchPoints: number }): 'phone' | 'computer' | 'none' =>
  /Android/.test(n.userAgent) ? 'phone' : /iPhone|iPad|iPod/.test(n.userAgent) || (/Macintosh/.test(n.userAgent) && n.maxTouchPoints > 1) ? 'none' : 'computer';
