import assert from "node:assert/strict";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { themeScript } from "../lib/theme-script";
import { jsonLd, projectMetadata } from "../lib/site-metadata";
import { featuredProjects } from "../lib/portfolio";

test("theme boot honors the stored preference and handles a reset in another tab", () => {
  const dataset: Record<string, string> = {};
  let value: string | null = "light";
  let update: ((event: { key: string | null }) => void) | undefined;
  runInNewContext(themeScript, {
    document: { documentElement: { dataset } },
    localStorage: { getItem: () => value },
    window: { addEventListener: (_name: string, callback: typeof update) => { update = callback; } },
  });
  assert.equal(dataset.theme, "light");
  value = "dark";
  update?.({ key: "portfolio-theme" });
  assert.equal(dataset.theme, "dark");
  value = null;
  update?.({ key: null });
  assert.equal(dataset.theme, undefined);
});

test("project JSON-LD escapes script delimiters and uses the verified repositories", () => {
  assert.ok(!jsonLd({ description: "</script>" }).includes("</script>"));
  const { itemListElement } = projectMetadata(featuredProjects);
  assert.deepEqual(itemListElement.map(entry => entry.item.codeRepository), featuredProjects.map(project => project.repoUrl));
  assert.ok(itemListElement.every(entry => entry.item.image?.startsWith("https://")));
});
