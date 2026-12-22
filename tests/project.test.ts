import { afterEach, expect, test, vi } from "vitest";
import { parseRepoUrl } from "../api/_github.js";
import { POST } from "../api/project.js";
import { hasKeyLikeValue, isReadable, pickFiles } from "../shared/pick.js";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test.each([
  "https://github.com/ada/shop",
  "http://www.github.com/ada/shop/",
  "github.com/ada/shop.git",
  "  https://github.com/ada/shop/tree/main/src?x=1#top ",
])("accepts %s", (url) => expect(parseRepoUrl(url)).toEqual({ owner: "ada", repo: "shop" }));

test.each([
  "https://gitlab.com/ada/shop",
  "https://github.com.evil.com/ada/shop",
  "https://evil.com/github.com/ada/shop",
  "https://user@github.com/ada/shop",
  "https://github.com/ada",
  "https://github.com/ada/..",
  "https://github.com/ada/.git",
  "https://github.com/a%2Fda/shop",
  "https://github.com/ada/sh op",
  "file:///etc/passwd",
  "",
  null,
  7,
])("refuses %s", (url) => expect(parseRepoUrl(url)).toBeNull());

test.each([
  ".env.js",
  "src/secrets.ts",
  "credentials/load.py",
  "src/api_key.ts",
  "certs/server.pem",
  "node_modules/x/index.js",
  "app/dist/main.js",
  ".github/x.js",
  "package-lock.json",
  "js/jquery.min.js",
  "src/cart.test.ts",
  "tests/cart.ts",
  "test_cart.py",
  "vite.config.ts",
  "lib/user.g.dart",
  "logo.png",
])("never reads %s", (path) => expect(isReadable({ path, size: 2_000 })).toBe(false));

test("size limits", () => {
  expect([299, 300, 40_000, 40_001].map((size) => isReadable({ path: "src/cart.ts", size }))).toEqual([
    false,
    true,
    true,
    false,
  ]);
});

test("prefers behaviour, spreads over folders, and respects both limits", () => {
  const many = Array.from({ length: 12 }, (_, i) => ({ path: `src/routes/r${i}.ts`, size: 2_000 }));
  const paths = pickFiles([...many, { path: "src/ui/Box.tsx", size: 2_000 }, { path: "src/cart/a.ts", size: 2_000 }]).map(
    (file) => file.path,
  );
  expect(paths).toHaveLength(10);
  expect(paths.slice(0, 2).sort()).toEqual(["src/cart/a.ts", "src/routes/r0.ts"]);
  expect(paths).toContain("src/ui/Box.tsx");
  const big = Array.from({ length: 5 }, (_, i) => ({ path: `f${i}/order.ts`, size: 25_000 }));
  expect(pickFiles(big)).toHaveLength(2);
  expect(pickFiles([])).toEqual([]);
});

test("examples are read only when there is too little other code, and then last", () => {
  const examples = Array.from({ length: 12 }, (_, i) => ({ path: `examples/auth${i}/route.ts`, size: 2_000 }));
  const main = Array.from({ length: 4 }, (_, i) => ({ path: `lib/f${i}.ts`, size: 2_000 }));
  const picked = (tree: typeof main) => pickFiles(tree).map((file) => file.path);
  expect(picked([...examples, ...main])).toEqual(main.map((file) => file.path));
  const few = picked([...examples, ...main.slice(0, 3)]);
  expect(few).toHaveLength(10);
  expect(few.slice(0, 3)).toEqual(["lib/f0.ts", "lib/f1.ts", "lib/f2.ts"]);
  expect(picked(examples)).toHaveLength(10);
});

const FAKE_KEY = "abcd1234".repeat(4);
test.each([
  `const apiKey = "${FAKE_KEY}";`,
  `API_KEY: '${FAKE_KEY}'`,
  `const secret: string = "${FAKE_KEY}"`,
  `$password = "hunter22";`,
  `'password' => 'hunter22'`,
  `define('DB_PASSWORD', 'hunter22');`,
  `x = "ghp_${FAKE_KEY}"`,
  `mongo("mongodb://ada:pw12@db.example.com/x")`,
  "-----BEGIN RSA PRIVATE KEY-----",
])("spots a key-like value: %s", (line) => expect(hasKeyLikeValue(`a\n${line}\nb`)).toBe(true));

