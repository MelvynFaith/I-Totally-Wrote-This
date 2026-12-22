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

async function post<T>(name: string, body: unknown, timeoutMs: number, silenceMs?: number): Promise<T> {
  const limit = AbortSignal.timeout(timeoutMs);
  const send = (signal: AbortSignal) =>
    fetch(`/api/${name}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  let reply: Response;
  try {
    reply = await (silenceMs ? heard((stop) => send(AbortSignal.any([limit, stop])), silenceMs) : send(limit));
  } catch (error) {
    throw error instanceof Silent ? error : new ApiFailure("busy");
  }
  const data = await reply.json().catch(() => null);
  // Vercel can answer in our place, for example with its own rate limit reply.
  // A slow request answers 200 before it knows the outcome, so the error field counts too.
  if (!reply.ok || data === null || data.error) throw new ApiFailure(Object.hasOwn(ERROR_LINES, data?.error) ? data.error : "busy");
  return data as T;
}

export const fetchProject = (url: string) => post<ProjectResponse>("project", { url }, 15_000);

/** The server sends something every 3 seconds while it works, so this much silence means the line is dead. */
const SILENCE_MS = 12_000;

class Silent extends Error {}

/** Reads the whole reply, giving up as soon as the line goes silent. */
async function heard(start: (signal: AbortSignal) => Promise<Response>, silenceMs: number): Promise<Response> {
  const stop = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let silent = false;
  const listen = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      silent = true;
      stop.abort();
    }, silenceMs);
  };
  listen();
  try {
    const reply = await start(stop.signal);
    const reader = reply.body!.getReader();
    const parts: BlobPart[] = [];
    for (;;) {
      listen();
      const { done, value } = await reader.read();
      if (done) return new Response(new Blob(parts), { status: reply.status });
      parts.push(value);
    }
  } catch (error) {
    throw silent ? new Silent() : error;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchCards({ project, files, readme }: ProjectResponse, silenceMs = SILENCE_MS): Promise<CardsResponse> {
  const ask = () => post<CardsResponse>("cards", { project, files, readme }, 65_000, silenceMs);
  try {
    return await ask();
  } catch (error) {
    // Only a dead line is worth a second try: any other failure is the server's real answer.
    if (error instanceof Silent) return await ask().catch((e) => { throw e instanceof Silent ? new ApiFailure("busy") : e; });
    throw error;
  }
}

/** null means "use the three choices": the AI failed, was slow, or failed our checks. */
export async function judge(request: JudgeRequest): Promise<Reading | null> {
  try {
    return (await post<JudgeResponse>("judge", request, 6_000)).reading;
  } catch {
    return null;
  }
}
