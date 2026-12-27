import { ImageResponse } from "next/og";
export const size = { width: 180, height: 180 }; export const contentType = "image/png";
export default function AppleIcon() { return new ImageResponse(<div style={{ width:180,height:180,background:"#09090B",display:"flex",alignItems:"center",justifyContent:"center" }}><div style={{ width:86,height:86,border:"3px solid #F4F4F5",transform:"rotate(45deg)",display:"flex",alignItems:"center",justifyContent:"center" }}><div style={{ width:70,height:2,background:"#F4F4F5",transform:"rotate(-45deg)" }}/></div></div>, size); }
