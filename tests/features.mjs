import {chromium} from "playwright";
import assert from 'node:assert/strict';
const stage=Number(process.argv[2]);
const base=process.env.BASE_URL||'http://localhost:3000';
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||"chrome"});
const page=await browser.newPage({viewport:{width:1366,height:830}});
const errors=[];page.on("pageerror",e=>errors.push(e));
page.setDefaultTimeout(8500);
const el=s=>page.locator(s);
const click=s=>el(s).click();
const search=el('.searchBox input');
const get=async s=>{let r=await fetch(base+s);assert.ok(r.ok,s);return r.json()};
async function home(){await page.goto(base);await el(".metrics").waitFor()}
try{
if(stage===1||!stage){
await home();
const blocks=await get('/api/results?scope=blocks');
assert.ok(blocks.length>2500);
await search.fill('161046');
await click('.suggestions li');
await el('.blockSummary').waitFor();
assert.equal(await el(".sale").count(),(await get("/api/block/161046")).sales.length);
assert.ok(await el(".sale").count()>=5);
await el(".blockPin").first().waitFor();
await click('[aria-label="Fit all towns"]');
await el('.pin').first().waitFor();
await click(".back");
await search.fill("Ang Mo Kio MRT");
await click("#place-0");
await el('.blockPin:not(.dot)').first().waitFor();
await page.waitForTimeout(900);
await el('.blockPin:not(.dot)').first().click();
await el(".sale").first().waitFor();
console.log('Stage 1 passed');}
if(stage===2||!stage){
await home();
await search.fill("161046");await click("#place-0");
await click(".historyTabs button:last-child");
await el(".rentals .rentLine").first().waitFor();
assert.equal(await el(".rentals .rentLine").count(),(await get('/api/block/161046')).leases.length);
assert.match(await el('.benchmark').innerText(),/Bukit Merah/);
await click(".modes button:last-child");
await el('[aria-label="Flat type"]').selectOption("3-RM");
await el('.benchmark').filter({hasText:"3-RM"}).waitFor();
assert.ok((await get('/api/rents?scope=blocks&type=4-RM&quarter=2026-Q3')).length>500);
await click(".historyTabs button:first-child");await el('.sale').first().waitFor();
console.log('Stage 2 passed');}
// more
assert.deepEqual(errors,[]);
}finally{await browser.close()}
