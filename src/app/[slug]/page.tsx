import Link from "next/link";
import { notFound } from "next/navigation";
import { getProjectBySlug, getPublishedProjects, getSiteSettings, resolveLink } from "@/lib/content";

export async function generateStaticParams() {
  const projects = await getPublishedProjects();
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  const settings = await getSiteSettings();
  return { title: project ? `${project.title} · ${settings.site_title}` : settings.site_title };
}

export default async function ProjectPage({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const [project, settings] = await Promise.all([getProjectBySlug(slug), getSiteSettings()]);
  if (!project) notFound();

  const href = resolveLink(project.link_url, settings);
  const external = href !== null && !href.startsWith("/");

  return (
    <main className="min-h-screen" style={{ backgroundColor: project.bg_color }}>
      <div className="relative mx-auto min-h-screen max-w-[1440px]">
        <h1
          className="font-slab absolute left-[4.44vw] top-[23.4vh] -translate-y-1/2 whitespace-nowrap leading-none min-[1440px]:left-[64px]"
          style={{ color: project.accent_color, fontSize: "var(--title-size)" }}
        >
          <Link href="/" className="hover:opacity-80" aria-label="Back to home">
            {project.title}
          </Link>
        </h1>
        <div
          className="font-condensed absolute left-[24.1vw] top-[35vh] leading-[1.25] min-[1440px]:left-[347px]"
          style={{ fontSize: "var(--body-size)" }}
        >
          {project.lines.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
          {project.link_label && (
            <p style={{ color: project.accent_color }}>
              {href ? (
                <a
                  href={href}
                  className="hover:underline"
                  target={external ? "_blank" : undefined}
                  rel={external ? "noreferrer" : undefined}
                >
                  {project.link_label}
                </a>
              ) : (
                <span>{project.link_label}</span>
              )}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
