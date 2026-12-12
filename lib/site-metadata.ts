import type { Project } from "./portfolio";

const currentSite = "https://aman-prasad-bari.spectaculardelta4.chatgpt.site";
export const title = "Aman Prasad Bari — AI/ML Enthusiast & CSE Undergraduate";
export const description = "Portfolio of Aman Prasad Bari, a Computer Science (IoT) undergraduate focused on Artificial Intelligence, Machine Learning, and intelligent systems.";
export const previewDeployment = process.env.VERCEL_ENV === "preview";

function httpsOrigin(value: string | undefined) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password) return url.origin;
  } catch {
    return undefined;
  }
}
export const siteOrigin = httpsOrigin(process.env.NEXT_PUBLIC_SITE_URL) ??
  httpsOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ??
  currentSite;

export const shareImage = {
  url: "/data-workflow-dark.webp",
  width: 1500,
  height: 770,
  alt: "From raw observations to clustered insights, illustrated across four stages",
};

export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");

export function projectMetadata(projects: Project[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Selected projects",
    itemListElement: projects.map((project, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "SoftwareSourceCode",
        name: project.title,
        description: project.description,
        codeRepository: project.repoUrl,
        programmingLanguage: project.language ?? undefined,
        image: project.image ? new URL(project.image.src, siteOrigin).href : undefined,
        url: project.repoUrl,
      },
    })),
  };
}
