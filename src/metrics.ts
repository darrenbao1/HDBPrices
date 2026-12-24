export const psf=(price:number,area:number)=>price*0.09290304/area;
export function qualifies(s:{price:number;area:number;remaining_lease:string},cap:string,years:string){
 return (!cap||psf(s.price,s.area)<Number(cap))&&(!years||parseInt(s.remaining_lease,10)>=Number(years));
}
