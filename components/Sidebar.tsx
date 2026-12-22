import { profile } from "@/data/content";
import ThemeToggle from "./ThemeToggle";
import CopyEmail from "./CopyEmail";
import WorldLink from "./WorldLink";

export default function Sidebar() {
  return (
    <aside className="side">
      <img className="avatar" src={profile.photo} alt={profile.name} />
      <h1>{profile.name}</h1>
      <p className="muted">{profile.school}</p>
      <p className="muted">{profile.college}</p>
      <p className="muted">{profile.major}</p>
      <CopyEmail email={profile.email} />
      <CopyEmail email={profile.email_personal} />
      <ul className="links">
        <li><a href={profile.github} target="_blank" rel="noreferrer">GitHub</a></li>
        <li><a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></li>
        <li><a href={profile.cv} target="_blank" rel="noreferrer">CV</a></li>
        <li className="life-entry"><WorldLink href="/life" to="life" className="life-link">Life ↗</WorldLink></li>
      </ul>
      <ThemeToggle />
    </aside>
  );
}
