import { DEFAULT_PROJECTS, DEFAULT_SERVICES, DEFAULT_SITE_CONTENT } from "@/lib/defaults";
import type { Project, Service, SiteContent } from "@/types/firebase";

interface FirestoreValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
}

interface FirestoreDocument {
  name?: string;
  fields?: Record<string, FirestoreValue>;
}

interface FirestoreListResponse {
  documents?: FirestoreDocument[];
}

function getProjectId(): string | null {
  const id = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  return id ? id : null;
}

function docIdFromName(name?: string): string {
  if (!name) return "";
  const parts = name.split("/");
  return parts[parts.length - 1] ?? "";
}

function readStr(fields: Record<string, FirestoreValue>, key: string, fallback = ""): string {
  const v = fields[key]?.stringValue;
  return typeof v === "string" ? v : fallback;
}

function readNum(fields: Record<string, FirestoreValue>, key: string, fallback = 0): number {
  const f = fields[key];
  if (!f) return fallback;
  if (typeof f.doubleValue === "number") return f.doubleValue;
  if (typeof f.integerValue === "string") {
    const n = Number(f.integerValue);
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
}

function readBool(fields: Record<string, FirestoreValue>, key: string, fallback = false): boolean {
  const v = fields[key]?.booleanValue;
  return typeof v === "boolean" ? v : fallback;
}

async function fetchFirestoreJson<T>(path: string): Promise<T | null> {
  const projectId = getProjectId();
  if (!projectId) return null;

  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/${path}`;
  const isStaticExport = process.env.GITHUB_PAGES === "true";

  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(4000),
      ...(isStaticExport ? {} : { next: { revalidate: 60 } }),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function getProjects(): Promise<Project[]> {
  const data = await fetchFirestoreJson<FirestoreListResponse>("projects?pageSize=50");
  if (!data?.documents?.length) return DEFAULT_PROJECTS;

  const parsed: Project[] = [];
  for (const doc of data.documents) {
    const f = doc.fields;
    if (!f) continue;
    const name = readStr(f, "name").trim();
    const imageUrl = readStr(f, "imageUrl").trim();
    if (!name || !imageUrl) continue;

    parsed.push({
      id: docIdFromName(doc.name) || String(parsed.length + 1),
      name,
      category: readStr(f, "category"),
      description: readStr(f, "description"),
      imageUrl,
      liveUrl: readStr(f, "liveUrl"),
      year: readStr(f, "year"),
      order: readNum(f, "order", parsed.length + 1),
      featured: readBool(f, "featured", true),
      alt: readStr(f, "alt", name),
    });
  }

  if (!parsed.length) return DEFAULT_PROJECTS;
  parsed.sort((a, b) => a.order - b.order);
  const featured = parsed.filter((p) => p.featured);
  return featured.length > 0 ? featured : parsed;
}

export async function getServices(): Promise<Service[]> {
  const data = await fetchFirestoreJson<FirestoreListResponse>("services?pageSize=50");
  if (!data?.documents?.length) return DEFAULT_SERVICES;

  const parsed: Service[] = [];
  for (const doc of data.documents) {
    const f = doc.fields;
    if (!f) continue;
    const title = readStr(f, "title").trim();
    if (!title) continue;

    parsed.push({
      id: docIdFromName(doc.name) || String(parsed.length + 1),
      title,
      description: readStr(f, "description"),
      order: readNum(f, "order", parsed.length + 1),
    });
  }

  if (!parsed.length) return DEFAULT_SERVICES;
  parsed.sort((a, b) => a.order - b.order);
  return parsed;
}

export async function getSiteContent(): Promise<SiteContent> {
  const doc = await fetchFirestoreJson<FirestoreDocument>("content/main");
  const f = doc?.fields;
  if (!f) return DEFAULT_SITE_CONTENT;

  return {
    heroKicker: readStr(f, "heroKicker", DEFAULT_SITE_CONTENT.heroKicker),
    heroTitle: readStr(f, "heroTitle", DEFAULT_SITE_CONTENT.heroTitle),
    heroMetaLeft: readStr(f, "heroMetaLeft", DEFAULT_SITE_CONTENT.heroMetaLeft),
    heroMetaRight: readStr(f, "heroMetaRight", DEFAULT_SITE_CONTENT.heroMetaRight),
    heroIndex: readStr(f, "heroIndex", DEFAULT_SITE_CONTENT.heroIndex),
    heroImageUrl: readStr(f, "heroImageUrl", DEFAULT_SITE_CONTENT.heroImageUrl) || DEFAULT_SITE_CONTENT.heroImageUrl,
    aboutEyebrow: readStr(f, "aboutEyebrow", DEFAULT_SITE_CONTENT.aboutEyebrow),
    aboutTitle: readStr(f, "aboutTitle", DEFAULT_SITE_CONTENT.aboutTitle),
    aboutText: readStr(f, "aboutText", DEFAULT_SITE_CONTENT.aboutText),
    aboutCtaLabel: readStr(f, "aboutCtaLabel", DEFAULT_SITE_CONTENT.aboutCtaLabel),
    socialTitle: readStr(f, "socialTitle", DEFAULT_SITE_CONTENT.socialTitle),
    socialText: readStr(f, "socialText", DEFAULT_SITE_CONTENT.socialText),
    portfolioTitle: readStr(f, "portfolioTitle", DEFAULT_SITE_CONTENT.portfolioTitle),
    portfolioText: readStr(f, "portfolioText", DEFAULT_SITE_CONTENT.portfolioText),
    servicesTitle: readStr(f, "servicesTitle", DEFAULT_SITE_CONTENT.servicesTitle),
    servicesText: readStr(f, "servicesText", DEFAULT_SITE_CONTENT.servicesText),
    testimonialsTitle: readStr(f, "testimonialsTitle", DEFAULT_SITE_CONTENT.testimonialsTitle),
    ctaEyebrow: readStr(f, "ctaEyebrow", DEFAULT_SITE_CONTENT.ctaEyebrow),
    ctaTitle: readStr(f, "ctaTitle", DEFAULT_SITE_CONTENT.ctaTitle),
    ctaText: readStr(f, "ctaText", DEFAULT_SITE_CONTENT.ctaText),
    ctaButtonLabel: readStr(f, "ctaButtonLabel", DEFAULT_SITE_CONTENT.ctaButtonLabel),
    ctaImageUrl: readStr(f, "ctaImageUrl", DEFAULT_SITE_CONTENT.ctaImageUrl) || DEFAULT_SITE_CONTENT.ctaImageUrl,
    contactTitle: readStr(f, "contactTitle", DEFAULT_SITE_CONTENT.contactTitle),
    contactText: readStr(f, "contactText", DEFAULT_SITE_CONTENT.contactText),
    contactEmail: readStr(f, "contactEmail", DEFAULT_SITE_CONTENT.contactEmail),
    instagramUrl: readStr(f, "instagramUrl", DEFAULT_SITE_CONTENT.instagramUrl),
    footerTagline: readStr(f, "footerTagline", DEFAULT_SITE_CONTENT.footerTagline),
    footerLocation: readStr(f, "footerLocation", DEFAULT_SITE_CONTENT.footerLocation),
  };
}

export async function getPublicSiteData(): Promise<{
  projects: Project[];
  services: Service[];
  content: SiteContent;
}> {
  const [projects, services, content] = await Promise.all([
    getProjects(),
    getServices(),
    getSiteContent(),
  ]);
  return { projects, services, content };
}
