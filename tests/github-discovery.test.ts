import assert from "node:assert/strict";
import { test } from "node:test";
import { combineProjects, discoverProjects, GitHubSyncError, safeExternalUrl } from "../lib/github-discovery";

const owner = "Aman05cody";
const repo = (name: string, overrides = {}) => ({
  name, owner: { login: owner }, private: false, disabled: false, archived: false,
  fork: false, topics: ["portfolio"], description: `Description for ${name}`,
  homepage: null, language: "Python", html_url: `https://github.com/${owner}/${name}`,
  updated_at: "2026-01-01T00:00:00Z", default_branch: "release/v2", ...overrides,
});

function mockGitHub(
  pages: unknown[][],
  files: Record<string, unknown> = {},
) {
  const metadataRequests: string[] = [];
  const listingPages: number[] = [];
  const fetcher: typeof fetch = async (address, options) => {
    const url = new URL(String(address));
    assert.equal(url.origin, "https://api.github.com");
    assert.equal(options?.redirect, "error");
    assert.ok(options.signal instanceof AbortSignal);
    const headers = new Headers(options.headers);
    if (url.pathname.startsWith("/users/")) {
      assert.equal(headers.get("authorization"), "Bearer read-only");
      assert.equal(url.searchParams.get("type"), "owner");
      const page = Number(url.searchParams.get("page"));
      listingPages.push(page);
      return Response.json(pages[page - 1] ?? []);
    }
    assert.equal(headers.has("authorization"), false);
    assert.equal(url.searchParams.get("ref"), "release/v2");
    const name = url.pathname.split("/")[3];
    metadataRequests.push(name);
    return Object.hasOwn(files, name) ? Response.json(files[name]) : new Response(null, { status: 404 });
  };
  return { fetcher, metadataRequests, listingPages };
}

test("discovery paginates and requests metadata only for unique, public and eligible projects", async () => {
  const firstPage = [
    repo("AttendIQ"), repo("AttendIQ---Smart-Attendance-Focus-Tracker"), repo("AI-Text-Summarizer"),
    repo("private", { private: true }), repo("disabled", { disabled: true }),
    repo("archived", { archived: true }), repo("fork", { fork: true }),
    repo("SkyGuard-AI"), repo("SkyGuard"),
    repo("other-owner", { owner: { login: "other" } }), repo("no-topic", { topics: [] }),
    repo("another-host", { html_url: "https://example.com/another-host" }),
    ...Array.from({ length: 88 }, (_, index) => repo(`untagged-${index}`, { topics: [] })),
  ];
  const stub = mockGitHub([firstPage, [repo("new-tool"), repo("new-tool")]]);
  const projects = await discoverProjects(owner, "read-only", stub.fetcher);
  assert.deepEqual(stub.listingPages, [1, 2]);
  assert.deepEqual(stub.metadataRequests, ["new-tool"]);
  assert.equal(projects.length, 1);
  assert.equal(projects[0].repository, "new-tool");
  assert.equal(projects[0].image, undefined);
  assert.equal(projects[0].link, undefined);
  assert.deepEqual(combineProjects(await discoverProjects(owner, "read-only", mockGitHub([[]]).fetcher))
    .map(project => project.repository), ["RetailIQ", "RetainIQ", "RepSense---AI-Gym-Coach", "snapclass-AI-Attendance", "Expense-Budget-AI", "HomelyHub", "DocuMind"]);
});

test("metadata uses the default branch and verified featured projects keep precedence", async () => {
  const stub = mockGitHub([[
    repo("RepSense---AI-Gym-Coach"), repo("first"), repo("invalid", { homepage: "https://example.com/" }),
    repo("snapclass-AI-Attendance", { homepage: "https://example.com/snapclass-homepage" }),
  ]], {
    first: { title: "New Tool", order: 0, thumbnail: "shots/demo shot.png", liveUrl: null, technologies: ["Python", "Python"] },
    "RepSense---AI-Gym-Coach": { title: "Repository title", screenshots: ["shots/real.png"] },
    "snapclass-AI-Attendance": { liveUrl: "https://example.com/snapclass-metadata" },
    invalid: { title: "Invalid file", thumbnail: "../private.png", liveUrl: "javascript:alert(1)" },
  });
  const projects = combineProjects(await discoverProjects(owner, "read-only", stub.fetcher));
  assert.deepEqual(projects.map(project => project.repository), [
    "RetailIQ", "RetainIQ", "first", "RepSense---AI-Gym-Coach", "snapclass-AI-Attendance", "Expense-Budget-AI", "HomelyHub", "DocuMind", "invalid",
  ]);
  assert.equal(projects[2].image?.src, "https://raw.githubusercontent.com/Aman05cody/first/refs/heads/release/v2/shots/demo%20shot.png");
  assert.deepEqual(projects[2].technologies, ["Python"]);
  assert.equal(projects[2].link, undefined);
  assert.equal(projects[3].title, "RepSense");
  assert.equal(projects[3].image?.src, "/projects/repsense.webp");
  assert.deepEqual(projects[3].link, { url: "https://repsense-ai-gym-coach.netlify.app/", label: "Landing page" });
  assert.deepEqual(projects[4].link, { url: "https://snapclass-landing-cyan.vercel.app/", label: "Landing page" });
  assert.equal(projects[8].title, "invalid");
  assert.equal(projects[8].image, undefined);
  assert.equal(projects[8].link?.url, "https://example.com/");
});

test("a refreshed public listing drops repos that are no longer present", async () => {
  const found = await discoverProjects(owner, "read-only", mockGitHub([[repo("temporary")]]).fetcher);
  const refreshed = await discoverProjects(owner, "read-only", mockGitHub([[]]).fetcher);
  assert.ok(combineProjects(found).some(project => project.repository === "temporary"));
  assert.ok(combineProjects(refreshed).every(project => project.repository !== "temporary"));
});

test("invalid link schemes and URLs with credentials are ignored", () => {
  assert.equal(safeExternalUrl("https://username:secret@example.com"), undefined);
  assert.equal(safeExternalUrl("javascript:alert(1)"), undefined);
  assert.equal(safeExternalUrl("//example.com"), undefined);
  assert.equal(safeExternalUrl("https://example.com/"), "https://example.com/");
});

test("rate limits, service errors and network failures reject the sync snapshot", async () => {
  await assert.rejects(() => discoverProjects(owner, undefined, async () =>
    new Response(null, { status: 429, headers: { "Retry-After": "600" } })),
    error => error instanceof GitHubSyncError && error.retryAfter === "600");
  await assert.rejects(() => discoverProjects(owner, undefined, async () =>
    new Response(null, { status: 503 })), /HTTP 503/);
  await assert.rejects(() => discoverProjects(owner, undefined, async () => {
    throw new Error("Network details");
  }), /failed or timed out/);
});


test("RetailIQ verified featured card merges automatic discovery without duplication", async () => {
  const discovered = await discoverProjects(owner, "read-only", mockGitHub([[repo("RetailIQ")]]).fetcher);
  const matching = combineProjects(discovered).filter(project => project.repository === "RetailIQ");
  assert.equal(matching.length, 1);
  assert.equal(matching[0].link?.url, "https://retail-iq-smoky.vercel.app/");
  assert.equal(matching[0].analyticsLink?.url, "https://retailiq-web-five.vercel.app/");
  assert.ok(matching[0].evidenceLinks?.some(link => link.label.includes("local test")));
});
