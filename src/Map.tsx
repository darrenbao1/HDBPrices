import { useEffect, useRef, useState } from "react";
import { useOffline, useRefresh } from "./snapshots";
import { distance } from "./metrics";
import { type NearbyBlock, rangeText } from "./Nearby";
import { Layers } from "./Layers";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { drawBlocks, useResource, type Address, type Block } from "./Blocks";
import { Building2, LocateFixed, Minus, Plus } from "lucide-react";
import { centres, nameOf, tier, rentTier } from "./towns";
type Stats = {
  town: string | null;
  median: number | null;
  total?: number;
  matched?: number;
};
import PlaceSearch, { type Place } from "./PlaceSearch";

const bounds = L.latLngBounds(Object.values(centres));
function fit(map: L.Map) {
  const small = map.getSize().x < 630;
  map.fitBounds(bounds, {
    paddingTopLeft: small ? [34, 96] : [70, 104],
    paddingBottomRight: small ? [34, 80] : [70, 84],
    maxZoom: 13,
    animate: false,
  });
}
const compact = (n: number) =>
  n >= 1000000
    ? "$" + Number((n / 1000000).toFixed(2)) + "m"
    : "$" + Math.round(n / 1000) + "k";

// Resolve label collisions in screen pixels. Recompute after zoom, not while panning.
function layout(map: L.Map, towns: Stats[], small: boolean) {
  const w = small ? 49 : 68,
    h = small ? 29 : 39;
  const labels = towns.flatMap((t) => {
    if (!t.town || !centres[t.town]) return [];
    const anchor = map.latLngToLayerPoint(centres[t.town]);
    return [{ town: t.town, stat: t, anchor, point: anchor.clone() }];
  });
  for (let iteration = 0; iteration < 80; iteration++) {
    let collisions = 0;
    for (let i = 0; i < labels.length; i++) {
      const a = labels[i].point;
      for (let j = i + 1; j < labels.length; j++) {
        const b = labels[j].point;
        const dx = w - Math.abs(a.x - b.x),
          dy = h - Math.abs(a.y - b.y);
        if (dx <= 0 || dy <= 0) continue;
        collisions++;
        const axis = dx < dy * 1.25 ? "x" : "y";
        const shift =
          (((axis === "x" ? dx : dy) + 0.5) / 2) * (a[axis] > b[axis] ? 1 : -1);
        a[axis] += shift;
        b[axis] -= shift;
      }
    }
    if (!collisions) break;
  }
  return labels;
}

const tileUrl = (dark: boolean) =>
  "https://www.onemap.gov.sg/maps/tiles/" +
  (dark ? "Night" : "Default") +
  "/{z}/{x}/{y}.png";
