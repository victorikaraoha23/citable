import ts from "typescript";

export type ApiProviderSlug = "stripe" | "github";
export interface SourceFileInput { path: string; content: string }
export interface ApiUsageReference {
  provider: ApiProviderSlug;
  referenceType: "sdk_method" | "endpoint";
  identifier: string;
  filePath: string;
  startLine: number;
  endLine: number;
  symbol: string | null;
  evidence: string;
}
const PROVIDER_PACKAGES: Record<ApiProviderSlug, string[]> = {
  stripe: ["stripe"],
  github: ["@octokit/rest", "@octokit/core", "octokit"],
};
const PROVIDER_HOSTS: Record<ApiProviderSlug, string[]> = {
  stripe: ["api.stripe.com"],
  github: ["api.github.com"],
};
function getPropertyPath(node: ts.Expression): string | null {
  if (ts.isIdentifier(node)) return node.text;
  if (ts.isPropertyAccessExpression(node)) {
    const parent = getPropertyPath(node.expression);
    return parent ? parent + "." + node.name.text : null;
  }
  if (ts.isElementAccessExpression(node) && node.argumentExpression && ts.isStringLiteral(node.argumentExpression)) {
    const parent = getPropertyPath(node.expression);
    return parent ? parent + "." + node.argumentExpression.text : null;
  }
  return null;
}
function providerForUrl(value: string): ApiProviderSlug | null {
  try {
    const host = new URL(value).hostname.toLowerCase();
    for (const [provider, hosts] of Object.entries(PROVIDER_HOSTS) as Array<[ApiProviderSlug, string[]]>) {
      if (hosts.includes(host)) return provider;
    }
  } catch { return null; }
  return null;
}
function lineRange(sourceFile: ts.SourceFile, node: ts.Node) {
  return {
    startLine: sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1,
    endLine: sourceFile.getLineAndCharacterOfPosition(node.getEnd()).line + 1,
  };
}
function enclosingSymbol(node: ts.Node): string | null {
  let current: ts.Node | undefined = node.parent;
  while (current) {
    if ((ts.isFunctionDeclaration(current) || ts.isMethodDeclaration(current) || ts.isClassDeclaration(current)) && current.name && ts.isIdentifier(current.name)) return current.name.text;
    if (ts.isVariableDeclaration(current) && ts.isIdentifier(current.name)) return current.name.text;
    current = current.parent;
  }
  return null;
}
/** Static, non-executing discovery of supported API references in TS/JS files. */
export function analyzeApiUsage(files: SourceFileInput[]): ApiUsageReference[] {
  const references = new Map<string, ApiUsageReference>();
  for (const file of files) {
    if (!/\.[cm]?[jt]sx?$/.test(file.path) || file.path.endsWith(".d.ts")) continue;
    const sourceFile = ts.createSourceFile(file.path, file.content, ts.ScriptTarget.Latest, true,
      file.path.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const importedProviders = new Set<ApiProviderSlug>();
    for (const statement of sourceFile.statements) {
      if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier)) {
        const name = statement.moduleSpecifier.text;
        for (const [provider, packages] of Object.entries(PROVIDER_PACKAGES) as Array<[ApiProviderSlug, string[]]>) {
          if (packages.includes(name)) importedProviders.add(provider);
        }
      }
    }
    function add(node: ts.Node, provider: ApiProviderSlug, referenceType: ApiUsageReference["referenceType"], identifier: string) {
      const range = lineRange(sourceFile, node);
      const key = provider + ":" + file.path + ":" + range.startLine + ":" + identifier;
      if (references.has(key)) return;
      references.set(key, {
        provider, referenceType, identifier, filePath: file.path,
        startLine: range.startLine, endLine: range.endLine,
        symbol: enclosingSymbol(node), evidence: node.getText(sourceFile).slice(0, 500),
      });
    }
    function visit(node: ts.Node) {
      if (ts.isCallExpression(node)) {
        const path = getPropertyPath(node.expression);
        const first = node.arguments[0];
        if (path && importedProviders.has("stripe") && /^(stripe|client|this\.stripe)\./.test(path)) {
          const method = path.replace(/^(this\.)?stripe\./, "");
          if (/\.(create|retrieve|update|del|list|confirm|cancel)$/.test(method)) add(node, "stripe", "sdk_method", method);
        }
        if (path && importedProviders.has("github") && /^(octokit|github|client)\./.test(path)) {
          const method = path.replace(/^(octokit|github|client)\./, "");
          if (method.startsWith("rest.") || method === "request" || method.startsWith("request.")) add(node, "github", "sdk_method", method);
        }
        if ((path === "fetch" || path?.endsWith(".get") || path?.endsWith(".post") || path?.endsWith(".request")) && first && ts.isStringLiteralLike(first)) {
          const provider = providerForUrl(first.text);
          if (provider) add(node, provider, "endpoint", first.text);
        }
      }
      if (ts.isStringLiteralLike(node) && /https?:\/\//.test(node.text)) {
        const provider = providerForUrl(node.text);
        if (provider) add(node, provider, "endpoint", node.text);
      }
      ts.forEachChild(node, visit);
    }
    visit(sourceFile);
  }
  return [...references.values()].sort((a, b) => a.filePath.localeCompare(b.filePath) || a.startLine - b.startLine || a.identifier.localeCompare(b.identifier));
}
