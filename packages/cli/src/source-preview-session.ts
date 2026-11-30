import { parseComponentReview, verifyAuthoredPreview, type Review } from '../../../playground/src/pages/component-review-input.js';
type Driver = { request: (command: object) => Promise<unknown>; close: () => Promise<void> };
type Launch = (signal: AbortSignal) => Promise<Driver>;
type Job = { command: object; resolve: (value: unknown) => void; reject: (error: Error) => void };
/** One workspace's preview. Opening a review always revokes execution, including identical bytes. */
export function createPreviewSession(launch: Launch, { idleMs = 60_000, maxQueued = 4 } = {}) {
  let epoch = 0, review: Review | undefined, driver: Driver | undefined, controller: AbortController | undefined, ready = false;
  let idle: ReturnType<typeof setTimeout> | undefined, active: Job | undefined;
  const queue: Job[] = [], closing = new Set<Promise<void>>(), starting = new Set<Promise<Driver>>(), closed = new WeakSet<Driver>();
  let cleanupError: Error | undefined;
  const stopped = () => Error('Source preview stopped');
  const close = (target: Driver) => {
    if (closed.has(target)) return;
    closed.add(target);
    const task = target.close().catch(error => { cleanupError = error; }); closing.add(task);
    void task.finally(() => closing.delete(task));
  };
  function stop() {
    epoch++; ready = false; clearTimeout(idle); controller?.abort(); controller = undefined;
    active?.reject(stopped()); active = undefined;
    for (const job of queue.splice(0)) job.reject(stopped());
    if (driver) { const previous = driver; driver = undefined; close(previous); }
    return epoch;
  }
  const touch = () => { clearTimeout(idle); idle = setTimeout(stop, idleMs); };
  async function drain(target: Driver, generation: number) {
    if (active || !queue.length || target !== driver || generation !== epoch) return;
    const job = active = queue.shift()!;
    try {
      const value = await target.request(job.command);
      if (target !== driver || generation !== epoch) throw stopped();
      job.resolve(value);
    } catch (error) {
      job.reject(error instanceof Error ? error : Error(String(error)));
      if (target === driver) stop();
    } finally {
      if (active === job) active = undefined;
      if (target === driver) void drain(target, generation);
    }
  }
  return {
    status: () => ({ epoch, running: ready, starting: !!controller && !ready, queued: queue.length + Number(!!active), attached: !!review?.authored, cleanupError: cleanupError?.message }),
    async open(bytes: string) {
      const generation = stop();
      if (Buffer.byteLength(bytes) > 5 * 1024 * 1024) throw Error('Review exceeds 5 MB');
      const candidate: Review = JSON.parse(bytes); parseComponentReview(candidate); await verifyAuthoredPreview(candidate);
      if (generation !== epoch) throw Error('Superseded review open');
      review = candidate;
      return { epoch, attached: !!review.authored, variants: structuredClone(review.authored?.variants ?? []) };
    },
    async run(expectedEpoch: number, variant: string, beforeLaunch = () => {}) {
      if (expectedEpoch !== epoch) throw Error('Stale source preview epoch');
      if (!review?.authored) throw Error('No original source attached');
      if (!review.authored.variants.some(v => v.nodeId === variant)) throw Error('Unknown captured variant');
      const source = structuredClone(review.authored), generation = stop(), control = controller = new AbortController();
      let target: Driver | undefined;
      try {
        await Promise.all([...closing]);
        if (cleanupError) throw Error('Source preview cleanup failed: ' + cleanupError.message);
        if (generation !== epoch || control.signal.aborted) throw stopped();
        beforeLaunch(); const task = launch(control.signal); starting.add(task);
        try { target = await task; } finally { starting.delete(task); }
        if (generation !== epoch || control.signal.aborted) throw stopped();
        driver = target;
        const result = await target.request({ action: 'start', source, variant });
        if (generation !== epoch || control.signal.aborted) throw stopped();
        ready = true; touch(); return { epoch, result };
      } catch (error) {
        if (error instanceof Error && 'code' in error && error.code === 'source-preview-cleanup-failed') cleanupError = error;
        if (target && target !== driver) close(target);
        if (generation === epoch) stop();
        throw error;
      }
    },
    input(expectedEpoch: number, command: { action: string; variant?: string; target?: string; key?: string }) {
      if (expectedEpoch !== epoch || !driver || !ready) return Promise.reject(Error('Stale or stopped source preview'));
      if (!['variant', 'frame', 'focus', 'activate', 'key'].includes(command.action)) return Promise.reject(Error('Unsupported preview command'));
      if (command.action === 'variant' && !review?.authored?.variants.some(v => v.nodeId === command.variant)) return Promise.reject(Error('Unknown captured variant'));
      if (['focus', 'activate', 'key'].includes(command.action) && !/^\d{1,8}:\d{1,8}$/.test(command.target ?? '')) return Promise.reject(Error('Invalid preview target'));
      if (command.action === 'key' && !['Space', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(command.key ?? '')) return Promise.reject(Error('Unsupported preview key'));
      if (queue.length + Number(!!active) >= maxQueued) return Promise.reject(Error('Source preview busy'));
      touch(); const target = driver, generation = epoch;
      const allowed = { action: command.action, variant: command.variant, target: command.target, key: command.key };
      return new Promise((resolve, reject) => { queue.push({ command: allowed, resolve, reject }); void drain(target, generation); });
    },
    stop,
    async settled() { while (closing.size || starting.size) await Promise.allSettled([...closing, ...starting]); if (cleanupError) throw cleanupError; },
  };
}
