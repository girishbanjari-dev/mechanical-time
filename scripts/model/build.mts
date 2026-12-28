/**
 * Builds public/models/watch.glb.
 *
 *   npm run model:build
 *
 * Every component is a named node whose origin is its pivot. The site looks
 * parts up by those names, so a model from Blender or CAD can replace this one
 * as long as the names match. See docs/MODEL_WORKFLOW.md.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { Document, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { meshopt, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { buildParts } from "./parts";

const OUT = "public/models/watch.glb";

const doc = new Document();
const buffer = doc.createBuffer();
const scene = doc.createScene("Watch");
const materials = new Map<string, ReturnType<typeof doc.createMaterial>>();

let triangles = 0;
const names: string[] = [];
for (const part of buildParts()) {
  // The pivot lives on an outer node: compression rewrites the inner one.
  const pivot = doc.createNode(part.name).setTranslation(part.at);
  scene.addChild(pivot);
  names.push(part.name);
  let count = 0;
  for (const [matName, g] of Object.entries(part.meshes)) {
    if (!materials.has(matName)) materials.set(matName, doc.createMaterial(matName).setMetallicFactor(1).setRoughnessFactor(0.3));
    const prim = doc.createPrimitive().setMaterial(materials.get(matName)!);
    for (const [attr, semantic, type] of [
      ["position", "POSITION", "VEC3"],
      ["normal", "NORMAL", "VEC3"],
      ["uv", "TEXCOORD_0", "VEC2"],
    ] as const) {
      const a = g.attributes[attr];
      const array = new Float32Array(a.array);
      if (array.some((v) => !Number.isFinite(v))) throw new Error(`${part.name}/${matName}: bad ${attr}`);
      prim.setAttribute(semantic, doc.createAccessor().setType(type).setArray(array).setBuffer(buffer));
    }
    count += g.attributes.position.count / 3;
    pivot.addChild(doc.createNode(`${part.name}.${matName}`).setMesh(doc.createMesh(`${part.name}.${matName}`).addPrimitive(prim)));
  }
  triangles += count;
  console.log(`${part.name.padEnd(16)} ${String(count).padStart(7)} tris  ${Object.keys(part.meshes).join(", ")}`);
}

await MeshoptEncoder.ready;
await doc.transform(
  weld(),
  meshopt({ encoder: MeshoptEncoder, level: "high", quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14 }),
);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const glb = await io.writeBinary(doc);
mkdirSync("public/models", { recursive: true });
writeFileSync(OUT, glb);
console.log(`\n${names.length} parts, ${Math.round(triangles).toLocaleString()} triangles, ${(glb.byteLength / 1024).toFixed(0)} KB → ${OUT}`);
