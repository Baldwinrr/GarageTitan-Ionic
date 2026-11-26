import { runZip, type ZipJob } from './zip-codec';

export function zipTask(job: ZipJob, inputs: ArrayBuffer[]): Promise<ReturnType<typeof runZip>> {
  let worker: Worker;
  try {
    worker = new Worker(new URL('./zip.worker', import.meta.url), { type: 'module' });
  } catch {
    return Promise.resolve(runZip(job));
  }
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => finish(new Error('El respaldo tardó demasiado en procesarse.')), 60_000);
    function finish(error?: Error, data?: ReturnType<typeof runZip>) {
      clearTimeout(timeout);
      worker.terminate();
      if (error || !data) reject(error ?? new Error('La tarea de respaldo no devolvió datos.'));
      else resolve(data);
    }
    worker.onmessage = ({ data: reply }) => finish(reply.error ? new Error(reply.error) : undefined, reply.data);
    worker.onerror = () => finish(new Error('No se pudo procesar el respaldo.'));
    worker.onmessageerror = () => finish(new Error('No se pudo leer el resultado del respaldo.'));
    try { worker.postMessage(job, inputs); }
    catch (error) { finish(error as Error); }
  });
}
