import { notFound } from "next/navigation";
import { Sections } from "@/components/Sections";
import { getProjectBySlug, getPublishedProjects, getSiteSettings, resolveLink } from "@/lib/content";

// A deep link such as /magpie renders the same screen as the home page with
// that section already expanded.
export async function generateStaticParams() {
  const projects = await getPublishedProjects();
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const [project, settings] = await Promise.all([getProjectBySlug(slug), getSiteSettings()]);
  return { title: project ? `${project.title} · ${settings.site_title}` : settings.site_title };
}

export default async function ProjectPage({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const [projects, settings] = await Promise.all([getPublishedProjects(), getSiteSettings()]);
  if (!projects.some((p) => p.slug === slug)) notFound();
  const sections = projects.map((p) => ({ ...p, href: resolveLink(p.link_url, settings) }));
  return <Sections projects={sections} initialSlug={slug} />;
}
