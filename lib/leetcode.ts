import { z } from "zod";

export const leetcodeUsername = "amanpb06";
export const refreshInterval = 300_000;
export const day = 86_400_000;

const count = z.number().int().nonnegative();
const countRow = z.object({ difficulty: z.string(), count });
const calendarType = z.record(z.string(), count);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const slug = z.string().regex(/^[a-z0-9-]+$/);
const userShape = z.object({ username: z.literal(leetcodeUsername) });
const recentRow = z.object({ title: z.string().min(1), titleSlug: slug, timestamp: z.coerce.number().int().positive().lt(4_102_444_800) });
const badgeRow = z.object({ displayName: z.string().min(1), icon: z.string(), creationDate: date.nullish() });
const languageRow = z.object({ languageName: z.string().min(1), problemsSolved: count });
const shape = z.object({
  data: z.object({
    allQuestionsCount: countRow.array().nullish().catch(null),
    matchedUser: userShape.extend({
      submitStatsGlobal: z.object({ acSubmissionNum: countRow.array() }).nullish().catch(null),
      profile: z.object({ ranking: count.nullish() }).nullish().catch(null),
      userCalendar: z.object({ totalActiveDays: count.nullish(), streak: count.nullish(), submissionCalendar: z.string().nullish() }).nullish().catch(null),
      badges: z.array(z.unknown()).nullish().catch(null),
      languageProblemCount: z.array(z.unknown()).nullish().catch(null),
    }),
    recentAcSubmissionList: z.array(z.unknown()).nullish().catch(null),
  }),
});

function normalizedRows<T>(rows: unknown[], schema: z.ZodType<T>) {
  return rows.flatMap(row => {
    const parsed = schema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
}

export function utcDay(time: number) {
  return new Date(time).toISOString().slice(0, 10);
}

export function activityWindow(calendar: Record<string, number>, now: number) {
  const today = Math.floor(now / day) * day;
  const days = Array.from({ length: 365 }, (_, index) => {
    const time = today - (364 - index) * day;
    return { date: utcDay(time), count: calendar[String(time / 1000)] ?? 0 };
  });
  let end = days.length - 1;
  if (!days[end].count) end--;
  let current = 0;
  for (; end >= 0 && days[end].count; end--) current++;
  return { days, current: current === 365 || (current === 364 && !days[364].count) ? null : current };
}

function badgeIcon(value: string) {
  try {
    const url = new URL(value, "https://leetcode.com");
    if (url.protocol === "https:" && !url.username && !url.password &&
      ["leetcode.com", "assets.leetcode.com", "leetcode-cdn.com"].includes(url.hostname)) return url.href;
  } catch { /* Ignore malformed upstream image URLs. */ }
  return null;
}

export function normalizeLeetCode(payload: unknown, now = Date.now()) {
  const { data } = shape.parse(payload);
  const user = data.matchedUser;
  const solved = user.submitStatsGlobal?.acSubmissionNum ?? [];
  const total = solved.find(row => row.difficulty === "All")?.count;
  // Keep the previous cached snapshot when the central metric cannot be refreshed.
  if (total === undefined) throw new Error("Incomplete LeetCode problem counts");
  const calendar = (() => {
    try {
      const activity = calendarType.parse(JSON.parse(user.userCalendar?.submissionCalendar ?? ""));
      return activityWindow(activity, now);
    } catch { return null; }
  })();
  const accepted = normalizedRows(data.recentAcSubmissionList ?? [], recentRow)
    .sort((a, b) => b.timestamp - a.timestamp);
  return {
    total,
    syncedAt: now,
    breakdown: (["Easy", "Medium", "Hard"] as const).map(difficulty => ({
      difficulty,
      solved: solved.find(row => row.difficulty === difficulty)?.count ?? null,
      available: data.allQuestionsCount?.find(row => row.difficulty === difficulty)?.count ?? null,
    })),
    ranking: user.profile?.ranking || null,
    activeDays: user.userCalendar?.totalActiveDays ?? null,
    longestStreak: user.userCalendar?.streak ?? null,
    calendar,
    recent: [...new Map(accepted.reverse().map(row => [row.titleSlug, row])).values()]
      .sort((a, b) => b.timestamp - a.timestamp).slice(0, 5),
    badges: normalizedRows(user.badges ?? [], badgeRow).map(badge => ({ ...badge, icon: badgeIcon(badge.icon) })),
    languages: normalizedRows(user.languageProblemCount ?? [], languageRow)
      .sort((a, b) => b.problemsSolved - a.problemsSolved),
  };
}

export type LeetCodeSnapshot = ReturnType<typeof normalizeLeetCode>;
export type LeetCodeResponse = { snapshot: LeetCodeSnapshot | null; stale: boolean };

const query = `query PortfolioLeetCode($username: String!) {
  allQuestionsCount { difficulty count }
  matchedUser(username: $username) {
    username
    submitStatsGlobal { acSubmissionNum { difficulty count } }
    profile { ranking }
    userCalendar { totalActiveDays streak submissionCalendar }
    badges { displayName icon creationDate }
    languageProblemCount { languageName problemsSolved }
  }
  recentAcSubmissionList(username: $username, limit: 40) { title titleSlug timestamp }
}`;

export async function fetchLeetCode() {
  const response = await fetch("https://leetcode.com/graphql/", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables: { username: leetcodeUsername } }),
    signal: AbortSignal.timeout(6500),
    cache: "no-store",
    redirect: "error",
  });
  if (!response.ok) throw new Error("LeetCode request failed");
  return normalizeLeetCode(await response.json());
}
