import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/card-quotes/route";

const payload = {
  name: "Ada",
  company: "Entreprise test",
  email: "ada@example.com",
  models: ["basic", "vip"],
  material: "other",
  customMaterial: "Bambou",
  quantity: "30",
  options: ["profiles"],
  locale: "en",
  managementSolution: "",
  token: "test-token",
  requestId: "adc6922c-7955-4a55-938b-6427254d9313",
};

function send(overrides: Partial<typeof payload> = {}) {
  return POST(new Request("https://example.com/api/card-quotes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, ...overrides }),
  }));
}

describe("card quote delivery", () => {
  const upstream = vi.fn<typeof fetch>();

  beforeEach(() => {
    upstream.mockReset();
    vi.stubGlobal("fetch", upstream);
    vi.stubEnv("TURNSTILE_SECRET_KEY", "test-secret");
    vi.stubEnv("TURNSTILE_ALLOWED_HOSTNAMES", "example.com");
    vi.stubEnv("RESEND_API_KEY", "test-email-key");
    vi.stubEnv("QUOTE_EMAIL_FROM", "no-reply@example.com");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("rejects invalid fields and missing tokens before calling providers", async () => {
    expect((await send({ quantity: "1.5" })).status).toBe(400);
    expect((await send({ options: ["unknown"] })).status).toBe(400);
    expect((await send({ models: ["unknown"] })).status).toBe(400);
    expect((await send({ models: [], managementSolution: "" })).status).toBe(400);
    expect((await send({ customMaterial: "" })).status).toBe(400);
    expect((await send({ token: "" })).status).toBe(403);
    expect(upstream).not.toHaveBeenCalled();
  });

  it.each([
    { success: false, "error-codes": ["timeout-or-duplicate"] },
    { success: true, action: "other_form", hostname: "example.com" },
    { success: true, action: "card_quote", hostname: "other.example.com" },
  ])("sends no email when verification is rejected (%j)", async (result) => {
    upstream.mockResolvedValueOnce(Response.json(result));
    expect((await send()).status).toBe(403);
    expect(upstream).toHaveBeenCalledTimes(1);
  });

  it("fails closed when a provider has not been configured", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    expect((await send()).status).toBe(503);
    expect(upstream).not.toHaveBeenCalled();
  });

  it("accepts management-only quotes without a card quantity", async () => {
    upstream
      .mockResolvedValueOnce(Response.json({ success: true, action: "card_quote", hostname: "example.com" }))
      .mockResolvedValueOnce(Response.json({ id: "test-message" }));
    const response = await send({ models: [], quantity: "", options: ["maintenance"], managementSolution: "custom" });
    expect(response.status).toBe(200);
    const { text } = JSON.parse(String(upstream.mock.calls[1][1]?.body));
    expect(text).toContain("Plateforme sur mesure");
    expect(text).toContain("Maintenance sur demande");
    expect(text).not.toContain("Quantité");
  });

  it("sends the validated choices to the fixed mailbox and deduplicates retries", async () => {
    for (const token of ["first-token", "second-token"]) {
      upstream
        .mockResolvedValueOnce(Response.json({ success: true, action: "card_quote", hostname: "example.com" }))
        .mockResolvedValueOnce(Response.json({ id: "test-message" }));
      expect(await (await send({ token, managementSolution: "senou" })).json()).toEqual({ ok: true });
    }

    const [url, request] = upstream.mock.calls[1];
    expect(url).toBe("https://api.resend.com/emails");
    expect(JSON.parse(String(request?.body))).toMatchObject({
      to: ["contact@senousolutions.com"],
      reply_to: "ada@example.com",
      subject: expect.stringContaining("(EN)"),
      text: expect.stringContaining("Modèles : Basique, VIP\nQuantité totale : 30\nMatière : Bambou"),
    });
    expect(JSON.parse(String(request?.body)).text).toContain("Plateforme de gestion : Plateforme propriétaire SENOU");
    expect(new Headers(request?.headers).get("Idempotency-Key"))
      .toBe(new Headers(upstream.mock.calls[3][1]?.headers).get("Idempotency-Key"));
  });
});
