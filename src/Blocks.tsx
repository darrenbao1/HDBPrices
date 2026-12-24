import {useState,useEffect} from 'react';
import L from 'leaflet';
import {ArrowLeft,ChevronDown} from 'lucide-react';
import {nameOf,tier} from './towns';
import type {Sale} from './types';

export type Address={postal:string;block:string;street_name:string;lat:number;lng:number};
export type Block=Address & {median:number;total:number;matched:number};
type RecordSale=Sale & {town:string;remaining_lease:string};
type History={sales:RecordSale[]};
export const money=(v:number)=>'$'+v.toLocaleString('en-SG',{maximumFractionDigits:2});
export function useResource<T>(url:string){
 const [result,save]=useState<{url:string;data?:T;failed?:boolean}>();
 const [attempt,retry]=useState(0);
 useEffect(()=>{
   if(!url)return;
   const controller=new AbortController();
   let timer:number;
   async function load(){
     try{
       const res=await fetch(url,{signal:controller.signal});
       if(controller.signal.aborted)return;
       if(res.status===202){timer=window.setTimeout(load,3000);return}
       if(!res.ok)throw Error();
       const data=await res.json();
       if(!controller.signal.aborted)save({url,data});
     }catch{if(!controller.signal.aborted)save({url,failed:true})}
   }
   load();
   return ()=>{controller.abort();clearTimeout(timer)};
 },[url,attempt]);
 return {data:result?.url===url?result.data:undefined,failed:result?.url===url&&result.failed,retry:()=>{save(undefined);retry(attempt+1)}};
}

export function drawBlocks(map:L.Map,group:L.LayerGroup,blocks:Block[],choose:(block:Address)=>void,selected?:Address){
 const visible=map.getBounds().pad(.05);
 const labels:L.Point[]=[];
 for(const b of blocks){
    if(!visible.contains(b))continue;
    const pos=map.latLngToLayerPoint(b);
    const dot=labels.some(p=>Math.abs(pos.x-p.x)<98&&Math.abs(pos.y-p.y)<30);
    if(!dot)labels.push(pos);
    const label=b.block+' '+nameOf(b.street_name)+' · '+money(b.median);
    const text=document.createElement('span');
    text.textContent=dot?'':b.block+' · $'+Math.round(b.median/1000)+'k';
    const marker=L.marker(b,{icon:L.divIcon({className:'blockPin '+tier(b.median)+(dot?' dot':'')+(b.postal===selected?.postal?' active':'')+(!b.matched?' faded':''),html:text,iconSize:dot?[14,14]:[93,25]}),riseOnHover:true})
      .addTo(group).on("click",()=>choose(b));
    const tip=document.createElement("span");tip.textContent=label;
    marker.bindTooltip(tip,{direction:"top",offset:[0,-14]});
    marker.getElement()?.setAttribute("aria-label",label);
 }
}

export function BlockPanel({address,back,toggle}:{address:Address;back:()=>void;toggle:()=>void}){
 const {data,failed,retry}=useResource<History>('/api/block/'+address.postal);
 return <>
 <div className="summary blockSummary">
  <button className="back" onClick={back}><ArrowLeft/>All towns</button>
  <div className="heading" onClick={toggle}><h2>Blk {address.block} {nameOf(address.street_name)}</h2><ChevronDown className="mobileArrow"/></div>
  <small>Singapore {address.postal} · All recorded flat types</small>
 </div>
 <div className="toolbar">Resale history · All dates <small>{data?.sales.length} sales</small></div>
 <div className="list" key={address.postal}>
 {failed?<button className="notice" onClick={retry}>Retry loading history</button>:!data?<div className="notice">Loading records…</div>:!data.sales.length?<p className="notice">No registered sales for this block.</p>:data.sales.map((s,i)=><div className="sale" key={i}>
  <div><b>{s.month} · {nameOf(s.flat_type)}</b><b>{money(s.price)}</b></div>
  <div><small>{s.area} m² · Floors {s.storey_range.replace(' TO ','–')}</small><small>{s.remaining_lease} left</small></div>
 </div>)}
 </div>
 </>
}
