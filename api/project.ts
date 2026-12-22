import { hasKeyLikeValue, isReadable, pickFiles } from "../shared/pick.js";
import type { ProjectResponse, SourceFile } from "../shared/types.js";
import { parseRepoUrl, readFile, readRepo } from "./_github.js";
import { ApiFailure, handle } from "./_http.js";

export async function POST(request: Request): Promise<Response> {
  return handle("project", request, 2_000, async (body): Promise<ProjectResponse> => {
    const link = parseRepoUrl(body.url);
    if (!link) throw new ApiFailure("bad_url");
    const signal = AbortSignal.timeout(13_000);
    const { owner, name, commit, blobs } = await readRepo(link.owner, link.repo, signal);
    const read = (path: string) => readFile(owner, name, commit, path, signal);

    const readmeBlob = blobs.find((blob) => /^readme(\.(md|markdown|txt|rst))?$/i.test(blob.path));
    const [readme, ...files] = await Promise.all([
      readmeBlob ? read(readmeBlob.path) : null,
      ...pickFiles(blobs).map(async ({ path }): Promise<SourceFile> => ({ path, text: await read(path) })),
    ]);
    const safe = files.filter((file) => !hasKeyLikeValue(file.text));
    if (safe.length === 0) throw new ApiFailure("no_code");
    return {
      project: { owner, name, commit, sample: false },
      fileNames: blobs.filter(isReadable).slice(0, 200).map((blob) => blob.path),
      files: safe,
      readme: readme === null || hasKeyLikeValue(readme) ? null : readme.slice(0, 6_000),
    };
  });
}
