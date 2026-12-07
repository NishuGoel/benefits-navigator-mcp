import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z } from "zod";
import { BENEFITS, LAST_VERIFIED, findBenefits } from "./benefits.ts";

const DISCLAIMER =
  `Screening only, not legal advice or a decision. Rules last verified ${LAST_VERIFIED}; ` +
  "amounts and rules change - always confirm on the official page or with the office. " +
  "Counselling is free at Sozialberatung (e.g. Caritas, Diakonie, VdK, Verbraucherzentrale).";

const json = (data: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] });

function buildServer() {
  const server = new McpServer(
    { name: "benefits-navigator-de", version: "0.1.0" },
    {
      instructions:
        "Helps people in Germany find federal social benefits they may be entitled to. " +
        "Ask only for what's needed, never for names, addresses or ID numbers. " +
        "Present results as 'may be eligible' with the official link and where to apply, and pass on the disclaimer.",
    },
  );

  server.registerTool(
    "find_benefits",
    {
      title: "Find benefits",
      description:
        "Screen a household situation against German federal social benefits. All fields optional; " +
        "the more you give, the sharper the result. Returns 'likely' and 'possible' matches with where to apply.",
      inputSchema: {
        age: z.number().int().min(0).max(120).optional(),
        children_ages: z.array(z.number().int().min(0).max(40)).optional().describe("Ages of children in the household"),
        single_parent: z.boolean().optional(),
        employment: z.enum(["employed", "self_employed", "unemployed", "student", "apprentice", "retired", "unable_to_work"]).optional(),
        insured_work_months_last_30: z.number().int().min(0).max(30).optional().describe("Months of insured employment in the last 30 months"),
        housing: z.enum(["rent", "own", "with_parents", "other"]).optional(),
        low_income: z.boolean().optional().describe("True if income doesn't (fully) cover living and housing costs"),
        receives: z.array(z.string()).optional().describe("Benefit ids already received (see list_benefits)"),
        pregnant: z.boolean().optional(),
        other_parent_pays_child_support: z.boolean().optional(),
        care_grade: z.number().int().min(0).max(5).optional().describe("Pflegegrad of a person in the household"),
        permanently_unable_to_work: z.boolean().optional(),
      },
    },
    async (profile) => json({ matches: findBenefits(profile), disclaimer: DISCLAIMER }),
  );

  server.registerTool(
    "list_benefits",
    { title: "List benefits", description: "List all covered benefits with id, name and who they are for." },
    async () => json(BENEFITS.map(({ id, name, name_en, who }) => ({ id, name, name_en, who }))),
  );

  server.registerTool(
    "get_benefit",
    {
      title: "Get benefit details",
      description: "Details for one benefit: who it's for, where to apply, official page and calculator.",
      inputSchema: { id: z.string().describe("Benefit id from list_benefits or find_benefits") },
    },
    async ({ id }) => {
      const b = BENEFITS.find((x) => x.id === id);
      if (!b) return { ...json({ error: `Unknown id. Valid: ${BENEFITS.map((x) => x.id).join(", ")}` }), isError: true };
      const { check, ...details } = b;
      return json({ ...details, disclaimer: DISCLAIMER });
    },
  );

  return server;
}

export default {
  async fetch(request: Request): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname !== "/mcp") {
      return new Response("Benefits Navigator (Germany) MCP server. Connect your MCP client to /mcp\n", { status: pathname === "/" ? 200 : 404 });
    }
    // ponytail: stateless, new server per request; no sessions needed since tools are pure lookups
    const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    await buildServer().connect(transport);
    return transport.handleRequest(request);
  },
};
