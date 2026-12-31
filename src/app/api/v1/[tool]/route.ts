import { ZodError } from "zod";
import { TOOLS } from "@/lib/api/tools";

type Context = { params: Promise<{ tool: string }> };

const fail = (status: number, error: string) => Response.json({ error }, { status });

async function answer({ params }: Context, input: unknown, isCacheable: boolean): Promise<Response> {
  const { tool: name } = await params;
  const tool = TOOLS.find((item) => item.name === name);
  if (!tool) return fail(404, `No tool is called ${name}. Use one of: ${TOOLS.map((item) => item.name).join(", ")}`);
  try {
    const result = await tool.run(input);
    // Repeat lookups come from Vercel's cache, which spares ESI and zKillboard.
    const maxAge = tool.isLookup ? 600 : 86_400;
    return Response.json(result, {
      headers: { "Cache-Control": isCacheable ? `public, max-age=0, s-maxage=${maxAge}` : "no-store" },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return fail(400, error.issues.map((issue) => [issue.path.join("."), issue.message].filter(Boolean).join(": ")).join(". "));
    }
    console.error(name, error);
    return tool.isLookup && error instanceof Error ? fail(502, error.message) : fail(500, "Something went wrong");
  }
}

export async function GET(request: Request, context: Context) {
  return answer(context, Object.fromEntries(new URL(request.url).searchParams), true);
}

export async function POST(request: Request, context: Context) {
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return fail(400, "Send a JSON body");
  }
  return answer(context, input, false);
}
