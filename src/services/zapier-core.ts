interface ZapierWebhookInput {
  webhookUrl: string;
  event: string;
  payload: Record<string, unknown>;
  fetcher?: typeof fetch;
}

function isOfficialCatchHook(destination: URL): boolean {
  return (
    destination.protocol === "https:" &&
    destination.hostname === "hooks.zapier.com" &&
    destination.port === "" &&
    destination.username === "" &&
    destination.password === "" &&
    /^\/hooks\/catch\/[^/]+\/[^/]+\/?$/.test(destination.pathname)
  );
}

export async function postZapierWebhook({
  webhookUrl,
  event,
  payload,
  fetcher = fetch,
}: ZapierWebhookInput): Promise<{ delivered: true }> {
  let destination: URL;
  try {
    destination = new URL(webhookUrl);
  } catch {
    throw new Error("O endereço do webhook do Zapier é inválido.");
  }

  if (destination.protocol !== "https:") {\n    throw new Error("O webhook do Zapier precisa usar HTTPS.");\n  }\n\n  if (!isOfficialCatchHook(destination)) {
    throw new Error("Use um endereço oficial de webhook do Zapier (hooks.zapier.com).");
  }

  let response: Response;
  try {
    response = await fetcher(destination.toString(), {
      method: "POST",
      redirect: "error",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event, payload }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new Error("Não foi possível alcançar o webhook do Zapier.");
  }

  if (!response.ok) {
    throw new Error("O Zapier não aceitou o evento. Verifique o webhook e tente novamente.");
  }

  return { delivered: true };
}
