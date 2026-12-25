// Keeps the say bar exactly on top of the phone's keyboard. A keyboard shrinks what is seen (visualViewport),
// not the page, so anything fixed to the bottom ends up behind it. On Android the shell may shrink the page itself;
// then the difference is nothing and the bar stays where it is.
export function followKeyboard() {
  const seen = window.visualViewport;
  if (!seen) return;
  const root = document.documentElement;
  let was = -1;
  const place = () => {
    const covered = seen.scale > 1.01 ? 0 : Math.max(0, Math.round(window.innerHeight - seen.height - seen.offsetTop));
    if (covered === was) return;
    was = covered;
    root.style.setProperty('--keyboard', `${covered}px`);
    const up = covered > 80;                                       // a real keyboard, not a browser's own bar
    const came = up && !root.hasAttribute('data-keyboard');
    root.toggleAttribute('data-keyboard', up);
    // A browser brings the field above the keyboard, and does not know that the say bar stands there.
    if (came) document.activeElement?.closest('main :is(input, textarea, select)')?.scrollIntoView({ block: 'nearest' });
  };
  seen.addEventListener('resize', place);
  seen.addEventListener('scroll', place);
  place();
}
