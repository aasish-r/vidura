// Reads a decoded message strictly: right keys, right kinds, right sizes, and nothing else. An unknown key is refused.
import { No } from './answer.ts';

export type Read<T> = (v: unknown) => T;
export type Shape<R> = R extends Read<infer T> ? T : never;
type Bytes = Uint8Array<ArrayBuffer>;
const bad = (): never => { throw new No('bad'); };

export const bytes = (min: number, max = min): Read<Bytes> => (v) => (v instanceof Uint8Array && v.length >= min && v.length <= max ? v as Bytes : bad());
export const int = (min: number, max: number): Read<number> => (v) => (typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : bad());
export const str = (max: number): Read<string> => (v) => (typeof v === 'string' && v.length > 0 && v.length <= max ? v : bad());
export const one = <const T extends string>(...of: T[]): Read<T> => (v) => (of.includes(v as T) ? v as T : bad());
export const yes: Read<true> = (v) => (v === true ? v : bad());
export const or = <A, B>(a: Read<A>, b: Read<B>): Read<A | B> => (v) => { try { return a(v); } catch { return b(v); } };
export const nil: Read<null> = (v) => (v === null ? v : bad());
export const list = <T>(of: Read<T>, max: number): Read<T[]> => (v) => (Array.isArray(v) && v.length <= max ? v.map(of) : bad());
export const maybe = <T>(of: Read<T>): Read<T | undefined> => (v) => (v === undefined ? undefined : of(v));
export function obj<S extends Record<string, Read<unknown>>>(shape: S): Read<{ [K in keyof S]: Shape<S[K]> }> {
  return (v) => {
    if (!v || typeof v !== 'object' || Array.isArray(v) || v instanceof Uint8Array) return bad();
    const from = v as Record<string, unknown>, to: Record<string, unknown> = {};
    if (Object.keys(from).some((k) => !Object.hasOwn(shape, k))) bad();
    for (const [k, read] of Object.entries(shape)) { const x = read(from[k]); if (x !== undefined) to[k] = x; }
    return to as { [K in keyof S]: Shape<S[K]> };
  };
}
