import { createMcpHandler } from "mcp-handler";
import { TOOLS } from "@/lib/api/tools";

const handler = createMcpHandler(
  (server) => {
    for (const { name, title, description, input, isLookup = false, run } of TOOLS) {
      server.registerTool(
        name,
        {
          title,
          description,
          inputSchema: input,
          annotations: { readOnlyHint: true, openWorldHint: isLookup },
        },
        async (args) => {
          try {
            return { content: [{ type: "text", text: JSON.stringify(await run(args)) }] };
          } catch (error) {
            const text = error instanceof Error ? error.message : "Something went wrong";
            return { content: [{ type: "text", text }], isError: true };
          }
        },
      );
    }
  },
  { serverInfo: { name: "highsec", version: "1.0.0" } },
);

export { handler as GET, handler as POST };
