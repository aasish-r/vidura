// The drawn screens' own icons. Each is decoration: the words beside it, or its button's name, say what it means.
import type { ComponentChildren } from 'preact';

const Icon = ({ size, box = 24, children }: { size: number; box?: number; children: ComponentChildren }) => (
  <svg class="icon" aria-hidden="true" width={size} height={size} viewBox={`0 0 ${box} ${box}`} fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{children}</svg>
);

export const BellIcon = () => <Icon size={22}><path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7 2.5 7h-17S6 15 6 9" /><path d="M10 20a2 2 0 0 0 4 0" /></Icon>;
export const MicIcon = () => <Icon size={20}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0" /><path d="M12 18v3" /></Icon>;
export const SendIcon = () => <Icon size={20}><path d="M12 19V5" /><path d="M6 11l6-6 6 6" /></Icon>;
export const StopIcon = () => <Icon size={20}><rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" /></Icon>;
export const ClipIcon = () => <Icon size={20}><path d="M20 11.5l-8 8a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7l-8.4 8.4a1.7 1.7 0 0 1-2.4-2.4l7.7-7.7" /></Icon>;
export const PaperIcon = () => <Icon size={20}><path d="M14 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7z" /><path d="M14 3v4h4" /><path d="M9 12h6M9 16h4" /></Icon>;
export const CalendarIcon = () => <Icon size={20}><rect x="4" y="5.5" width="16" height="14.5" rx="2" /><path d="M4 10h16M8.5 3v4M15.5 3v4" /></Icon>;
export const LockIcon = () => <Icon size={20}><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></Icon>;
export const EnvelopeIcon = () => <Icon size={18}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 8l9 6 9-6" /></Icon>;
export const SearchIcon = () => <Icon size={18}><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></Icon>;
/** Later: a clock. */
export const LaterIcon = () => <Icon size={18}><circle cx="12" cy="12" r="8.2" /><path d="M12 7.4V12l3.1 2" /></Icon>;
export const BinIcon = () => <Icon size={18}><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10.3 11v5M13.7 11v5" /></Icon>;
export const PlusIcon = () => <Icon size={18}><path d="M12 5v14" /><path d="M5 12h14" /></Icon>;
export const FileIcon = () => <Icon size={18}><path d="M13.5 3H7a1.5 1.5 0 0 0-1.5 1.5v15A1.5 1.5 0 0 0 7 21h10a1.5 1.5 0 0 0 1.5-1.5V8z" /><path d="M13.5 3v5h5" /></Icon>;
const TURNS = { right: 'M6 3l5 5-5 5', left: 'M10 3L5 8l5 5', down: 'M3 6l5 5 5-5' } as const;
/** In the round field until there is a letter. */
export const PersonIcon = () => <Icon size={18}><circle cx="12" cy="8.5" r="3.8" /><path d="M4.5 20a7.5 7.5 0 0 1 15 0" /></Icon>;
export const Chevron = ({ to = 'right' }: { to?: keyof typeof TURNS }) => <Icon size={16} box={16}><path d={TURNS[to]} /></Icon>;
export const CrossIcon = () => <Icon size={16} box={16}><path d="M4 4l8 8M12 4l-8 8" /></Icon>;
export const Tick = () => <Icon size={16} box={16}><path d="M3 8.5l3.2 3.2L13 5" /></Icon>;
