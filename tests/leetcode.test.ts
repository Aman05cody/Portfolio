import assert from "node:assert/strict";
import test from "node:test";
import { activityWindow, day, normalizeLeetCode } from "../lib/leetcode";

const now = Date.UTC(2026, 0, 2, 11);
const today = Math.floor(now / day) * day;
const epoch = (daysAgo: number) => String((today - daysAgo * day) / 1000);

test("uses UTC dates and keeps a streak through yesterday", () => {
  const { days, current } = activityWindow({ [epoch(1)]: 3, [epoch(2)]: 2, [epoch(4)]: 7 }, now);
  assert.equal(days.length, 365);
  assert.equal(current, 2);
  assert.deepEqual(days.slice(-3), [
    { date: "2025-12-31", count: 2 },
    { date: "2026-01-01", count: 3 },
    { date: "2026-01-02", count: 0 },
  ]);
});

test("preserves authoritative unique counts, deduplicates recent problems and omits missing details", () => {
  const snapshot = normalizeLeetCode({ data: {
    matchedUser: {
      username: "amanpb06",
      submitStatsGlobal: { acSubmissionNum: [{ difficulty: "All", count: 3 }, { difficulty: "Easy", count: 2 }] },
      userCalendar: { submissionCalendar: "invalid" },
      languageProblemCount: [{ languageName: "C++", problemsSolved: 3 }, { languageName: "Python", problemsSolved: 2 }],
    },
    recentAcSubmissionList: [
      { title: "Example", titleSlug: "example", timestamp: "400" },
      { title: "Other", titleSlug: "other", timestamp: "300" },
      { title: "Example", titleSlug: "example", timestamp: "200" },
      { title: "Invalid", titleSlug: "../invalid", timestamp: "100" },
    ],
  } }, now);
  assert.equal(snapshot.total, 3);
  assert.equal(snapshot.breakdown[1].solved, null);
  assert.equal(snapshot.ranking, null);
  assert.equal(snapshot.calendar, null);
  assert.deepEqual(snapshot.recent.map(item => item.timestamp), [400, 300]);
});

test("rejects an incomplete upstream snapshot instead of caching false zeroes", () => {
  assert.throws(() => normalizeLeetCode({ data: { matchedUser: { username: "amanpb06" } } }));
});
