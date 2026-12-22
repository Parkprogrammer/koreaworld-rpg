// A failed dynamic import can stick to its URL for the rest of the page.
// Share the request (including retries) across all tiles and loader instances.
// A longer outage gets one probe per cooldown, only while there is demand.
export function modelModule(file) {
  let task, failures = 0, resume = 0;
  async function request() {
    for (;;) {
      const url = new URL(file, document.baseURI);
      if (failures) url.searchParams.set('retry', failures);
      try {
        return await import(/* @vite-ignore */ url.href);
      } catch (err) {
        if (++failures > 2) {
          resume = performance.now() + Math.min(30000, 1000 * 2 ** (failures - 3));
          throw err;
        }
        await new Promise(done => setTimeout(done, 250 * failures));
      }
    }
  }
  return () => {
    if (!task || resume && performance.now() >= resume) {
      resume = 0;
      task = request();
    }
    return task;
  };
}

export const meshoptModule = modelModule('lib/meshopt_decoder.js');
