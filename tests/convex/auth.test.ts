// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { register } from "@convex-dev/better-auth/test";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import schema from "../../convex/schema";
import { api } from "../../convex/_generated/api";

/** The real sign-in routes, with only Resend faked. */
const modules = import.meta.glob("../../convex/**/*.ts");
const SITE = "https://soniabrown.test";
const OWNER = "sonia@example.com";

type Sent = { to: string; html: string };
let sent: Sent[];
let resendStatus: number;

beforeEach(() => {
  sent = [];
  resendStatus = 200;
  vi.stubEnv("OWNER_EMAILS", OWNER);
  vi.stubEnv("SITE_URL", SITE);
  vi.stubEnv("CONVEX_SITE_URL", "https://some-deployment.convex.site");
  vi.stubEnv("BETTER_AUTH_SECRET", "a-secret-that-is-only-used-in-these-tests");
  vi.stubEnv("RESEND_API_KEY", "re_test");
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    if (url !== "https://api.resend.com/emails") throw new Error(`Unexpected request to ${url}`);
    if (resendStatus === 200) sent.push(JSON.parse(String(init.body)) as Sent);
    return new Response("{}", { status: resendStatus });
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function setup() {
  const t = convexTest(schema, modules);
  register(t);
  let n = 0;
  // A new address each time, so only the rate limit test meets the limit.
  const post = (path: string, body: unknown, ip = `203.0.113.${++n}`) =>
    t.fetch(`/api/auth${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: SITE, "x-forwarded-for": ip },
      body: JSON.stringify(body),
    });
  const signUp = (email: string, password: string) => post("/sign-up/email", { email, password, name: email });
  const requestLink = (email: string, ip?: string) => post("/request-password-reset", { email, redirectTo: "/reset-password" }, ip);
  const signIn = (email: string, password: string) => post("/sign-in/email", { email, password });
  const tokenFrom = (mail: Sent) => mail.html.match(/reset-password\/([^?]+)\?/)![1];
  return { t, post, signUp, requestLink, signIn, tokenFrom };
}

/** What Convex gives functions for a `customJwt` provider: every claim under its raw name. */
function identityFrom(jwt: string) {
  const claims = JSON.parse(atob(jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
  return { ...claims, subject: claims.sub, issuer: claims.iss };
}

it("lets an owner in through the emailed link, even if a stranger registered first", async () => {
  const { t, post, signUp, requestLink, signIn, tokenFrom } = setup();
  expect((await signUp(OWNER, "strangers-password")).status).toBe(200);
  expect(sent).toHaveLength(0);
  expect((await signIn(OWNER, "strangers-password")).status).toBe(403);

  // Sonia's first visit: the sign-up changes nothing and the link sets the password.
  expect((await signUp(OWNER, "thrown-away-password")).status).toBe(200);
  expect((await requestLink(OWNER)).status).toBe(200);
  expect(sent.map((m) => m.to)).toEqual([OWNER]);
  const token = tokenFrom(sent[0]);
  expect((await post("/reset-password", { newPassword: "sonias-password", token })).status).toBe(200);
  expect((await post("/reset-password", { newPassword: "another-password", token })).status).toBe(400);

  expect((await signIn(OWNER, "strangers-password")).status).toBe(401);
  const session = await signIn(OWNER, "sonias-password");
  expect(session.status).toBe(200);

  const cookie = session.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  const res = await t.fetch("/api/auth/convex/token", { headers: { cookie, "x-forwarded-for": "203.0.113.200" } });
  const { token: jwt } = (await res.json()) as { token: string };
  const me = await t.withIdentity(identityFrom(jwt)).query(api.dashboard.me, {});
  expect(me).toEqual({ ok: true, email: OWNER });
});

it("gives other people no account and no email, without saying so", async () => {
  const { signUp, requestLink, signIn } = setup();
  const owner = await signUp(OWNER, "first-password");
  const other = await signUp("eve@example.com", "eves-password");
  expect(other.status).toBe(owner.status);
  expect(Object.keys(await other.json())).toEqual(Object.keys(await owner.json()));
  expect((await requestLink("eve@example.com")).status).toBe(200);
  expect((await signIn("eve@example.com", "eves-password")).status).toBe(401);
  expect(sent).toHaveLength(0);
});

it("says when the email couldn't be sent", async () => {
  const { signUp, requestLink } = setup();
  await signUp(OWNER, "first-password");
  resendStatus = 403;
  const failed = await requestLink(OWNER);
  expect(failed.status).toBe(502);
  expect(((await failed.json()) as { message: string }).message).toMatch(/couldn't send/);
  vi.stubEnv("RESEND_API_KEY", "");
  expect((await requestLink(OWNER)).status).toBe(502);
});

it("limits how many links one address can ask for", async () => {
  const { signUp, requestLink } = setup();
  await signUp(OWNER, "first-password");
  const statuses: number[] = [];
  for (let i = 0; i < 4; i++) statuses.push((await requestLink(OWNER, "198.51.100.7")).status);
  expect(statuses).toEqual([200, 200, 200, 429]);
  expect(sent).toHaveLength(3);
});
