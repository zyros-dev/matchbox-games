import { isRecord } from '../lib/util.ts';

export type Read<T> = (value: unknown) => T | undefined;

type Readers<T> = { readonly [K in keyof T]: Read<T[K]> };

export const text: Read<string> = (v) => (typeof v === 'string' ? v : undefined);

export const flag: Read<boolean> = (v) => (typeof v === 'boolean' ? v : undefined);

export const number: Read<number> = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);

export const int =
  (least = -Infinity, most = Infinity): Read<number> =>
  (v) =>
    typeof v === 'number' && Number.isInteger(v) && v >= least && v <= most ? v : undefined;

export const below = (end: number): Read<number> => int(0, end - 1);

export const natural: Read<number> = int(0);

export const oneOf =
  <const T>(...values: readonly T[]): Read<T> =>
  (v) =>
    values.find((value) => value === v);

export const check =
  <T>(read: Read<T>, test: (value: T) => boolean): Read<T> =>
  (v) => {
    const value = read(v);
    return value !== undefined && test(value) ? value : undefined;
  };

export const or =
  <T>(read: Read<T>, missing: NoInfer<T>): Read<T> =>
  (v) =>
    v === undefined ? missing : read(v);

export const nullable =
  <T>(read: Read<T>): Read<T | null> =>
  (v) =>
    v === null ? null : read(v);

export const listOf =
  <T>(item: Read<T>, length?: number): Read<T[]> =>
  (v) => {
    if (!Array.isArray(v) || (length !== undefined && v.length !== length)) return undefined;
    const out = v.map(item);
    return out.every((x) => x !== undefined) ? out : undefined;
  };

export const salvaged =
  <T>(item: Read<T>) =>
  (v: unknown): T[] =>
    Array.isArray(v) ? v.map(item).filter((x) => x !== undefined) : [];

export const distinct = <T>(read: Read<T[]>): Read<T[]> => check(read, (all) => new Set(all).size === all.length);

export function tuple<T extends readonly unknown[]>(...items: Readers<T>): Read<T> {
  return (v) => {
    if (!Array.isArray(v) || v.length !== Object.keys(items).length) return undefined;
    const out = Object.values<Read<unknown>>(items).map((item, i) => item(v[i]));
    return out.every((x) => x !== undefined) ? (out as unknown as T) : undefined;
  };
}

export function record<T extends object>(shape: Readers<T>): Read<T> {
  const fields = Object.entries<Read<unknown>>(shape);
  return (v) => {
    if (!isRecord(v)) return undefined;
    const out = fields.map(([key, read]) => [key, read(v[key])] as const);
    return out.every(([, value]) => value !== undefined) ? (Object.fromEntries(out) as T) : undefined;
  };
}

type Frozen<T> = { readonly [K in keyof T]: Frozen<T[K]> };

export type Out<R> = R extends Read<infer T> ? Frozen<T> : never;
