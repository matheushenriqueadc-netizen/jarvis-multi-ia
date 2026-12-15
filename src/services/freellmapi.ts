import type { IntegrationStatus } from "./types";

/** A conexão só será considerada ativa após uma chamada real autenticada. */
export const FREELLMAPI_STATUS: IntegrationStatus = "awaiting_setup";
