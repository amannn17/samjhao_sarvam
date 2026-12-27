/** Send something to our own server. Throws one of the problem names in lib/words.ts. */
export async function post<T>(url: string, body: Blob | object, signal: AbortSignal): Promise<T> {
  const isBlob = body instanceof Blob;
  const timed = new AbortController();
  const cancel = () => timed.abort();
  const timer = setTimeout(cancel, 60_000);
  signal.addEventListener("abort", cancel, { once: true });
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": isBlob ? body.type || "application/octet-stream" : "application/json" },
      body: isBlob ? body : JSON.stringify(body),
      signal: timed.signal,
    });
  } catch {
    throw new Error(navigator.onLine ? "failed" : "offline");
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", cancel);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.error ?? (res.status === 429 ? "limit" : "failed"));
  return data as T;
}
