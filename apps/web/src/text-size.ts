// Some rows are laid out another way once text is large. A person may set the size in the browser or in the phone,
// and a media query sees only one of the two. So we measure a line of real text instead.
export function followTextSize() {
  const probe = document.createElement('span');
  probe.className = 'probe';
  probe.textContent = 'M';
  probe.ariaHidden = 'true';
  document.body.append(probe);
  const measure = () => {
    const ratio = probe.offsetHeight / 20;                         // drawn 20 px high at the usual size
    document.documentElement.dataset.text = ratio >= 1.3 ? 'large' : 'usual';
  };
  new ResizeObserver(measure).observe(probe);
  measure();
}
