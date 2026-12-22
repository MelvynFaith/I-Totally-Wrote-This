import type { Project } from "../../shared/types.js";

const SITE = "https://itotallywrotethis.app";
// The names GitHub allows: an owner has letters, digits and inner hyphens; a repo also has dots and underscores.
const REPO = /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?\/(?!\.{1,2}$)[\w.-]{1,100}$/i;

export const challengeLink = (project: Project) =>
  project.sample ? SITE : `${SITE}/?repo=${project.owner}/${project.name}`;

export const challengeText = (project: Project) =>
  `${project.sample ? "Think you can beat me?" : "Think you know my code better than I do?"}\n${challengeLink(project)}`;

/** The owner/name in a challenge link, or null when there is none or it is not a possible GitHub repo. */
export function challengedRepo(search: string): string | null {
  const repo = new URLSearchParams(search).get("repo");
  return repo !== null && REPO.test(repo) ? repo : null;
}
