import type { ComponentChildren } from 'preact';
import { go } from '../router.ts';
import { address, type Place } from '../routes.ts';

interface Props { place: Place; replace?: boolean; children: ComponentChildren; class?: string; 'aria-label'?: string; 'aria-current'?: 'page' }

/** A real link to a place, so it can be opened in another tab and is read as a link. */
export function To({ place, replace, children, ...rest }: Props) {
  const open = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(place, { replace });
  };
  return <a {...rest} href={address(place)} onClick={open}>{children}</a>;
}
