import { Tile, EmptyTile } from "@/components/Tile";
import { getPublishedProjects } from "@/lib/content";

export default async function HomePage() {
  const projects = await getPublishedProjects();

  // The Figma grid is 3 columns by 2 rows. Blank cells take the color of the
  // tile above them so the columns read as solid bands, as in the design.
  const columns = 3;
  const rows = Math.max(2, Math.ceil(projects.length / columns));
  const cells = rows * columns;
  const fillers = Array.from({ length: cells - projects.length }, (_, i) => {
    const index = projects.length + i;
    const above = projects[index - columns] ?? projects[index % columns];
    return above?.bg_color ?? "#ffec99";
  });

  return (
    <main
      className="grid min-h-screen grid-cols-1 md:grid-cols-3"
      style={{ gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}
    >
      {projects.map((project) => (
        <Tile key={project.id} project={project} />
      ))}
      {fillers.map((color, i) => (
        <EmptyTile key={`empty-${i}`} color={color} />
      ))}
    </main>
  );
}
