import { unstable_cache } from "next/cache";
import { fetchLeetCode, refreshInterval, type LeetCodeSnapshot } from "../../../lib/leetcode";

export const runtime = "nodejs";

let last: LeetCodeSnapshot | null = null;
let inFlight: Promise<LeetCodeSnapshot> | null = null;
let retryAt = 0;
let failures = 0;

function refresh() {
  if (inFlight) return inFlight;
  if (Date.now() < retryAt) throw new Error("LeetCode refresh is cooling down");
  inFlight = fetchLeetCode().then(snapshot => {
    last = snapshot;
    failures = 0;
    return snapshot;
  }).catch(error => {
    failures++;
    retryAt = Date.now() + Math.min(refreshInterval, 15_000 * 2 ** Math.min(failures - 1, 5));
    throw error;
  }).finally(() => { inFlight = null; });
  return inFlight;
}

const getSnapshot = unstable_cache(refresh, ["portfolio-leetcode-amanpb06-v1"], {
  revalidate: refreshInterval / 1000,
});

export async function GET() {
  let snapshot: LeetCodeSnapshot | null;
  try {
    snapshot = await getSnapshot();
    if (!last || snapshot.syncedAt >= last.syncedAt) last = snapshot;
    else snapshot = last;
  } catch {
    snapshot = last;
  }
  return Response.json({ snapshot, stale: !snapshot || Date.now() - snapshot.syncedAt >= refreshInterval }, {
    status: snapshot ? 200 : 503,
    headers: { "Cache-Control": "no-store", ...(!snapshot ? { "Retry-After": "30" } : {}) },
  });
}
