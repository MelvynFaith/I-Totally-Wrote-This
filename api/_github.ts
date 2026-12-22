import { ApiFailure } from "./_http.js";
import type { TreeFile } from "../shared/pick.js";

export function parseRepoUrl(url: unknown): { owner: string; repo: string } | null {
  if (typeof url !== "string") return null;
  const match = /^(?:https?:\/\/)?(?:www\.)?github\.com\/([a-z\d][a-z\d-]{0,38})\/([\w.-]{1,100})(?:[/?#].*)?$/i.exec(
    url.trim(),
  );
  const owner = match?.[1];
  const repo = match?.[2]?.replace(/\.git$/i, "");
  return owner && repo && repo !== "." && repo !== ".." ? { owner, repo } : null;
}

async function get(path: string, accept: string, signal: AbortSignal): Promise<Response> {
  const headers: Record<string, string> = { accept, "user-agent": "i-totally-wrote-this" };
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const reply = await fetch(`https://api.github.com/repos/${path}`, { headers, signal });
  if (reply.status === 404 || reply.status === 451) throw new ApiFailure("not_found");
  if (reply.status === 409) throw new ApiFailure("no_code"); // GitHub's answer for an empty repo
  if (!reply.ok) throw new ApiFailure("busy");
  return reply;
}

const JSON_TYPE = "application/vnd.github+json";

export async function readRepo(owner: string, repo: string, signal: AbortSignal) {
  const base = `${owner}/${repo}`;
  const [details, head]: any[] = await Promise.all([
    get(base, JSON_TYPE, signal).then((r) => r.json()),
    get(`${base}/commits/HEAD`, JSON_TYPE, signal).then((r) => r.json()),
  ]);
  if (details.private) throw new ApiFailure("not_found");
  const tree: any = await (
    await get(`${base}/git/trees/${head.commit.tree.sha}?recursive=1`, JSON_TYPE, signal)
  ).json();
  // 120000 is a symbolic link, whose content is only a path.
  const blobs: TreeFile[] = tree.tree.filter((entry: any) => entry.type === "blob" && entry.mode !== "120000");
  return { owner: details.owner.login as string, name: details.name as string, commit: head.sha as string, blobs };
}

/** File contents come from GitHub's raw host, so they cost no API requests. Public files need no token. */
export async function readFile(owner: string, repo: string, commit: string, path: string, signal: AbortSignal) {
  const safePath = path.split("/").map(encodeURIComponent).join("/");
  const reply = await fetch(`https://raw.githubusercontent.com/${owner}/${repo}/${commit}/${safePath}`, { signal });
  if (!reply.ok) throw new ApiFailure("busy");
  return reply.text();
}
