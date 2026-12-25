export type ApiChangeKind = "endpoint_removed" | "operation_removed" | "parameter_removed" | "request_field_removed" | "response_field_removed" | "operation_deprecated";
export interface DetectedApiChange {
  kind: ApiChangeKind; breaking: boolean; method: string; path: string;
  jsonPointer: string; summary: string; before: unknown; after: unknown;
}
type Obj = Record<string, unknown>;
const methods = new Set(["get","put","post","delete","options","head","patch","trace"]);
const obj = (v: unknown): Obj => v && typeof v === "object" && !Array.isArray(v) ? v as Obj : {};
const ptr = (s: string) => s.replace(/~/g,"~0").replace(/\//g,"~1");
function schemaOf(op: Obj, key: "requestBody" | "responses"): Obj {
  const root = obj(op[key]);
  const response = key === "responses" ? obj(root[Object.keys(root).sort().find(k => /^2\d\d$/.test(k)) || "default"]) : root;
  const content = obj(response.content);
  const media = obj(content["application/json"] || Object.values(content)[0]);
  return obj(media.schema);
}
function add(out: DetectedApiChange[], kind: ApiChangeKind, method: string, path: string, summary: string, before: unknown, after: unknown) {
  out.push({kind, breaking: kind !== "operation_deprecated", method, path, jsonPointer: "/paths/" + ptr(path) + "/" + method, summary, before, after});
}
export function compareOpenApiSpecs(beforeInput: string | Obj, afterInput: string | Obj): DetectedApiChange[] {
  let before: Obj, after: Obj;
  try { before = typeof beforeInput === "string" ? obj(JSON.parse(beforeInput)) : beforeInput; after = typeof afterInput === "string" ? obj(JSON.parse(afterInput)) : afterInput; }
  catch { throw new Error("Both API specifications must be valid JSON OpenAPI documents."); }
  const oldPaths = obj(before.paths), newPaths = obj(after.paths);
  if (!Object.keys(oldPaths).length || !Object.keys(newPaths).length) throw new Error("Both API specifications must contain a non-empty paths object.");
  const out: DetectedApiChange[] = [];
  for (const [path, oldValue] of Object.entries(oldPaths)) {
    if (!(path in newPaths)) { add(out,"endpoint_removed","*",path,"Removed endpoint " + path + ".",oldValue,null); continue; }
    const oldPath = obj(oldValue), newPath = obj(newPaths[path]);
    for (const method of Object.keys(oldPath).filter(k => methods.has(k.toLowerCase()))) {
      const oldOp = obj(oldPath[method]), newOp = obj(newPath[method]);
      if (!(method in newPath)) { add(out,"operation_removed",method,path,"Removed " + method.toUpperCase() + " operation from " + path + ".",oldOp,null); continue; }
      const oldParams = [...(Array.isArray(oldPath.parameters)?oldPath.parameters:[]),...(Array.isArray(oldOp.parameters)?oldOp.parameters:[])].map(obj);
      const newParams = new Set([...(Array.isArray(newPath.parameters)?newPath.parameters:[]),...(Array.isArray(newOp.parameters)?newOp.parameters:[])].map(obj).map(p => String(p.in||"")+":"+String(p.name||"")));
      for (const p of oldParams) if (!newParams.has(String(p.in||"")+":"+String(p.name||""))) add(out,"parameter_removed",method,path,"Removed parameter " + String(p.name||"(unnamed)") + " from " + method.toUpperCase() + " " + path + ".",p,null);
      for (const key of ["requestBody","responses"] as const) {
        const oldSchema = schemaOf(oldOp,key), newSchema = schemaOf(newOp,key);
        const oldProps = obj(oldSchema.properties), newProps = obj(newSchema.properties);
        for (const [name, value] of Object.entries(oldProps)) if (!(name in newProps)) {
          const kind = key === "requestBody" ? "request_field_removed" : "response_field_removed";
          add(out,kind,method,path,"Removed " + (key === "requestBody" ? "request" : "response") + " field " + name + " from " + method.toUpperCase() + " " + path + ".",value,null);
        }
      }
      if (oldOp.deprecated !== true && newOp.deprecated === true) add(out,"operation_deprecated",method,path,"Deprecated " + method.toUpperCase() + " " + path + ".",false,true);
    }
  }
  return out.sort((a,b) => Number(b.breaking)-Number(a.breaking) || a.path.localeCompare(b.path) || a.method.localeCompare(b.method));
}