test.each([
  "const token = req.headers.authorization;",
  "const key = process.env.API_KEY;",
  `password: "Password is required"`,
  `<input type="password" name="password">`,
  `'password' => 'required|min:8'`,
  "fetch(`http://localhost:3000/users/@me`)",
])("leaves ordinary code alone: %s", (line) => expect(hasKeyLikeValue(line)).toBe(false));

function fakeGitHub(files: Record<string, string>, override: Record<string, Response> = {}) {
  const fake = vi.fn(async (url: string, _init: { headers?: Record<string, string> }) => {
    const raw = url.split("https://raw.githubusercontent.com/Ada/Shop/c0/")[1];
    if (raw) return new Response(files[decodeURIComponent(raw)]);
    const path = url.replace("https://api.github.com/repos/", "");
    if (override[path]) return override[path].clone();
    if (path.includes("/git/trees/")) {
      const tree = Object.entries(files).map(([name, text]) => ({
        path: name,
        size: text.length,
        type: "blob",
        mode: "100644",
      }));
      return Response.json({ tree, truncated: false });
    }
    if (path.endsWith("/commits/HEAD")) return Response.json({ sha: "c0", commit: { tree: { sha: "t0" } } });
    return Response.json({ name: "Shop", owner: { login: "Ada" }, private: false });
  });
  vi.stubGlobal("fetch", fake);
  return fake;
}
const send = (url: unknown) =>
  POST(new Request("http://localhost/api/project", { method: "POST", body: JSON.stringify({ url }) }));
const code = "let total = 0;\n".repeat(30);

test("returns the project, safe files and a cut README, and never fetches secret-like names", async () => {
  const fake = fakeGitHub({
    "cart.ts": code,
    "order.ts": `${code}const apiKey = "${FAKE_KEY}";`,
    "secret.ts": code,
    "README.md": "r".repeat(7_000),
  });
  const data = await (await send("github.com/ada/shop")).json();
  expect(data.project).toEqual({ owner: "Ada", name: "Shop", commit: "c0", sample: false });
  expect(data.files).toEqual([{ path: "cart.ts", text: code }]);
  expect(data.fileNames).toEqual(["cart.ts", "order.ts"]);
  expect(data.readme).toHaveLength(6_000);
  expect(fake.mock.calls.some(([url]) => url.includes("secret"))).toBe(false);
});

test("the token goes to the API only, and only when it is set", async () => {
  const fake = fakeGitHub({ "cart.ts": code });
  const tokens = () => fake.mock.calls.map(([url, init]) => [new URL(url).host, init.headers?.authorization]);
  vi.stubEnv("GITHUB_TOKEN", "");
  await send("github.com/ada/shop");
  expect(tokens().every(([, token]) => token === undefined)).toBe(true);
  fake.mockClear();
  vi.stubEnv("GITHUB_TOKEN", "t");
  await send("github.com/ada/shop");
  const api = ["api.github.com", "Bearer t"];
  expect(tokens()).toEqual([api, api, api, ["raw.githubusercontent.com", undefined]]);
});

test("odd file names are encoded into the raw address", async () => {
  const fake = fakeGitHub({ "my cart/a#1?.ts": code });
  const data = await (await send("github.com/ada/shop")).json();
  expect(data.files).toEqual([{ path: "my cart/a#1?.ts", text: code }]);
  expect(fake.mock.calls.at(-1)![0]).toBe("https://raw.githubusercontent.com/Ada/Shop/c0/my%20cart/a%231%3F.ts");
});

test.each([
  ["not_found", 404, { "ada/shop": new Response("{}", { status: 404 }) }],
  ["not_found", 404, { "ada/shop": Response.json({ private: true }) }],
  ["busy", 503, { "ada/shop": new Response("{}", { status: 403 }) }],
  ["no_code", 422, { "ada/shop/commits/HEAD": new Response("{}", { status: 409 }) }],
  ["no_code", 422, {}],
])("%s with status %i", async (error, status, override) => {
  fakeGitHub({ "README.md": "hi" }, override as Record<string, Response>);
  const reply = await send("https://github.com/ada/shop");
  expect(reply.status).toBe(status);
  expect(await reply.json()).toEqual({ error });
});

test("a bad link never reaches GitHub", async () => {
  const fake = fakeGitHub({});
  const reply = await send("https://evil.com/ada/shop");
  expect(await reply.json()).toEqual({ error: "bad_url" });
  expect(fake).not.toHaveBeenCalled();
});
