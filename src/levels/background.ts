import type { Generator } from './generator.ts';

export interface Background<L> {
  readonly make: (level: number) => Promise<L>;
}

interface Answer<L> {
  readonly n: number;
  readonly level: L;
}

interface Waiting<L> {
  readonly resolve: (level: L) => void;
  readonly reject: (reason: Error) => void;
}

export class LevelWorker<L> implements Background<L> {
  private readonly id: string;
  private worker: Worker | null = null;
  private readonly waiting = new Map<number, Waiting<L>>();

  constructor(id: string) {
    this.id = id;
  }

  make(level: number): Promise<L> {
    return new Promise((resolve, reject) => {
      this.waiting.set(level, { resolve, reject });
      this.worker ??= this.start();
      this.worker.postMessage(level);
    });
  }

  private start(): Worker {
    const worker = new Worker(`../assets/${this.id}-worker.js`, { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<Answer<L>>) => {
      this.waiting.get(data.n)?.resolve(data.level);
      this.waiting.delete(data.n);
    };
    worker.onerror = () => {
      worker.terminate();
      this.worker = null;
      for (const { reject } of this.waiting.values()) reject(new Error('The level worker stopped'));
      this.waiting.clear();
    };
    return worker;
  }
}

export function serve(generator: Generator<unknown>): void {
  addEventListener('message', ({ data: n }: MessageEvent<number>) => {
    postMessage({ n, level: generator.make(n) });
  });
}
