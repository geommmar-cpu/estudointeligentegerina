import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

import {
  createLovableAiGatewayRunIdFetch,
  getLovableAiGatewayResponseHeaders,
  getLovableAiGatewayRunId,
  withLovableAiGatewayRunIdHeader,
} from "./run-id.ts";

export {
  createLovableAiGatewayRunIdFetch,
  getLovableAiGatewayResponseHeaders,
  getLovableAiGatewayRunId,
  withLovableAiGatewayRunIdHeader,
} from "./run-id.ts";

// Backwards-compatible aliases for callers using the older OpenRouter naming.
export {
  createLovableAiGatewayRunIdFetch as createOpenRouterAiGatewayRunIdFetch,
  getLovableAiGatewayResponseHeaders as getOpenRouterAiGatewayResponseHeaders,
  getLovableAiGatewayRunId as getOpenRouterAiGatewayRunId,
  withLovableAiGatewayRunIdHeader as withOpenRouterAiGatewayRunIdHeader,
} from "./run-id.ts";

export function createOpenRouterAiGatewayProvider(
  openRouterApiKey: string,
  initialRunId: string | undefined,
  options: { baseURL: string; structuredOutputs?: boolean },
) {
  const runIdFetch = createLovableAiGatewayRunIdFetch(initialRunId);

  return createOpenAICompatible({
    name: "openrouter",
    baseURL: options.baseURL,
    apiKey: openRouterApiKey,
    fetch: runIdFetch.fetch,
    ...(options.structuredOutputs === undefined
      ? {}
      : { supportsStructuredOutputs: options.structuredOutputs }),
  });
}
