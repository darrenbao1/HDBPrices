import { fetchResults, useRefresh } from "./snapshots";
import { psf, qualifies } from "./metrics";
import { useState, useEffect } from "react";
import L from "leaflet";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { quarterLabel, type useRent } from "./Rent";
import { nameOf, tier, rentTier } from "./towns";
import type { Sale } from "./types";

export type Address = {
  postal: string;
  block: string;
  street_name: string;
  lat: number;
  lng: number;
};
export type Block = Address & {
  median: number;
  total: number;
  matched: number;
};
type RecordSale = Sale & { town: string; remaining_lease: string };
type History = {
  sales: RecordSale[];
  leases: { month: string; town: string; flat_type: string; price: number }[];
  leaseMeta?: { latest: string; synced: string };
};
export const money = (v: number) =>
  "$" + v.toLocaleString("en-SG", { maximumFractionDigits: 2 });
export function useResource<T>(url: string) {
  const [result, save] = useState<{
    url: string;
    data?: T;
    failed?: boolean;
  }>();
  const refresh = useRefresh();
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    let timer: number;
    async function load() {
      try {
        const res = await fetchResults(url, { signal: controller.signal });
        if (controller.signal.aborted) return;
        if (res.status === 202) {
          timer = window.setTimeout(load, 3000);
          return;
        }
        if (!res.ok) throw Error();
        const data = await res.json();
        if (!controller.signal.aborted) save({ url, data });
      } catch {
        if (!controller.signal.aborted) save({ url, failed: true });
      }
    }
    load();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [url, attempt, refresh]);
  return {
    data: result?.url === url ? result.data : undefined,
    failed: result?.url === url && result.failed,
    retry: () => {
      save(undefined);
      retry(attempt + 1);
    },
  };
}

export function drawBlocks(
  map: L.Map,
  group: L.LayerGroup,
  blocks: Block[],
  choose: (block: Address) => void,
  rental: boolean,
  selected?: Address,
) {
  const visible = map.getBounds().pad(0.05);
  const labels: L.Point[] = [];
  for (const b of blocks) {
    if (!visible.contains(b)) continue;
    const pos = map.latLngToLayerPoint(b);
    const dot = labels.some(
      (p) => Math.abs(pos.x - p.x) < 98 && Math.abs(pos.y - p.y) < 30,
    );
    if (!dot) labels.push(pos);
    const label =
      b.block +
      " " +
      nameOf(b.street_name) +
      " · " +
      money(b.median) +
      " · " +
      (b.matched < b.total ? b.matched + " of " : "") +
      b.total +
      (rental ? " approvals" : " sales") +
      (b.total < 10 ? " · Small sample" : "");
    const text = document.createElement("span");
    text.textContent = dot
      ? ""
      : b.block +
        " · " +
        (rental ? money(b.median) : "$" + Math.round(b.median / 1000) + "k");
    const marker = L.marker(b, {
      icon: L.divIcon({
        className:
          "blockPin " +
          (rental ? rentTier(b.median) : tier(b.median)) +
          (dot ? " dot" : "") +
          (b.postal === selected?.postal ? " active" : "") +
          (!b.matched ? " faded" : ""),
        html: text,
        iconSize: dot ? [14, 14] : [93, 25],
      }),
      zIndexOffset: dot ? -500 : 0,
      riseOnHover: true,
    })
      .addTo(group)
      .on("click", () => choose(b));
    const tip = document.createElement("span");
    tip.textContent = label;
    marker.bindTooltip(tip, { direction: "top", offset: [0, -14] });
    marker.getElement()?.setAttribute("aria-label", label);
  }
}

export function BlockPanel({
  address,
  back,
  toggle,
  rental,
  rent,
  cap,
  years,
  nearby,
}: {
  nearby: boolean;
  cap: string;
  years: string;
  rental: boolean;
  rent: ReturnType<typeof useRent>;
  address: Address;
  back: () => void;
  toggle: () => void;
}) {
  const { data, failed, retry } = useResource<History>(
    "/api/block/" + address.postal,
  );
  const sales = data?.sales.filter((s) => qualifies(s, cap, years)) ?? [];
  const [rentTab, tab] = useState(rental);
  useEffect(() => tab(rental), [rental]);
  const town = data?.sales[0]?.town ?? data?.leases[0]?.town;
  const benchmark = rent.towns.find((t) => t.town === town)?.median;
  return (
    <>
      <div className="summary blockSummary">
        <button className="back" onClick={back}>
          <ArrowLeft />
          {nearby ? "Nearby blocks" : "All towns"}
        </button>
        <div className="heading" onClick={toggle}>
          <h2>
            Blk {address.block} {nameOf(address.street_name)}
          </h2>
          <ChevronDown className="mobileArrow" />
        </div>
        <small>
          Singapore {address.postal} · All recorded flat types
          {!rentTab && (cap || years) ? " · PSF/lease filters apply" : ""}
        </small>
      </div>
      <div className="historyTabs">
        <button aria-pressed={!rentTab} onClick={() => tab(false)}>
          Resale history
        </button>
        <button aria-pressed={rentTab} onClick={() => tab(true)}>
          Rental records
        </button>
      </div>
      {rentTab ? (
        <div className="list rentals" key={address.postal}>
          <div className="benchmark">
            <small>
              {town ? nameOf(town) : "Town"} · {rent.type} ·{" "}
              {rent.quarter ? quarterLabel(rent.quarter) : "Latest"}
            </small>
            <strong>
              {benchmark ? money(benchmark) + " /mo" : "Unavailable"}
            </strong>
            Official town median
          </div>
          <div className="toolbar">
            Rental approvals · All dates{" "}
            <small>{data?.leases.length} records</small>
          </div>
          <p className="sourceNote">
            Owner-declared monthly rents ·{" "}
            {data?.leaseMeta
              ? "Through " + data.leaseMeta.latest
              : "Awaiting first sync"}
          </p>
          {failed ? (
            <button onClick={retry}>Retry</button>
          ) : !data ? (
            "Loading…"
          ) : !data.leases.length ? (
            <p className="notice">No rent records for this block.</p>
          ) : (
            data.leases.map((r, i) => (
              <div className="rentLine" key={i}>
                {r.month} · {nameOf(r.flat_type)}
                <b>{money(r.price)} /mo</b>
              </div>
            ))
          )}
        </div>
      ) : (
        <>
          <div className="toolbar">
            Resale history · All dates <small>{sales.length} sales</small>
          </div>
          <div className="list" key={address.postal}>
            {failed ? (
              <button className="notice" onClick={retry}>
                Retry loading history
              </button>
            ) : !data ? (
              <div className="notice">Loading records…</div>
            ) : !sales.length ? (
              <p className="notice">
                No sales for this block with these PSF and lease filters.
              </p>
            ) : (
              sales.map((s, i) => (
                <div className="sale" key={i}>
                  <div>
                    <b>
                      {s.month} · {nameOf(s.flat_type)}
                    </b>
                    <b>{money(s.price)}</b>
                  </div>
                  <div>
                    <small>
                      {s.area} m² · {money(Math.round(psf(s.price, s.area)))}{" "}
                      psf · Floors {s.storey_range.replace(" TO ", "–")}
                    </small>
                    <small>{s.remaining_lease} left</small>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </>
  );
}
