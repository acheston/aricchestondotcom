import { Sections } from "@/components/Sections";
import { getPublishedProjects, getSiteSettings, resolveLink } from "@/lib/content";

export default async function HomePage() {
  const [projects, settings] = await Promise.all([getPublishedProjects(), getSiteSettings()]);
  const sections = projects.map((p) => ({ ...p, href: resolveLink(p.link_url, settings) }));
  return <Sections projects={sections} />;
}
