import type { Metadata } from "next";
import { CopyButton } from "@/components/CopyButton";
import { TOOLS } from "@/lib/api/tools";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "API",
  description: "Use highsec's tools from your own code over REST, or from an AI assistant over MCP.",
};

const MCP_URL = `${SITE_URL}/api/mcp`;
const REST_URL = `${SITE_URL}/api/v1`;

const post = TOOLS.find((tool) => tool.name === "check_markup")!;

function Code({ text, label }: { text: string; label: string }) {
  return (
    <div className="code-block">
      <pre tabIndex={0} aria-label={label}>
        {text}
      </pre>
      <CopyButton className="btn btn-sm" text={text} />
    </div>
  );
}

export default function ApiPage() {
  return (
    <main id="main" className="wrap tool">
      <h1>API</h1>
      <p className="lede">
        Use LinkTools, TextArts and HaulingFees from an AI assistant over MCP, or from your own code over REST. Both ways are
        free and need no key or account.
      </p>

      <section className="panel" aria-labelledby="mcp-h">
        <h2 id="mcp-h">MCP</h2>
        <p>The server address, over Streamable HTTP:</p>
        <Code label="MCP server address" text={MCP_URL} />
        <h3>Claude</h3>
        <p>Open Settings, then Connectors, add a custom connector and paste the address. No sign-in is needed.</p>
        <h3>Claude Code</h3>
        <Code label="Claude Code command" text={`claude mcp add --transport http highsec ${MCP_URL}`} />
        <h3>Other clients</h3>
        <p>Many clients take a config like this. Check yours for the exact format.</p>
        <Code
          label="MCP client config"
          text={JSON.stringify({ mcpServers: { highsec: { type: "http", url: MCP_URL } } }, null, 2)}
        />
      </section>

      <section className="panel" aria-labelledby="rest-h">
        <h2 id="rest-h">REST</h2>
        <p>
          Every tool answers at <code>/api/v1/</code> followed by its name, and returns JSON. Send the fields in the
          query string with GET, or as a JSON body with POST. Use POST for long text.
        </p>
        <Code
          label="POST example"
          text={`curl ${REST_URL}/${post.name} \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify(post.example)}'`}
        />
        <p>
          Errors return <code>{`{"error": "..."}`}</code> with status 400 for bad input, 404 for an unknown tool, or
          502 if EVE&apos;s API or zKillboard doesn&apos;t answer. GET lookups are cached for 10 minutes. Web pages on
          any site can call the API.
        </p>
      </section>

      <h2 className="tools-h">Tools</h2>
      <p className="hint">MCP and REST have the same tools, with the same names and fields.</p>
      {TOOLS.map((tool) => {
        const url = `${REST_URL}/${tool.name}?${new URLSearchParams(tool.example)}`;
        return (
          <section key={tool.name} className="panel" aria-labelledby={tool.name}>
            <h2 id={tool.name}>{tool.title}</h2>
            <p>
              <code>{tool.name}</code>
            </p>
            <p>{tool.description}</p>
            <table>
              <caption className="sr">Fields for {tool.name}</caption>
              <tbody>
                {Object.entries(tool.input.shape).map(([name, field]) => {
                  const schema = field as { description?: string; isOptional: () => boolean };
                  return (
                    <tr key={name}>
                      <th scope="row">
                        <code>{name}</code> {schema.isOptional() && <span className="hint">optional</span>}
                      </th>
                      <td>{schema.description}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p>Returns {tool.returns}</p>
            <Code label={`Example for ${tool.name}`} text={`curl "${url}"`} />
            <p>
              <a href={url.slice(SITE_URL.length)}>See the response</a>
            </p>
          </section>
        );
      })}
    </main>
  );
}
