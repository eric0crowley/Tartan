export function createWorkshopWorker() {
  return new Worker(new URL('./workshop-worker.js', import.meta.url), { type: 'module' })
}
