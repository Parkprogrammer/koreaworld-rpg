// Delay the worker and the second index until someone actually asks for
// directions. Only positions and fields affecting the algorithm cross over.
function initialize(worker, pack) {
  const positions = new Float64Array(pack.stops.length * 2);
  for (let i = 0; i < pack.stops.length; i++) {
    positions[i * 2] = pack.stops[i].lat;
    positions[i * 2 + 1] = pack.stops[i].lon;
  }
  const routes = pack.routes.map(({ stops, kind, departures, offsets, departuresEstimated, offsetsEstimated, previousDepartures, previousEstimated, nextDepartures, nextEstimated, publishedOrigins }) =>
    ({ stops, kind, departures, offsets, departuresEstimated, offsetsEstimated, previousDepartures, previousEstimated, nextDepartures, nextEstimated, publishedOrigins }));
  worker.postMessage({ positions, routes }, [positions.buffer]);
}

export function createSearch(pack, planner) {
  let worker, idle, serial = 0;
  let unavailable = typeof Worker !== 'function';
  const pending = new Map();

  function stop() {
    clearTimeout(idle);
    if (worker) {
      worker.onmessage = worker.onmessageerror = worker.onerror = null;
      worker.terminate();
      worker = null;
    }
  }

  function settle(id, result) {
    const job = pending.get(id);
    if (!job) return;
    clearTimeout(job.timer);
    pending.delete(id);
    job.resolve(result);
  }

  // Module workers are unavailable in some webviews. A load error or blocked
  // worker must also allow the journey to finish using the board's planner.
  function fallback() {
    stop();
    unavailable = true;
    for (const [id, job] of pending) {
      try {
        settle(id, planner.plan(job.from, job.to, job.minute, job.options));
      } catch (error) {
        clearTimeout(job.timer);
        pending.delete(id);
        job.reject(error);
      }
    }
  }

  function start() {
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      settle(data.id, data.journey);
      if (!pending.size) idle = setTimeout(stop, 60000);
    };
    worker.onmessageerror = worker.onerror = fallback;
    initialize(worker, pack);
  }

  async function plan(from, to, minute, options) {
    if (!planner) return null;
    if (unavailable) return planner.plan(from, to, minute, options);
    clearTimeout(idle);
    return new Promise((resolve, reject) => {
      const id = ++serial;
      const timer = setTimeout(fallback, 10000);
      pending.set(id, { from, to, minute, options, resolve, reject, timer });
      try {
        if (!worker) start();
        worker.postMessage({ id, from, to, minute, options });
      } catch {
        fallback();
      }
    });
  }

  function dispose() {
    stop();
    for (const id of pending.keys()) settle(id, null);
    pack = planner = null;
  }
  return { plan, dispose };
}
