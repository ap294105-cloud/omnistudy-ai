import SectionTitle from '../components/ui/SectionTitle';
import ProjectCard from '../components/ui/ProjectCard';
import { siteConfig } from '../config/site';

export default function Projects() {
  return (
    <section id="projects" className="projects">
      <div className="projects__container">
        <SectionTitle title="My Projects" subtitle="What I've Built" />
        <div className="projects__grid">
          {siteConfig.projects.map((project, i) => (
            <ProjectCard key={project.title} project={project} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
