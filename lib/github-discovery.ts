import { z } from "zod";
import { discovery, featuredProjects, type Project } from "./portfolio";

const repositoryName = /^[A-Za-z0-9_.-]{1,100}$/;
export const usernamePattern = /^(?!-)[A-Za-z0-9-]{1,39}(?<!-)$/;
const excludedKey = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");
const isExcluded = (name: string) => discovery.excludedRepositories.some(
  (excluded) => excludedKey(name) === excludedKey(excluded),
);

export function safeExternalUrl(value: string | null | undefined) {
  if (!value || /[\u0000-\u001f\u007f\\]/.test(value)) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password) return url.href;
  } catch {
    return undefined;
  }
}

const validSegment = (segment: string) =>
  Boolean(segment) && segment !== "." && segment !== ".." && /^[\p{L}\p{N}_. ()-]+$/u.test(segment);
const assetPath = z.string().max(400).refine((path) =>
  /\.(?:png|jpe?g|webp|avif|gif)$/i.test(path) && path.split("/").every(validSegment),
);
const text = (length: number) => z.string().trim().min(1).max(length);
const repoShape = z.object({
  name: z.string().regex(repositoryName).refine(validSegment),
  owner: z.object({ login: z.string().regex(usernamePattern) }),
  private: z.boolean(),
  archived: z.boolean(),
  disabled: z.boolean(),
  fork: z.boolean(),
  topics: z.array(z.string()),
  description: z.string().nullish(),
  html_url: z.string(),
  homepage: z.string().nullish(),
  language: z.string().nullish(),
  updated_at: z.string().datetime({ offset: true }),
  default_branch: z.string().min(1).max(255).refine((branch) =>
    branch.split("/").every((part) => part && part !== "." && part !== "..")),
});

const projectMetadata = z.object({
  title: text(100).optional(),
  category: text(70).optional(),
  description: text(600).optional(),
  technologies: z.array(text(48)).max(20).optional(),
  thumbnail: assetPath.optional(),
  screenshots: z.array(assetPath).max(10).optional(),
  featured: z.boolean().optional(),
  order: z.number().int().min(0).max(10000).optional(),
  liveUrl: z.string().max(2048).refine((url) => Boolean(safeExternalUrl(url))).nullable().optional(),
  caseStudy: z.object({
    problem: z.string().trim().max(2000).optional(),
    approach: z.string().trim().max(2000).optional(),
    features: z.array(text(280)).max(15).optional(),
    results: z.string().trim().max(2000).optional(),
    limitations: z.string().trim().max(2000).optional(),
  }).optional(),
});

type Repo = z.infer<typeof repoShape>;
type Requester = typeof fetch;
const api = "https://api.github.com";
const pageSize = 100;
const timeoutMs = 5000;
const maxRepositoryPages = 25;

export class GitHubSyncError extends Error {
  constructor(message: string, readonly retryAfter?: string) {
    super(message);
    this.name = "GitHubSyncError";
  }
}

function approvedRepoUrl(repo: Repo) {
  const expected = `https://github.com/${repo.owner.login}/${repo.name}`;
  const candidate = safeExternalUrl(repo.html_url);
  return candidate?.toLowerCase() === expected.toLowerCase() ? candidate : undefined;
}

function isEligible(repo: Repo, username: string) {
  return repo.owner.login.toLowerCase() === username.toLowerCase() &&
    !repo.private && !repo.archived && !repo.disabled &&
    (!repo.fork || discovery.allowForks) && !isExcluded(repo.name) &&
    repo.topics.includes(discovery.topic) && Boolean(approvedRepoUrl(repo));
}

function rawAsset(repo: Repo, path: string) {
  const segments = path.split("/").map(encodeURIComponent).join("/");
  const branch = repo.default_branch.split("/").map(encodeURIComponent).join("/");
  return `https://raw.githubusercontent.com/${repo.owner.login}/${repo.name}/refs/heads/${branch}/${segments}`;
}

