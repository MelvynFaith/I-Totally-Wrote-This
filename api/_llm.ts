// The only file that knows the AI provider: NVIDIA's hosted Nemotron, OpenAI-style chat completions.

interface Options {
  maxTokens: number;
  signal: AbortSignal;
  retries: number;
}

export async function askJson(system: string, user: string, options: Options): Promise<any> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await askOnce(system, user, options);
    } catch (error) {
      if (attempt >= options.retries || options.signal.aborted) throw error;
    }
  }
}

async function askOnce(system: string, user: string, { maxTokens, signal }: Options): Promise<any> {
  const reply = await fetch(`${process.env.LLM_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.LLM_API_KEY}` },
    body: JSON.stringify({
      model: process.env.LLM_MODEL,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      temperature: 0.2,
      max_tokens: maxTokens,
      // Both have costly defaults on this endpoint: "high" and true. It documents no JSON mode.
      reasoning_effort: "none",
      stream: false,
    }),
    signal,
  });
  if (!reply.ok) throw new Error(`provider ${reply.status}`);
  const data: any = await reply.json();
  return extractJson(String(data.choices[0].message.content));
}

/** Tolerates thinking, code fences and chatter around one JSON object. */
export function extractJson(text: string): any {
  const answer = text.slice(text.lastIndexOf("</think>") + 1);
  return JSON.parse(answer.slice(answer.indexOf("{"), answer.lastIndexOf("}") + 1));
}

/** Every line carries its number, so file text cannot imitate the prompt's own headings. */
export const numbered = (lines: string[], start: number) =>
  lines.map((line, i) => `${start + i}: ${line}`).join("\n");
