import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter } from "@tanstack/react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  getUser: vi.fn(),
  getSession: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth } }));

import { attachSupabaseAuth } from "@/lib/auth-attacher";
import { routeTree } from "@/routeTree.gen";

const PRIVATE_PATHS = ["/", "/chat", "/historico", "/ajustes"];

async function open(path: string) {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
    context: { queryClient: new QueryClient() },
  });
  await router.load();
  return router;
}

describe("proteção das telas privadas", () => {
  beforeEach(() => {
    auth.getUser.mockReset();
    auth.getSession.mockReset();
  });

  it.each(PRIVATE_PATHS)("sem sessão, %s leva ao login", async (path) => {
    auth.getUser.mockResolvedValue({ data: { user: null }, error: null });

    const router = await open(path);

    expect(router.state.location.pathname).toBe("/auth");
  });

  it("sessão que o Supabase recusa também leva ao login", async () => {
    auth.getUser.mockResolvedValue({ data: { user: null }, error: { code: "bad_jwt" } });

    const router = await open("/chat");

    expect(router.state.location.pathname).toBe("/auth");
  });

  it.each(PRIVATE_PATHS)("com sessão válida, %s abre e recebe o usuário", async (path) => {
    auth.getUser.mockResolvedValue({
      data: { user: { id: "user-1", email: "ana@exemplo.com" } },
      error: null,
    });

    const router = await open(path);

    expect(router.state.location.pathname).toBe(path);
    const gate = router.state.matches.find((m) => m.routeId === "/_authenticated");
    expect(gate?.context).toMatchObject({ user: { id: "user-1", email: "ana@exemplo.com" } });
  });

  it("a tela de login é pública e não consulta o portão", async () => {
    const router = await open("/auth");

    expect(router.state.location.pathname).toBe("/auth");
    expect(auth.getUser).not.toHaveBeenCalled();
  });
});

describe("envio da sessão às funções de servidor", () => {
  type ClientFn = (ctx: { next: (arg?: unknown) => Promise<unknown> }) => Promise<unknown>;
  const client = attachSupabaseAuth.options.client as unknown as ClientFn;

  it("envia o token da sessão como Bearer", async () => {
    auth.getSession.mockResolvedValue({ data: { session: { access_token: "a.b.c" } } });
    const next = vi.fn().mockResolvedValue(undefined);

    await client({ next });

    expect(next).toHaveBeenCalledWith({ headers: { Authorization: "Bearer a.b.c" } });
  });

  it("sem sessão, não envia cabeçalho de autorização", async () => {
    auth.getSession.mockResolvedValue({ data: { session: null } });
    const next = vi.fn().mockResolvedValue(undefined);

    await client({ next });

    expect(next).toHaveBeenCalledWith({});
  });
});
