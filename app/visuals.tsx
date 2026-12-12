import { useId } from "react";
import { Activity, AudioLines, Braces } from "lucide-react";
export function ProjectArt({kind}:{kind?:"pose"|"face"|"text"}){
  const plotId = useId();
  if (!kind) return <div className="project-art project-art-neutral" aria-hidden="true"/>;
  const title=kind==="pose"?"Pose estimation":kind==="face"?"Face + voice":"Language model";
  const Icon=kind==="pose"?Activity:kind==="face"?AudioLines:Braces;
  return <div className={"project-art "+kind} aria-hidden="true">
    <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" fill="none">
      <defs><linearGradient id={plotId} x1="0" y1=".2" x2=".9" y2=".8"><stop stopColor={kind==="face"?"#bb8cff":"#64edf6"}/><stop offset="1" stopColor={kind==="pose"?"#9a82ff":"#6d9cff"}/></linearGradient></defs>
      {kind==="pose"&&<g stroke={"url(#"+plotId+")"} strokeLinecap="round" strokeLinejoin="round">{[0,1,2].map((i)=><g key={i} transform={"translate("+(50+i*44)+" "+(5-i*4)+") rotate("+((2-i)*8)+" 145 105)"} opacity={[.16,.42,1][i]}>
        <path d="m119 68 18 2 20 12 28-14m-48 2-13 22-29 7m24-31-8 43 22 3 4-44m-26 41-26 14-17 24m65-35 25 18 31 4" strokeWidth="2.2"/>
        <path d="m122 57 1 9 12 4m-16-2 14 46m4-44-26 41" opacity=".55"/><ellipse cx="126" cy="48" rx="9" ry="12" transform="rotate(22 126 48)" strokeWidth="1.7"/>
        {[[119,68],[137,70],[157,82],[185,68],[124,92],[95,99],[111,111],[133,114],[85,125],[68,149],[158,132],[189,136]].map(([x,y])=><circle key={x+","+y} cx={x} cy={y} r="3.3" fill="#b7f8ff" stroke="none"/>)}
      </g>)}</g>}
      {kind==="face"&&<g stroke={"url(#"+plotId+")"}><path d="M120 51V37h17m64 0h17v14m0 75v15h-17m-64 0h-17v-15" opacity=".85" strokeWidth="2"/>
        {Array.from({length:16},(_,i)=>{const y=44+i*5.7,t=(y-86)/47,w=35*Math.sqrt(Math.max(0,1-t*t))*(1-Math.max(0,t)*.22);return <g key={i}>{Array.from({length:17},(_,j)=>{const x=(j/8-1);return <circle key={j} cx={169+w*x} cy={y+Math.cos(x*3.14)*(3.5+Math.sin(i*.45)*2)} r={.75+Math.abs(x)*.35} fill={i%3===0?"#f6ceff":"#c6b6ff"} stroke="none"/>})}</g>})}
        {Array.from({length:32},(_,i)=>{const h=(Math.sin(i*1.73)**2*21+2)*(Math.sin(i/31*Math.PI));return <path key={i} d={"M"+(234+i*2.7)+" "+(91-h)+"v"+(2*h)} opacity=".85"/>})}</g>}
      {kind==="text"&&<g stroke={"url(#"+plotId+")"} strokeWidth="1.5" strokeLinejoin="round">
        {[2,1,0].map(i=><g key={i} transform={"translate("+(-i*8)+","+(i*9)+")"}><path d="m89 80 69-45 65 32-69 48z" fill={i===0?"#19283f":"#101b31"}/>{i===0&&[0,1,2,3,4].map(j=><path key={j} d={"m"+(109+j*7)+" "+(80+j*4)+" 47-31"} opacity=".82"/>)}</g>)}
        <path d="m211 111 34 15 26-17" strokeDasharray="3 4"/><path d="m250 91 27-18 37 17-26 19z" fill="#233957"/><path d="m260 91 17-10m-10 14 17-11" stroke="#adfaef"/></g>}
    </svg><span><Icon size={13}/>{title}</span></div>;
}
