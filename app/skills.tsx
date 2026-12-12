"use client";

import { useState } from "react";
import { Binary, Blocks, BrainCircuit, Braces, CodeXml, Database, Globe, ScanFace, Wrench } from "lucide-react";

const skills = [
  { name: "Programming", list: "Python · C++ · Java", icon: CodeXml, group: "Engineering" },
  { name: "Machine learning", list: "NumPy · pandas · scikit-learn", icon: Binary, group: "AI / ML" },
  { name: "Deep learning · Exploring", list: "PyTorch", icon: BrainCircuit, group: "AI / ML" },
  { name: "Computer vision", list: "OpenCV · MediaPipe · dlib", icon: ScanFace, group: "AI / ML" },
  { name: "AI/ML applications", list: "Streamlit · FastAPI · Groq API", icon: Blocks, group: "AI / ML" },
  { name: "Databases", list: "SQLite · MongoDB", icon: Database, group: "Engineering" },
  { name: "Tools", list: "Git · GitHub · VS Code", icon: Wrench, group: "Engineering" },
  { name: "Core concepts", list: "Data Structures & Algorithms · OOP · DBMS", icon: Braces, group: "Engineering" },
  { name: "Web development · Previous work", list: "HTML · CSS · JavaScript · React", icon: Globe, group: "Engineering" },
];
const skillGroups = ["AI / ML", "Engineering"];
const filters = ["All", ...skillGroups];
const nodes = [
  { name: "Python", filter: "Engineering", icon: CodeXml, position: "orbit-python" },
  { name: "PyTorch", filter: "AI / ML", icon: BrainCircuit, position: "orbit-pytorch" },
  { name: "OpenCV", filter: "AI / ML", icon: ScanFace, position: "orbit-opencv" },
  { name: "Git", filter: "Engineering", icon: Wrench, position: "orbit-git" },
];

export function Skills() {
  const [group, setGroup] = useState("All");

  return <>
    <div className="section-heading">
      <h2>Technical skills<span>.</span></h2>
      <div className="filters" aria-label="Filter skill groups">
        {filters.map(label => <button key={label} aria-pressed={label === group}
          onClick={() => setGroup(label)}>{label}</button>)}
      </div>
    </div>
    <div className="skills-layout">
      <div className="skill-orbit" role="group" aria-label="Explore skill groups">
        <span className="orbit-ring orbit-one" aria-hidden="true"/>
        <span className="orbit-ring orbit-two" aria-hidden="true"/>
        <span className="orbit-ring orbit-three" aria-hidden="true"/>
        <div className="orbit-core" aria-hidden="true"><Braces size={26}/></div>
        {nodes.map(({ name, filter, icon: Icon, position }) => <button type="button" className={position}
          key={name} onClick={() => setGroup(filter)} aria-label={`${name}, show ${filter} skills`}>
          <Icon size={15} aria-hidden="true"/>{name}
        </button>)}
      </div>
      <div className="skills-grid" aria-live="polite">
        {skillGroups.filter(label => group === "All" || label === group).map(label =>
          <div className="skill-group" key={label}>
            <h3>{label}</h3>
            {skills.filter(skill => skill.group === label).map(({ name, list, icon: Icon }) =>
              <article key={name} className="skill">
                <div className="skill-title"><Icon size={16} aria-hidden="true"/><h4>{name}</h4></div>
                <p>{list}</p>
              </article>
            )}
          </div>
        )}
      </div>
    </div>
  </>;
}
