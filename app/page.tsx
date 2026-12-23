import { connection } from "next/server";
import { ArrowDown, ArrowUp, ArrowUpRight, Download, Mail, MapPin } from "lucide-react";
import { GitHubIcon, LinkedInIcon } from "./icons";
import { CopyEmail, Effects, Navigation, TypeRole } from "./interactive";
import { Skills } from "./skills";
import { LeetCodeDashboard } from "./leetcode-dashboard";
import { ProjectArt } from "./visuals";
import { DataHero } from "./data-hero";
import { AssetImage } from "./asset-image";
import { Credentials } from "./credentials";
import { ContactForm } from "./contact-form";
import { getProjects } from "../lib/github-projects";
import { jsonLd, projectMetadata } from "../lib/site-metadata";
import { education, profile, schoolEducation } from "../lib/portfolio";

const { linkedin, github } = profile;
const email = `mailto:${profile.email}`;
const footerNav = ["About", "Skills", "Projects", "Education", "Credentials", "Contact"];
export default async function Home() {
  // Cache the GitHub snapshot independently from the page response.
  await connection();
  const { projects, unavailable } = await getProjects();
  const portraitFallback = <div className="identity-art" aria-hidden="true">Aman<span>.</span></div>;

  return <>
    <a className="skip" href="#main">Skip to content</a>
    <Navigation/>
    <main id="main" tabIndex={-1}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(projectMetadata(projects)) }} />
      <section className="hero" tabIndex={-1} id="home" aria-label="Introduction">
        <div className="container">
          <div className="hero-main">
            <p className="locator"><MapPin size={14}/> {profile.location}</p>
            <h1 aria-label={profile.name}>
                <span className="headline-line"><span>Aman</span></span>
                <span className="headline-line headline-accent"><span>Prasad Bari<span className="period">.</span></span></span>
            </h1>
            <div className="intro">
              <TypeRole/>
              <p className="hero-statement">Transforming data into intelligence.</p>
              <p className="hero-description">I’m a computer science undergraduate exploring AI, machine learning, data science, and analytics through practical Python applications.</p>
              <div className="actions">
                <a className="button primary" href="#projects" data-interaction="magnet">View projects <ArrowDown size={17}/></a>
                {profile.resumePath && <a className="button secondary" href={profile.resumePath} download="Aman_Prasad_Bari_Resume_Nophone.pdf" data-interaction="magnet">Download résumé <Download size={17}/></a>}
              </div>
            </div>
            <DataHero/>
          </div>
          <div className="hero-foot">
            <a className="index-link" href="#projects"><b>{String(projects.length).padStart(2, "0")}</b> Selected projects <ArrowDown size={14}/></a>
            <div className="socials">
              <a className="icon-button" href={github} aria-label="GitHub profile" target="_blank" rel="noopener noreferrer"><GitHubIcon/></a>
              <a className="icon-button" href={linkedin} aria-label="LinkedIn profile" target="_blank" rel="noopener noreferrer"><LinkedInIcon/></a>
              <a className="icon-button" href={email} aria-label="Email Aman"><Mail size={17}/></a>
            </div>
          </div>
        </div>
      </section>

      <section tabIndex={-1} id="about" className="section about">
        <div className="container about-layout">
          <div className="portrait-wrap reveal" data-interaction="portrait">
            {profile.portrait ? <AssetImage key={profile.portrait.src} asset={profile.portrait} portrait>{portraitFallback}</AssetImage> : portraitFallback}
          </div>
          <div className="about-text reveal">
            <h2>About me<span>.</span></h2>
            <p className="lead">I’m a B.Tech Computer Science &amp; Engineering (IoT) student at {education.college} in Kolkata.</p>
            <p>I build Python applications that apply AI, machine learning, and data science to real-world problems.</p>
            <p>I’m working toward becoming an AI software engineer and learning by building.</p>
          </div>
        </div>
      </section>

      <section tabIndex={-1} id="skills" className="section band">
        <div className="container reveal"><Skills/></div>
      </section>

      <LeetCodeDashboard/>

      <section tabIndex={-1} id="projects" className="section">
        <div className="container">
          <h2 className="reveal">Selected projects<span>.</span></h2>
          {unavailable && <p className="sync-note" role="status">GitHub discovery is temporarily unavailable. Featured projects are shown below.</p>}
          <div className="projects-grid">{projects.map((project, index) => {
            const art = <ProjectArt kind={project.art}/>;
            return <article className="project reveal" key={project.repoUrl}
              style={{ transitionDelay: index % 2 ? "80ms" : undefined }}>
              <div className="project-visual">
                <div className="project-media" data-interaction="project">
                  {project.image ? <AssetImage key={project.image.src} asset={project.image}>{art}</AssetImage> : art}
                </div>
              </div>
              <div className="project-content">
                <div className="project-index">
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  {project.category && <p>{project.category}</p>}
                </div>
                <h3>{project.title}</h3>
                {project.description && <p className="project-desc">{project.description}</p>}
                {project.technologies.length > 0 && <ul className="tags" aria-label="Technologies">
                  {project.technologies.map(tag => <li key={tag}>{tag}</li>)}
                </ul>}
                <div className="project-links">
                  <a href={project.repoUrl} aria-label={project.title + " on GitHub"} target="_blank" rel="noopener noreferrer"><GitHubIcon/> GitHub</a>
                  {project.link && <a href={project.link.url} aria-label={project.link.label + " for " + project.title} target="_blank" rel="noopener noreferrer">{project.link.label} <ArrowUpRight/></a>}
                  {project.analyticsLink && <a href={project.analyticsLink.url} target="_blank" rel="noopener noreferrer">{project.analyticsLink.label} <ArrowUpRight/></a>}
                  {project.evidenceLinks?.map(link => <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer">{link.label} <ArrowUpRight/></a>)}
                </div>
              </div>
            </article>;
          })}</div>
        </div>
      </section>

      <section tabIndex={-1} id="education" className="section band">
        <div className="container reveal">
          <h2>Education<span>.</span></h2>
          <article className="education">
            <div className="education-year">{education.years}</div>
            <div>
              <h3>{education.college}</h3>
              <p className="degree">{education.degree}</p>
              <p>{education.university} <span aria-hidden="true">·</span> {profile.location}</p>
              {education.cgpa && <p className="grade">{education.cgpa} <small>CGPA</small></p>}
            </div>
          </article>
          <div className="school-education">
            {schoolEducation.map(({ level, school, qualification, year, score }) => <article key={level}>
              <div>
                <h3>{level}</h3>
                <p className="school-name">{school}</p>
                <p>{qualification} <span aria-hidden="true">·</span> <time dateTime={year}>{year}</time></p>
              </div>
              <p className="school-score">{score}</p>
            </article>)}
          </div>
        </div>
      </section>

      <Credentials/>

      <section tabIndex={-1} id="contact" className="section contact">
        <div className="container contact-layout reveal">
          <div><h2>Let’s build something <em>intelligent.</em></h2>
            <p className="availability">{profile.availability}</p>
          <div className="contact-links">
            <a href={email} data-interaction="magnet"><Mail size={18}/>Send me an email</a>
            <CopyEmail/>
            <a href={github} target="_blank" rel="noopener noreferrer"><GitHubIcon/>GitHub</a>
            <a href={linkedin} target="_blank" rel="noopener noreferrer"><LinkedInIcon/>LinkedIn</a>
            <p className="public-email">{profile.email}</p>
          </div></div>
          <ContactForm/>
        </div>
      </section>
    </main>
    <footer>
      <div className="container">
        <div className="footer-inner">
          <div><a className="foot-brand" href="#home">{profile.name}</a><p>{profile.roles[0]} · {profile.roles[1]}</p></div>
          <nav aria-label="Footer navigation">{footerNav.map(label => <a key={label} href={"#" + label.toLowerCase()}>{label}</a>)}</nav>
          <div className="footer-socials">
            <a href={github} aria-label="GitHub profile" target="_blank" rel="noopener noreferrer"><GitHubIcon/></a>
            <a href={linkedin} aria-label="LinkedIn profile" target="_blank" rel="noopener noreferrer"><LinkedInIcon/></a>
            <a href={email} aria-label="Email Aman"><Mail size={18}/></a>
          </div>
        </div>
        <div className="footer-signature" aria-hidden="true">AMAN<span>.</span></div>
        <div className="footer-end">
          <p>© {new Date().getFullYear()} · Designed &amp; built by {profile.name}</p>
          <a className="back-top" href="#home">Back to top <ArrowUp size={15}/></a>
        </div>
      </div>
    </footer>
    <Effects/>
  </>;
}
