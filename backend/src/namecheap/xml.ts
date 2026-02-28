import { XMLParser } from "fast-xml-parser";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  // Namecheap wraps everything in a namespace — strip it
  removeNSPrefix: true,
  isArray: (_name, jpath) => {
    // Ensure these are always arrays even when there's only one element
    return jpath === "ApiResponse.Errors.Error"
      || jpath === "ApiResponse.CommandResponse.DomainDNSGetListResult.Nameserver";
  },
});

export type NamecheapResponse = {
  ok: boolean;
  status: string;
  errors: Array<{ code?: string; message: string }>;
  commandResponse: Record<string, unknown>;
  raw: Record<string, unknown>;
};

export function parseNamecheapXml(xml: string): NamecheapResponse {
  const doc = parser.parse(xml);
  const api = doc.ApiResponse ?? {};

  const status: string = api["@_Status"] ?? "ERROR";
  const ok = status === "OK";

  const rawErrors = api.Errors?.Error ?? [];
  const errors: Array<{ code?: string; message: string }> = rawErrors.map(
    (e: Record<string, unknown>) => ({
      code: e["@_Number"] != null ? String(e["@_Number"]) : undefined,
      message: typeof e === "string" ? e : String(e["#text"] ?? ""),
    }),
  );

  const commandResponse = api.CommandResponse ?? {};

  return { ok, status, errors, commandResponse, raw: api };
}

export function getResultAttr(
  parsed: NamecheapResponse,
  resultTag: string,
  attr: string,
): string | undefined {
  const result = parsed.commandResponse[resultTag];
  if (!result || typeof result !== "object") return undefined;
  const val = (result as Record<string, unknown>)[`@_${attr}`];
  return val != null ? String(val) : undefined;
}
