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
    root.toggleAttribute('data-keyboard', covered > 80);           // a real keyboard, not a browser's own bar
  };
  seen.addEventListener('resize', place);
  seen.addEventListener('scroll', place);
  place();
}