function requestJson(fetcher: Requester, deadline: AbortSignal) {
  // Share requests only within a single synchronization run.
  const pending = new Map<string, Promise<unknown>>();
  return (path: string, accept: string, token?: string, allowMissing = false) => {
    const previous = pending.get(path);
    if (previous) return previous;
    const request = (async () => {
      let response: Response;
      try {
        response = await fetcher(api + path, {
          headers: {
            Accept: accept,
            "X-GitHub-Api-Version": "2022-11-28",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          cache: "no-store",
          redirect: "error",
          signal: AbortSignal.any([deadline, AbortSignal.timeout(timeoutMs)]),
        });
      } catch {
        throw new GitHubSyncError("The GitHub request failed or timed out.");
      }
      if (allowMissing && response.status === 404) return null;
      if (response.status === 429 ||
          (response.status === 403 &&
           (response.headers.get("x-ratelimit-remaining") === "0" || response.headers.has("retry-after")))) {
        throw new GitHubSyncError("GitHub rate limited the portfolio sync.",
          response.headers.get("retry-after") ?? response.headers.get("x-ratelimit-reset") ?? undefined);
      }
      if (!response.ok) throw new GitHubSyncError(`GitHub returned HTTP ${response.status}.`);
      if (allowMissing) {
        // Keep large or malformed optional metadata out of the snapshot.
        const reader = response.body?.getReader();
        if (!reader) return null;
        const decoder = new TextDecoder();
        let size = 0;
        let body = "";
        for (;;) {
          const chunk = await reader.read();
          if (chunk.done) break;
          size += chunk.value.byteLength;
          if (size > 32768) {
            await reader.cancel();
            return null;
          }
          body += decoder.decode(chunk.value, { stream: true });
        }
        try { return JSON.parse(body + decoder.decode()); } catch { return null; }
      }
      try { return await response.json(); } catch { throw new GitHubSyncError("GitHub returned invalid JSON."); }
    })();
    pending.set(path, request);
    return request;
  };
}

const repoKey = (name: string) => name.toLowerCase();
export function combineProjects(discovered: Project[]) {
  const projects = new Map(discovered.filter(p => !isExcluded(p.repository)).map(p => [repoKey(p.repository), p]));
  for (const project of featuredProjects) {
    if (isExcluded(project.repository)) continue;
    const automatic = projects.get(repoKey(project.repository));
    const matching = automatic?.repoUrl.toLowerCase() === project.repoUrl.toLowerCase() ? automatic : undefined;
    // The verified cards take precedence. Repository metadata can supply missing images.
    projects.set(repoKey(project.repository), {
      ...matching,
      ...project,
      image: project.image ?? matching?.image,
    });
  }
  return [...projects.values()].sort((a, b) =>
    (a.order ?? Infinity) - (b.order ?? Infinity) ||
    Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
    (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "") ||
    a.repoUrl.localeCompare(b.repoUrl, "en"),
  );
}

export async function discoverProjects(username: string, token?: string, fetcher: Requester = fetch): Promise<Project[]> {
  if (!usernamePattern.test(username)) throw new GitHubSyncError("The configured GitHub username is invalid.");
  const load = requestJson(fetcher, AbortSignal.timeout(14000));
  const eligible = new Map<string, Repo>();
  for (let page = 1; ; page++) {
    if (page > maxRepositoryPages) throw new GitHubSyncError("The repository listing exceeded the page limit.");
    const result = await load(
      `/users/${username}/repos?type=owner&sort=full_name&direction=asc&per_page=${pageSize}&page=${page}`,
      "application/vnd.github+json",
      token,
    );
    if (!Array.isArray(result)) throw new GitHubSyncError("GitHub returned an invalid repository list.");
    for (const item of result) {
      const parsed = repoShape.safeParse(item);
      if (!parsed.success) throw new GitHubSyncError("GitHub returned invalid repository metadata.");
      const key = repoKey(parsed.data.name);
      if (!eligible.has(key) && isEligible(parsed.data, username)) eligible.set(key, parsed.data);
    }
    if (result.length < pageSize) break;
  }

  const repositories = [...eligible.values()];
  const projects: Project[] = [];
  // Bound concurrent Contents API calls and request metadata only for eligible repositories.
  for (let offset = 0; offset < repositories.length; offset += 5) {
    const batch = await Promise.all(repositories.slice(offset, offset + 5).map(async (repo): Promise<Project> => {
      // Access this endpoint anonymously so a visibility change cannot expose a private file.
      const optional = await load(
        `/repos/${repo.owner.login}/${repo.name}/contents/portfolio.json?ref=${encodeURIComponent(repo.default_branch)}`,
        "application/vnd.github.raw+json", undefined, true,
      );
      const parsed = projectMetadata.safeParse(optional);
      const metadata = parsed.success ? parsed.data : undefined;
      const title = metadata?.title ?? repo.name;
      const cover = metadata?.thumbnail ?? metadata?.screenshots?.[0];
      const liveUrl = metadata?.liveUrl === null ? undefined : safeExternalUrl(metadata?.liveUrl ?? repo.homepage);
      return {
        repository: repo.name,
        repoUrl: approvedRepoUrl(repo)!,
        title,
        ...(metadata?.category && { category: metadata.category }),
        description: metadata?.description ?? repo.description ?? undefined,
        technologies: [...new Set(metadata?.technologies ?? (repo.language ? [repo.language] : []))],
        language: repo.language,
        updatedAt: repo.updated_at,
        topics: repo.topics,
        defaultBranch: repo.default_branch,
        order: metadata?.order,
        featured: metadata?.featured,
        caseStudy: metadata?.caseStudy,
        screenshots: metadata?.screenshots?.map((path) => rawAsset(repo, path)),
        image: cover ? { src: rawAsset(repo, cover), alt: `${title} application preview` } : undefined,
        link: liveUrl ? { url: liveUrl, label: "Live demo" } : undefined,
      };
    }));
    projects.push(...batch);
  }
  return projects;
}
