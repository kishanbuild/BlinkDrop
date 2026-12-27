import { ImageResponse } from "next/og";
export const size = { width: 32, height: 32 }; export const contentType = "image/png";
export default function Icon() { return new ImageResponse(<div style={{ width:32,height:32,background:"#09090B",display:"flex",alignItems:"center",justifyContent:"center" }}><div style={{ width:17,height:17,border:"1.5px solid #F4F4F5",transform:"rotate(45deg)",display:"flex" }}/></div>, size); }
