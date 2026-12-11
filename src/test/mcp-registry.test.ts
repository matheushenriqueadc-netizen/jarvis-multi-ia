import { describe, expect, it } from "vitest";

import {
  getMcpTool,
  listMcpTools,
  validateMcpToolInput,
} from "@/services/mcp-registry";

describe("MCP tool registry", () => {
  it("exposes only the explicitly registered JARVIS tools", () => {
    expect(listMcpTools().map((tool) => tool.name)).toEqual([
      "jarvis.get_status",
      "jarvis.list_models",
      "jarvis.send_zapier_event",
    ]);
  });

  it("marks read-only discovery tools as safe without approval", () => {
    expect(getMcpTool("jarvis.get_status")).toMatchObject({
      permission: "read",
      requiresApproval: false,
    });
    expect(getMcpTool("jarvis.list_models")).toMatchObject({
      permission: "read",
      requiresApproval: false,
    });
  });

  it("requires explicit approval for outbound Zapier events", () => {
    expect(getMcpTool("jarvis.send_zapier_event")).toMatchObject({
      permission: "external_write",
      requiresApproval: true,
    });
  });

  it("validates Zapier event names and payload size", () => {
    expect(validateMcpToolInput("jarvis.send_zapier_event", {
      event: "jarvis.test",
      payload: { source: "mcp" },
    })).toEqual({ event: "jarvis.test", payload: { source: "mcp" } });

    expect(() => validateMcpToolInput("jarvis.send_zapier_event", {
      event: "unknown.event",
      payload: {},
    })).toThrow();

    expect(() => validateMcpToolInput("jarvis.send_zapier_event", {
      event: "jarvis.test",
      payload: { data: "x".repeat(8100) },
    })).toThrow();
  });

  it("rejects unknown tools and malformed input", () => {
    expect(getMcpTool("system.exec")).toBeUndefined();
    expect(() => validateMcpToolInput("system.exec", {})).toThrow("não é permitida");
    expect(() => validateMcpToolInput("jarvis.send_zapier_event", {
      event: "jarvis.test",
      payload: "not-an-object",
    })).toThrow();
  });
});
