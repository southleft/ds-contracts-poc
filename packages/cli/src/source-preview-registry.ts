import { randomBytes } from 'node:crypto';
import type { createPreviewSession } from './source-preview-session.js';
type Session = ReturnType<typeof createPreviewSession>;
type Entry = { session: Session; touched: number; closing?: Promise<void> };
/** Bounded capabilities. No new execution can outrun cleanup in another capability. */
export function createPreviewRegistry(createSession: () => Session, { limit = 4, idleMs = 90_000, now = Date.now } = {}) {
  const entries = new Map<string, Entry>();
  const generation = (except: string) => JSON.stringify([...entries].filter(([id]) => id !== except).map(([id, row]) => [id, row.session.status().epoch, !!row.closing]));
  let failed: unknown, shuttingDown = false;
  function healthy() {
    for (const row of entries.values()) if (row.session.status().cleanupError) failed = row.session.status().cleanupError;
    if (failed) throw Error('Source preview cleanup failed: ' + String(failed));
    if (shuttingDown) throw Error('Source preview service stopped');
  }
  function get(id: string) {
    const row = entries.get(id);
    if (!row || row.closing) throw Error('Source preview session unavailable');
    row.touched = now(); return row;
  }
  async function release(id: string) {
    const row = entries.get(id); if (!row) return;
    if (!row.closing) {
      row.session.stop();
      row.closing = row.session.settled().then(() => { entries.delete(id); }).catch(error => { failed = error; throw error; });
    }
    await row.closing;
  }
  async function beforeExecution() {
    healthy();
    // settled() also covers internal idle/error cleanup not initiated by release().
    try { await Promise.all([...entries.values()].map(row => row.closing ?? row.session.settled())); }
    catch (error) { failed = error; }
    healthy();
  }
  return {
    async open(bytes: string) {
      healthy();
      if (entries.size >= limit) throw Error('Source preview capacity reached');
      const id = randomBytes(24).toString('hex'), session = createSession();
      entries.set(id, { session, touched: now() });
      try { return { id, ...await session.open(bytes) }; }
      catch (error) { await release(id); throw error; }
    },
    async run(id: string, epoch: number, variant: string) {
      get(id); let observed: string;
      // Release or idle cleanup can begin while the barrier is awaiting another session.
      do { observed = generation(id); await beforeExecution(); } while (observed !== generation(id));
      return get(id).session.run(epoch, variant, () => {
        healthy(); if (observed !== generation(id)) throw Error('Source preview changed during preparation; run again');
      });
    },
    input(id: string, epoch: number, command: Parameters<Session['input']>[1]) { return get(id).session.input(epoch, command); },
    release,
    async sweep() {
      await Promise.all([...entries].filter(([, row]) => now() - row.touched > idleMs).map(([id]) => release(id)));
    },
    async close() { shuttingDown = true; const results = await Promise.allSettled([...entries.keys()].map(release));
      for (const result of results) if (result.status === 'rejected') throw result.reason; },
  };
}
