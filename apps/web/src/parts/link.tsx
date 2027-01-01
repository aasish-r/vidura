import type { ComponentChildren } from 'preact';
import { go } from '../router.ts';
import { address, type Place } from '../routes.ts';

/** `open`: what a press does, in place of going there. */
interface Props { place: Place; replace?: boolean; open?: () => void; children: ComponentChildren; class?: string; 'aria-label'?: string; 'aria-current'?: 'page'; onKeyDown?: (e: KeyboardEvent) => void; draggable?: false }

/** A real link to a place, so it can be opened in another tab and is read as a link. */
export function To({ place, replace, open, children, ...rest }: Props) {
  const press = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (open) open(); else go(place, { replace });
  };
  return <a {...rest} href={address(place)} onClick={press}>{children}</a>;
}
