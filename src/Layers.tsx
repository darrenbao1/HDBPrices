import L from "leaflet";
import { useState, useEffect } from "react";
import {
  TrainFront,
  GraduationCap,
  Trees,
  Utensils,
  Layers3,
} from "lucide-react";
import amenities from "./amenities.json";
import places from "./places.json";
import type { Place } from "./PlaceSearch";

const layers = [
  {
    label: "MRT & LRT",
    icon: TrainFront,
    key: "rail",
    letter: "M",
    items: places.filter((p) => p.category.endsWith(" station")),
  },
  {
    label: "Schools",
    icon: GraduationCap,
    key: "school",
    letter: "S",
    items: amenities.filter((p) => p.category.startsWith("School")),
  },
  {
    label: "Hawkers",
    icon: Utensils,
    key: "food",
    letter: "H",
    items: places.filter((p) => p.category.startsWith("Hawker")),
  },
  {
    label: "Parks",
    icon: Trees,
    key: "park",
    letter: "P",
    items: amenities.filter((p) => p.category === "Park"),
  },
];
export function Layers({
  map,
  locate,
}: {
  map: L.Map;
  locate: (p: Place) => void;
}) {
  const [enabled, set] = useState<string[]>([]);
  const [open, toggle] = useState(false);
  useEffect(() => {
    const group = L.layerGroup().addTo(map);
    function draw() {
      group.clearLayers();
      const bounds = map.getBounds().pad(0.06);
      const compact = map.getZoom() < 14;
      for (const l of layers) {
        if (!enabled.includes(l.key)) continue;
        for (const item of l.items) {
          if (!bounds.contains(item)) continue;
          const size = compact ? 10 : 24;
          const icon = L.divIcon({
            className: "poi " + l.key,
            html: compact ? "" : l.letter,
            iconSize: [size, size],
          });
          const text = document.createElement("b");
          text.textContent = item.name;
          const marker = L.marker(item, {
            icon,
            zIndexOffset: compact ? -2000 : 1000,
            riseOnHover: true,
          })
            .bindTooltip(text, { direction: "top", offset: [0, -10] })
            .on("click", () => {
              locate(item);
              toggle(false);
            })
            .addTo(group);
          marker.getElement()?.setAttribute("aria-label", item.name);
        }
      }
    }
    draw();
    map.on("moveend", draw);
    return () => {
      group.remove();
      map.off("moveend", draw);
    };
  }, [map, enabled, locate]);
  return (
    <div className={"layerBar " + (open ? "opened" : "")}>
      <button
        className="layersToggle"
        aria-label="Map layers"
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        <Layers3 />
        {enabled.length || null}
      </button>
      {layers.map((l) => (
        <button
          className={"layerChoice " + l.key}
          key={l.key}
          aria-pressed={enabled.includes(l.key)}
          onClick={() =>
            set(
              enabled.includes(l.key)
                ? enabled.filter((x) => x !== l.key)
                : [...enabled, l.key],
            )
          }
        >
          <l.icon />
          {l.label}
        </button>
      ))}
    </div>
  );
}
