export interface Project {
  id: string;
  name: string;
  category: string;
  description: string;
  imageUrl: string;
  liveUrl: string;
  year: string;
  order: number;
  featured: boolean;
  alt: string;
}

export type ProjectInput = Omit<Project, "id">;

export interface Service {
  id: string;
  title: string;
  description: string;
  order: number;
}

export type ServiceInput = Omit<Service, "id">;

export interface SiteContent {
  heroKicker: string;
  heroTitle: string;
  heroMetaLeft: string;
  heroMetaRight: string;
  heroIndex: string;
  heroImageUrl: string;
  aboutEyebrow: string;
  aboutTitle: string;
  aboutText: string;
  aboutCtaLabel: string;
  socialTitle: string;
  socialText: string;
  portfolioTitle: string;
  portfolioText: string;
  servicesTitle: string;
  servicesText: string;
  testimonialsTitle: string;
  ctaEyebrow: string;
  ctaTitle: string;
  ctaText: string;
  ctaButtonLabel: string;
  ctaImageUrl: string;
  contactTitle: string;
  contactText: string;
  contactEmail: string;
  instagramUrl: string;
  footerTagline: string;
  footerLocation: string;
}
