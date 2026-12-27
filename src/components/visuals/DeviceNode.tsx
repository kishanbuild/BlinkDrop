"use client";
import { motion } from "motion/react";
import type { CSSProperties } from "react";
import { DeviceGlyph, RadialProgressRing } from "./RadarStage";
import { SPRING_SMOOTH } from "@/lib/motion";
export function DeviceNode({name,device,route,connected,progress,index=0,style,onSelect,onFiles}:{name:string;device:string;route?:"LAN"|"STUN"|"TURN";connected?:boolean;progress?:number;index?:number;style?:CSSProperties;onSelect:()=>void;onFiles:(files:File[])=>void}){
  return <motion.button layout initial={{opacity:0,scale:.7,y:20}} animate={{opacity:1,scale:1,y:0}} exit={{opacity:0,scale:.7}} transition={{...SPRING_SMOOTH,delay:index*.04}} onClick={onSelect} onDragOver={(event)=>event.preventDefault()} onDrop={(event)=>{event.preventDefault();event.stopPropagation();onFiles(Array.from(event.dataTransfer.files));}} className="group absolute z-20 w-[132px] -translate-x-1/2 text-center" style={style} aria-label={`Send staged files to ${name}`}>
    <div className="relative mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-hairline bg-surface text-secondary shadow-[var(--specular)] transition-colors group-hover:border-hairline-strong group-hover:text-primary">{progress!==undefined&&progress<1&&<RadialProgressRing progress={progress} size={64}/>}<DeviceGlyph kind={device} size={21}/></div>
    <p className="m-0 mt-2 truncate text-[10px] font-medium text-primary">{name}</p><span className="numeric mt-1 inline-flex items-center gap-1 text-[8px] text-muted">{connected&&<span className="dot" style={{background:"var(--success)"}}/>}{route?`${route==="TURN"?"RELAY":"DIRECT"} · ${route}`:"AVAILABLE"}</span>
  </motion.button>;
}
