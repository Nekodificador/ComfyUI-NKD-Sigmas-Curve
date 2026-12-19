/**
 * Curve presets in ComfyUI's own per-user file store (`/userdata/<file>`).
 *
 * Only a 404 means "no presets yet". Any other failed or unreadable answer throws,
 * so saving or deleting can never replace presets it could not read first.
 */
export type Named = { name: string };
type FetchApi = (route: string, options?: any) => Promise<Response>;

const same = (a: any, b: string) => String(a?.name).toLowerCase() === b.toLowerCase();

export function presetStore<T extends Named>(fetchApi: FetchApi, file: string) {
  const url = `/userdata/${encodeURIComponent(file)}`;

  /** The stored entries exactly as they are; null when there is no file yet. */
  async function read(): Promise<any[] | null> {
    const res = await fetchApi(url, { cache: "no-store" });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`could not read the saved presets (${res.status})`);
    const data = await res.json().catch(() => null);
    if (!Array.isArray(data)) throw new Error("the saved presets file is not readable");
    return data;
  }

  async function write(all: any[], overwrite: boolean): Promise<void> {
    const res = await fetchApi(`${url}?overwrite=${overwrite}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(all, null, 2),
    });
    if (!res.ok) throw new Error(res.statusText || String(res.status));
  }

  async function list(): Promise<T[]> {
    return ((await read()) ?? []).filter((p) => p && typeof p.name === "string");
  }

  /** Add or replace (names compare case-insensitively). */
  async function save(preset: T): Promise<void> {
    const stored = await read();
    const all = stored ?? [];
    const i = all.findIndex((p) => same(p, preset.name));
    if (i >= 0) all[i] = preset; else all.push(preset);
    await write(all, stored !== null);
  }

  async function remove(name: string): Promise<void> {
    const stored = await read();
    if (stored) await write(stored.filter((p) => !same(p, name)), true);
  }

  return { list, save, remove };
}
