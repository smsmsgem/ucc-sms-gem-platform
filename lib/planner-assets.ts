import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// These are only static, repository-owned interface assets. Account data,
// authorization, notes and the per-request CSP nonce remain in private HTML.
const definitions = {
  "ui.js": { type:"application/javascript; charset=utf-8", files:["planner-theme.js","planner-home.js","planner-checkin.js","planner-ink.js"], separator:";\n" },
  "ui.css": { type:"text/css; charset=utf-8", files:["planner-home.css","planner-ink.css"], separator:"\n" },
} as const;
type AssetName = keyof typeof definitions;
const bundles = new Map<AssetName,Promise<{body:string;hash:string;type:string}>>();
export function isPlannerBundle(name:string):name is AssetName { return Object.hasOwn(definitions,name); }
export function plannerBundle(name:AssetName) {
  let bundle=bundles.get(name);
  if(!bundle){
    const definition=definitions[name];
    bundle=Promise.all(definition.files.map(file=>readFile(join(process.cwd(),"lib",file),"utf8")))
      .then(contents=>{
        const body=contents.join(definition.separator);
        return {body,hash:createHash("sha256").update(body).digest("hex").slice(0,24),type:definition.type};
      });
    bundles.set(name,bundle);
  }
  return bundle;
}
export async function plannerBundleUrl(name:AssetName) {
  const bundle=await plannerBundle(name);
  return `/planner/${name}?v=${bundle.hash}`;
}
