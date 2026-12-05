/**
 * Mulberry32 deterministic 32-bit PRNG for reproducible arcade wave generation
 * and reliable headless simulation tests.
 */
export class SeededRng {
  private state: number;

  constructor(seed = 0x5f3759df) {
    this.state = seed >>> 0;
  }

  next(): number {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(minInclusive: number, maxInclusive: number): number {
    if (maxInclusive <= minInclusive) {
      return minInclusive;
    }
    return (
      minInclusive +
      Math.floor(this.next() * (maxInclusive - minInclusive + 1))
    );
  }

  nextRange(min: number, max: number): number {
    return min + this.next() * (max - min);
  }
}
