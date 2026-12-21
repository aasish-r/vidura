// A sealed value: a card number, a PAN, a date of birth. Locked twice, and unable to turn into text by accident:
// a log line, a search index, a model request or an error that touches one throws instead of leaking it.
import { type Bytes, text, utf8 } from './bytes.ts'
import type { Lock } from './ring.ts'

const refuse = (): never => { throw new Error('a sealed value has no text form') }

export class Sealed {
  readonly #value: string
  constructor(value: string) { this.#value = value }
  /** The one way in. The value must not outlive `use`. */
  use<T>(use: (value: string) => T): T { return use(this.#value) }
  toString(): string { return refuse() }
  toJSON(): never { return refuse() }
  [Symbol.toPrimitive](): never { return refuse() }
}
/** The second lock. `lock` is the sealed ring's, which an open vault does not open. The result is stored as an ordinary field. */
export const lockValue = (lock: Lock, record: string, field: string, v: Sealed): Bytes => v.use((s) => lock.seal({ at: 'value', record, field }, utf8(s)))
export const openValue = (lock: Lock, record: string, field: string, box: Bytes): Sealed => new Sealed(text(lock.open({ at: 'value', record, field }, box)))
