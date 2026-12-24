import { setTimeout as sleep } from "node:timers/promises";
import { Readable } from "node:stream";

export type Source = {
  updated(): Promise<Date>;
  csv(): Promise<{ rows: number; stream: Readable }>;
};

async function request(url: string, file = false) {
  const headers: Record<string, string> = {};
  if (!file && process.env.DATA_GOV_SG_API_KEY)
    headers["x-api-key"] = process.env.DATA_GOV_SG_API_KEY;
  for (let attempt = 0; ; attempt++) {
    let wait = 2000 * 2 ** attempt;
    let response: Response | undefined;
    try {
      response = await fetch(url, {
        headers,
        signal: AbortSignal.timeout(file ? 180000 : 30000),
      });
    } catch {
      if (attempt >= 4)
        throw new Error("Source connection failed: " + new URL(url).hostname);
    }
    if (response?.ok) return response;
    if (response) {
      const status = response.status;
      await response.body?.cancel();
      if (attempt >= 4 || (status !== 429 && status !== 408 && status < 500))
        throw new Error(`Source HTTP ${status} at ${new URL(url).hostname}`);
      const retry = response.headers.get("retry-after");
      if (status === 429) wait = Math.max(wait, 61000);
      if (retry)
        wait = Math.max(
          wait,
          Number(retry) * 1000 || Date.parse(retry) - Date.now() || 0,
        );
    }
    console.warn(
      `Source ${response?.status ?? "unreachable"}, retry in ${wait}ms`,
    );
    await sleep(wait);
  }
}

async function api(url: string) {
  const payload = await (await request(url)).json();
  if (payload.code !== 0 || !payload.data)
    throw new Error("data.gov.sg API error: " + payload.errorMsg);
  return payload.data;
}

function source(dataset: string, minimum: number): Source {
  const metadata = `https://api-production.data.gov.sg/v2/public/api/datasets/${dataset}/metadata`;
  const download = `https://api-open.data.gov.sg/v1/public/api/datasets/${dataset}`;
  const count = `https://data.gov.sg/api/action/datastore_search?resource_id=${dataset}&limit=1`;
  return {
    async updated() {
      const data = await api(metadata);
      const date = new Date(data.lastUpdatedAt);
      if (
        data.datasetId !== dataset ||
        !data.lastUpdatedAt ||
        !Number.isFinite(+date)
      )
        throw new Error("Invalid dataset metadata");
      return date;
    },
    async csv() {
      const info = await (await request(count)).json();
      const rows = info.result?.total;
      if (!info.success || !Number.isSafeInteger(rows) || rows < minimum)
        throw new Error("Missing or implausible HDB row count");
      await api(download + "/initiate-download");
      for (let i = 0; i < 8; i++) {
        if (i) await sleep(Math.min(30000, 4000 * 2 ** i));
        const data = await api(download + "/poll-download");
        if (
          data.status === "DOWNLOAD_SUCCESS" &&
          data.url?.startsWith("https://")
        ) {
          const res = await request(data.url, true);
          if (!res.body) throw new Error("Empty download");
          return {
            rows,
            stream: Readable.fromWeb(
              res.body as import("node:stream/web").ReadableStream<Uint8Array>,
            ),
          };
        }
        if (/FAIL|ERROR/.test(data.status))
          throw new Error("CSV generation failed");
      }
      throw new Error("Timed out waiting for CSV");
    },
  };
}
export const official = source("d_8b84c4ee58e3cfc0ece0d773c8ca6abc", 200000);
export const leaseSource = source("d_c9f57187485a850908655db0e8cfe651", 150000);
export const rentalSource = source("d_23000a00c52996c55106084ed0339566", 12000);
