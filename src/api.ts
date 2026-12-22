import type {
  ApiErrorCode,
  CardsResponse,
  JudgeRequest,
  JudgeResponse,
  ProjectResponse,
  Reading,
} from "../shared/types.js";
import { ERROR_LINES } from "../shared/lines.js";

export class ApiFailure extends Error {
  constructor(readonly code: ApiErrorCode) {
    super(code);
  }
}

async function post<T>(name: string, body: unknown, timeoutMs: number): Promise<T> {
  let reply: Response;
  try {
    reply = await fetch(`/api/${name}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new ApiFailure("busy");
  }
  const data = await reply.json().catch(() => null);
  // Vercel can answer in our place, for example with its own rate limit reply.
  // A slow request answers 200 before it knows the outcome, so the error field counts too.
  if (!reply.ok || data === null || data.error) throw new ApiFailure(Object.hasOwn(ERROR_LINES, data?.error) ? data.error : "busy");
  return data as T;
}

export const fetchProject = (url: string) => post<ProjectResponse>("project", { url }, 15_000);

export const fetchCards = ({ project, files, readme }: ProjectResponse) =>
  post<CardsResponse>("cards", { project, files, readme }, 65_000);

/** null means "use the three choices": the AI failed, was slow, or failed our checks. */
export async function judge(request: JudgeRequest): Promise<Reading | null> {
  try {
    return (await post<JudgeResponse>("judge", request, 6_000)).reading;
  } catch {
    return null;
  }
}
