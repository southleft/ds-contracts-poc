/** Preserve release-before-run ordering across component replacement and HTTP connections. */
export function createCleanupQueue(release: (id: string) => Promise<unknown>) {
  let pending: Promise<unknown> = Promise.resolve();
  return (id = '') => {
    if (id) pending = pending.then(() => release(id));
    return pending;
  };
}