export default function TownMap({
  dark,
  towns,
  selected,
  choose,
  rental,
  limited,
  onSearchFocus,
  onSearch,
  radius,
  around,
  publish,
  resetCount,
  blockQuery,
  chooseBlock,
  address,
}: {
  dark: boolean;
  towns: Stats[];
  selected: string;
  choose: (town: string) => void;
  rental: boolean;
  limited: boolean;
  onSearchFocus: () => void;
  onSearch: () => void;
  radius: number;
  around: (r: number) => void;
  publish: (v: { name: string; items?: NearbyBlock[]; total?: number }) => void;
  resetCount: number;
  blockQuery: string;
  chooseBlock: (b: Address) => void;
  address?: Address;
}) {
  const offline = useOffline();
  const refresh = useRefresh();
  const baseLayer = useRef<L.TileLayer | null>(null);

  const ref = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<L.Map>();
  // Re-adding lets Leaflet round the fractional viewport zoom to a valid XYZ level.
  // setUrl's default redraw uses the fractional level directly.
  useEffect(() => {
    if (map && baseLayer.current) {
      baseLayer.current.remove().setUrl(tileUrl(dark), true).addTo(map);
    }
  }, [dark, refresh, map]);
  const [error, setError] = useState(false);
  const [place, setPlace] = useState<Place>();
  const [version, setVersion] = useState(0);
  const [street, setStreet] = useState(false);
  const zoomed = street || radius > 0;
  const blocks = useResource<Block[]>(zoomed && blockQuery ? blockQuery : "");
  useEffect(() => {
    if (!map) return;
    const update = () => setStreet(map.getZoom() >= 15);
    update();
    map.on("zoomend", update);
    return () => {
      map.off("zoomend", update);
    };
  }, [map]);
  const [filtered, filterBlocks] = useState<Block[]>();
  useEffect(() => {
    if (!radius || !place) {
      filterBlocks(undefined);
      return;
    }
    const items = blocks.data
      ?.map((b) => ({ ...b, distance: distance(place, b) }))
      .filter((b) => b.distance <= radius)
      .sort((a, b) => a.distance - b.distance);
    const matched = items?.filter((b) => b.matched > 0);
    filterBlocks(matched);
    publish({
      name: place.name,
      items: matched,
      total: items?.reduce((sum, b) => sum + b.total, 0),
    });
  }, [radius, place, blocks.data, publish]);
  useEffect(() => {
    if (!map || !place || !radius) return;
    const ring = L.circle(place, {
      radius,
      color: "var(--trend)",
      weight: 2,
      fillOpacity: 0.07,
      dashArray: "7 6",
      interactive: false,
      className: "radiusRing",
    }).addTo(map);
    map.fitBounds(ring.getBounds(), {
      paddingTopLeft: [25, 112],
      paddingBottomRight: [35, 78],
      animate: false,
    });
    return () => {
      ring.remove();
    };
  }, [map, radius, place]);
  useEffect(() => {
    if (map && address && !map.getBounds().contains(address))
      map.panTo(address);
  }, [map, address]);
  const searching = useRef(false);
  function locate(target?: Place) {
    if (!map) return;
    searching.current = !!target;
    setPlace(target);
    around(0);
    if (target) {
      onSearch();
      if (target.address) chooseBlock(target.address);
      const reduce = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      map.flyTo([target.lat, target.lng], target.zoom, {
        duration: 0.65,
        animate: !reduce,
      });
    } else fit(map);
  }
  function overview() {
    locate();
    setVersion((v) => v + 1);
  }
  useEffect(() => {
    if (map) overview();
  }, [resetCount]);
  useEffect(() => {
    const m = L.map(ref.current!, {
      zoomControl: false,
      // A queued CSS zoom can override a subsequent fitBounds or search flight.
      // flyTo uses its own cancellable animation.
      zoomAnimation: false,
      zoomSnap: 0.05,
      zoomDelta: 0.75,
      minZoom: 10,
      maxZoom: 18,
      maxBounds: [
        [1.14, 103.49],
        // Leave room above Sembawang for the floating search field on phones.
        [1.55, 104.2],
      ],
      attributionControl: false,
    });
    L.control.attribution({ prefix: false }).addTo(m);
    const tiles = L.tileLayer(tileUrl(dark), {
      tileSize: 128,
      zoomOffset: 1,
      minZoom: 10,
      maxZoom: 18,
      attribution:
        '<img src="https://www.onemap.gov.sg/web-assets/images/logo/om_logo.png" style="height:20px;width:20px;"/>&nbsp;<a href="https://www.onemap.gov.sg/" target="_blank" rel="noopener noreferrer">OneMap</a>&nbsp;&copy;&nbsp;contributors&nbsp;&#124;&nbsp;<a href="https://www.sla.gov.sg/" target="_blank" rel="noopener noreferrer">Singapore Land Authority</a>',
    });
    tiles
      .on("tileerror", () => setError(true))
      .on("tileload", () => setError(false));
    fit(m);
    baseLayer.current = tiles;
    setMap(m);
    const obs = new ResizeObserver(() => {
      m.invalidateSize();
      if (!searching.current) fit(m);
    });
    obs.observe(ref.current!);
    return () => {
      obs.disconnect();
      m.remove();
    };
  }, []);
  useEffect(() => {
    if (!map || !place) return;
    const label = document.createElement("span");
    label.textContent = place.name;
    const marker = L.marker([place.lat, place.lng], {
      icon: L.divIcon({
        className: "searchPin",
        iconSize: [16, 16],
        html: label,
      }),
      interactive: false,
      keyboard: false,
      zIndexOffset: 1500,
    }).addTo(map);
    return () => {
      marker.remove();
    };
  }, [map, place]);
  useEffect(() => {
    if (
      map &&
      centres[selected] &&
      !map.getBounds().pad(-0.08).contains(centres[selected])
    )
      map.panTo(centres[selected]);
  }, [map, selected]);
  useEffect(() => {
    if (!map) return;
    const group = L.layerGroup().addTo(map);
    const draw = () => {
      group.clearLayers();
      if (zoomed) {
        if (blocks.data)
          drawBlocks(
            map,
            group,
            radius ? (filtered ?? []) : blocks.data,
            chooseBlock,
            rental,
            address,
          );
        return;
      }
      const small = map.getSize().x < 630;
      const w = small ? 45 : 62,
        h = small ? 22 : 29;
      for (const { stat, town, point, anchor } of layout(map, towns, small)) {
        const pos = map.layerPointToLatLng(point);
        const color = rental ? rentTier(stat.median) : tier(stat.median!);
        if (point.distanceTo(anchor) > 7) {
          L.polyline([centres[town], pos], {
            weight: 1.5,
            color: "#365669",
            opacity: 0.7,
            interactive: false,
          }).addTo(group);
          L.circleMarker(centres[town], {
            radius: 2,
            weight: 1,
            color: "#365669",
            fillOpacity: 1,
            interactive: false,
          }).addTo(group);
        }
        const exact =
          stat.median === null
            ? "Unavailable"
            : "$" + stat.median.toLocaleString("en-SG");
        const label =
          nameOf(town) + " · " + exact + (rental && stat.median ? " /mo" : "");
        const icon = L.divIcon({
          className: `pin ${color} ${selected === town ? "chosen" : ""} ${small ? "tiny" : ""} ${limited && !stat.matched ? "muted" : ""}`,
          iconSize: [w, h],
          iconAnchor: [w / 2, h + 4],
          html:
            stat.median === null ? "—" : rental ? exact : compact(stat.median),
        });
        const marker = L.marker(pos, {
          icon,
          alt: label,
          riseOnHover: true,
          zIndexOffset: selected === town ? 900 : 0,
        })
          .bindTooltip(
            label +
              (stat.total !== undefined && stat.total < 10
                ? " · Small sample"
                : ""),
            {
              direction: "top",
              offset: [0, -h - 6],
            },
          )
          .on("click", () => choose(town))
          .addTo(group);
        marker.getElement()?.setAttribute("aria-label", label);
      }
    };
    draw();
    map.on("zoomend resize moveend", draw);
    return () => {
      map.off("zoomend resize moveend", draw);
      group.remove();
    };
  }, [
    map,
    towns,
    selected,
    choose,
    limited,
    rental,
    zoomed,
    filtered,
    radius,
    blocks.data,
    address,
    chooseBlock,
  ]);
  return (
    <section className="map" aria-label="Singapore town medians">
      <div ref={ref} className="canvas" />
      <PlaceSearch
        key={version}
        selected={place}
        onSelect={locate}
        onFocus={onSearchFocus}
      />
      {place && (
        <div className="radii" role="group" aria-label="Search radius">
          {[500, 1000, 2000, 3000].map((r) => (
            <button
              key={r}
              aria-pressed={r === radius}
              onClick={() => around(r === radius ? 0 : r)}
            >
              {rangeText(r)}
            </button>
          ))}
        </div>
      )}
      {map && (
        <Layers
          map={map}
          locate={(target) => {
            locate(target);
            setVersion((v) => v + 1);
          }}
        />
      )}
      <div className="controls">
        <button
          aria-label="Zoom in"
          title="Zoom in"
          onClick={() => map?.zoomIn(0.75)}
        >
          <Plus />
        </button>
        <button
          aria-label="Zoom out"
          title="Zoom out"
          onClick={() => map?.zoomOut(0.75)}
        >
          <Minus />
        </button>
        <button
          aria-label="Fit all towns"
          title="Fit all towns"
          onClick={overview}
        >
          <LocateFixed />
        </button>
        {
          <button
            className="street"
            aria-label="Block map"
            title="Zoom to HDB blocks"
            aria-pressed={zoomed}
            onClick={() =>
              map &&
              (zoomed
                ? overview()
                : map.flyTo(centres[selected] ?? map.getCenter(), 16, {
                    duration: 0.5,
                  }))
            }
          >
            <Building2 />
          </button>
        }
      </div>
      {zoomed && (!blocks.data || !blocks.data.length) && (
        <button className="blockNote" onClick={blocks.retry}>
          {blocks.failed
            ? "Retry loading blocks"
            : !blocks.data
              ? "Loading blocks…"
              : rental
                ? "No block rents for this period"
                : "No sales for these filters"}
        </button>
      )}
      {rental ? (
        <div className="legend rentLegend">
          <strong>
            {zoomed ? "Block · Monthly rent" : "Median monthly rent"}
          </strong>
          <span>
            <i className="teal" />
            Under $3,100
          </span>
          <span>
            <i className="blue" />
            $3,100 – $3,600
          </span>
          <span>
            <i className="purple" />
            Over $3,600
          </span>
          <span>
            <i className="unavailable" />
            Unavailable
          </span>
        </div>
      ) : (
        <div className="legend">
          <strong>
            {zoomed ? "Block · Median price" : "Median resale price"}
          </strong>
          <span>
            <i className="teal" />
            Under $600k
          </span>
          <span>
            <i className="blue" />
            $600k – &lt;$750k
          </span>
          <span>
            <i className="purple" />
            $750k+
          </span>
        </div>
      )}
      {offline ? (
        <div className="tilesOffline">Offline · Map tiles may be missing</div>
      ) : (
        error && (
          <div className="tileError">Some OneMap tiles are unavailable</div>
        )
      )}
    </section>
  );
}
