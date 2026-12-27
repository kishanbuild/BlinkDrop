import { ImageResponse } from "next/og";
export const runtime = "nodejs";
export async function GET(_request: Request, context: { params: Promise<{ size: string }> }) {
  const { size: name } = await context.params; const dimension = name.includes("192") ? 192 : 512; const maskable = name.includes("maskable");
  return new ImageResponse(<div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#09090B", padding: maskable ? 70 : 20 }}><div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}><div style={{ width: dimension*.48, height: dimension*.48, border: `${Math.max(3,dimension/80)}px solid #F4F4F5`, transform: "rotate(45deg)", display: "flex" }}/><div style={{ position: "absolute", width: dimension*.28, height: 2, background: "#F4F4F5", display: "flex" }}/><div style={{ position: "absolute", width: 2, height: dimension*.5, background: "#F4F4F5", opacity: .6, display: "flex" }}/></div></div>, { width: dimension, height: dimension });
}
