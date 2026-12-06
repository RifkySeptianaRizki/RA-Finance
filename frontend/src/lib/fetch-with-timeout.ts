export class RequestTimeoutError extends Error {
  constructor(
    message = "Koneksi ke server terlalu lama. Periksa internet lalu coba lagi.",
  ) {
    super(message);
    this.name = "RequestTimeoutError";
  }
}

/**
 * Wraps `fetch` with an AbortController deadline so half-open or suspended
 * sockets after mobile PWA backgrounding fail fast instead of hanging forever.
 */
export function createTimeoutFetch(timeoutMs: number): typeof fetch {
  return async (input, init) => {
    const controller = new AbortController();
    const externalSignal = init?.signal;

    const onExternalAbort = () => {
      controller.abort(externalSignal?.reason);
    };

    if (externalSignal) {
      if (externalSignal.aborted) {
        controller.abort(externalSignal.reason);
      } else {
        externalSignal.addEventListener("abort", onExternalAbort, {
          once: true,
        });
      }
    }

    let timedOut = false;
    const timer = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);

    try {
      return await globalThis.fetch(input, {
        ...init,
        signal: controller.signal,
      });
    } catch (err) {
      if (timedOut) {
        throw new RequestTimeoutError();
      }
      throw err;
    } finally {
      window.clearTimeout(timer);
      externalSignal?.removeEventListener("abort", onExternalAbort);
    }
  };
}

/**
 * Bounds an async operation (such as session recovery after PWA resume) so
 * callers cannot spin indefinitely if an internal lock or socket stalls.
 */
export function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  timeoutMessage = "Permintaan habis waktu. Silakan coba lagi.",
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new RequestTimeoutError(timeoutMessage));
    }, timeoutMs);

    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      },
    );
  });
}
