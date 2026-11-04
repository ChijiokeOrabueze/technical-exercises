let index = 0;

/**
 * Native iterator over the same sequence the custom class reproduces.
 *
 * `Iterator.from` turns a `next` function into an iterator with `filter`,
 * `map`, and `reduce`. The counter is the module-level `index`, shared with
 * the `MyIterator.from` example below. This iterator is only constructed
 * here; the consumption underneath is left commented out, so `index` is
 * still 0 when `myIt` runs.
 *
 * The sequence is 0 through 10, except at 2: that step returns
 * `{ done: false }` and no value, which the protocol reads as `undefined`.
 */
const it = Iterator.from({
  next() {
    if (index > 10) return { done: true };

    // Advance past 2 without yielding a value.
    if (index === 2) {
      index++;
      return { done: false };
    }

    return { value: index++ };
  },
});

// Drop the empty step, then sum what remains.
// const v = it
//   .filter((value) => value !== undefined)
//   .reduce((acc, value) => acc + value, 0);

// console.log({ v });

/**
 * Chainable iterator with lazy `map` and `filter`.
 *
 * A source is supplied by `from`, which installs that source's `next` on a
 * fresh instance, or by a subclass that implements `next`. Calling `next`
 * on the base class throws. The instance is its own iterable, and it can be
 * walked only once because `[Symbol.iterator]` returns `this`.
 *
 * `map` and `filter` return a new iterator and do not pull values until
 * something reads them. `reduce` and `toArray` drain the chain.
 */
class MyIterator {
  /**
   * Adopt a `next` function as a MyIterator.
   *
   * The function is bound to the new instance, so `this` inside it is the
   * wrapper. Sources in this file do not use `this`; they close over their
   * own counter instead.
   *
   * @param {{ next?: () => IteratorResult<unknown> }} [iterator]
   * @returns {MyIterator}
   */
  static from(iterator) {
    // A fresh subclass instance, so the installed `next` is an own property
    // and the shared prototype method stays the abstract throw.
    const cla = new (class extends MyIterator {})();

    if (iterator?.next) cla.next = iterator.next.bind(cla);

    return cla;
  }

  /**
   * Lazily transform each value.
   *
   * The returned iterator pulls one value from this one on every `next`
   * and passes it, with a zero-based index, to `fn`.
   *
   * @param {(value: unknown, index: number) => unknown} fn
   * @returns {MyIterator}
   */
  map(fn) {
    const parent = this;
    let index = 0;
    return MyIterator.from({
      next() {
        const { value, done } = parent.next();

        if (done) return { done: true };

        return { value: fn(value, index++), done: false };
      },
    });
  }

  /**
   * Lazily keep the values `fn` accepts.
   *
   * Each `next` walks the parent from where the previous call stopped and
   * returns the first value that passes. Rejected values are consumed and
   * never handed to the caller. The index counts every parent value, kept
   * or not.
   *
   * @param {(value: unknown, index: number) => boolean} fn
   * @returns {MyIterator}
   */
  filter(fn) {
    const parent = this;
    let index = 0;

    return MyIterator.from({
      next() {
        // `for...of` uses the parent as its iterator and resumes on the
        // next call, because returning here leaves the parent mid-sequence.
        for (const value of parent) {
          if (fn(value, index++)) return { value, done: false };
        }

        return { done: true };
      },
    });
  }

  /**
   * Drain the iterator and reduce the resulting array.
   *
   * Unlike `map` and `filter`, this reads every remaining value immediately.
   *
   * @param {(accumulator: unknown, value: unknown, index: number, array: unknown[]) => unknown} fn
   * @param {unknown} [initValue]
   * @returns {unknown}
   */
  reduce(fn, initValue) {
    return this.toArray().reduce(fn, initValue);
  }

  /**
   * Fail when no source `next` was installed and no subclass overrode this.
   *
   * @returns {IteratorResult<unknown>}
   */
  next() {
    throw new Error("Abstract class cannot be instantiated");
  }

  /**
   * Read the iterator to completion.
   *
   * @returns {unknown[]}
   */
  toArray() {
    return [...this];
  }

  /**
   * Make the iterator usable in `for...of` and spread.
   *
   * Returns this same object, so a second loop sees an already finished sequence.
   *
   * @returns {this}
   */
  [Symbol.iterator]() {
    return this;
  }
}

/**
 * Subclass source equivalent to the `next` passed to `MyIterator.from`.
 *
 * The counter is private instead of closed over. The demo below constructs
 * its iterator with `from`; swap in `new MyIteratorImpl()` to use this.
 */
class MyIteratorImpl extends MyIterator {
  #index = 0;

  next() {
    if (this.#index > 10) return { done: true };

    if (this.#index === 2) {
      this.#index++;
      return { done: false };
    }

    return { value: this.#index++ };
  }
}

/**
 * Same sequence as `it`: 0, 1, then an empty step, then 3 through 10.
 * Closes over the module-level `index`.
 */
const myIt = MyIterator.from({
  next() {
    if (index > 10) return { done: true };
    if (index === 2) {
      index++;
      return { done: false };
    }
    return { value: index++ };
  },
});

// const myIt = new MyIteratorImpl();

// Skip the empty step (value `undefined`), then sum the rest.
// The callback index still counts that skipped step.
const r = myIt
  .filter((value, index) => {
    console.log(index);

    return value !== undefined;
  })
  .reduce((acc, value) => acc + value, 0);
// .map((value) => value * 2)
// .toArray();

console.log({ r });
