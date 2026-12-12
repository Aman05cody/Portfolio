import { unstable_cache } from "next/cache";
import { cache } from "react";
import { combineProjects, discoverProjects, GitHubSyncError } from "./github-discovery";
import { profile } from "./portfolio";

const loadSnapshot = unstable_cache(
  async (username: string) => discoverProjects(username, process.env.GITHUB_TOKEN?.trim() || undefined),
  ["portfolio-github-snapshot-v1"],
  { revalidate: 900 },
);

export const getProjects = cache(async () => {
  const username = process.env.GITHUB_USERNAME?.trim() || profile.githubUsername;
  try {
    return { projects: combineProjects(await loadSnapshot(username)), unavailable: false };
  } catch (error) {
    if (error instanceof GitHubSyncError) {
      console.warn("[portfolio] GitHub synchronization failed.", error.message, error.retryAfter ?? "");
    } else {
      console.warn("[portfolio] GitHub synchronization unavailable.");
    }
    return { projects: combineProjects([]), unavailable: true };
  }
});
