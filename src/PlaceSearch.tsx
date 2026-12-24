import { useEffect, useRef, useState } from "react";
import { Search, MapPin, X } from "lucide-react";
import amenities from "./amenities.json";
import places from "./places.json";

import { useResource, type Address } from "./Blocks";
import { nameOf } from "./towns";
export type Place = (typeof places)[number] & { address?: Address };

const aliases: Record<string, string> = {
  amk: "Ang Mo Kio",
  cck: "Choa Chu Kang",
  bb: "Bukit Batok",
  bp: "Bukit Panjang",
  tpy: "Toa Payoh",
  je: "Jurong East",
  jw: "Jurong West",
  nus: "National University of Singapore",
  sgh: "Singapore General Hospital",
  mbs: "Marina Bay Sands",
  cbd: "Downtown Core",
  "serangoon gardens": "Serangoon Garden",
  "orchard road": "Orchard",
  "tiong bahru road": "Tiong Bahru",
  "tiong bahru rd": "Tiong Bahru",
};
const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const index = [...places, ...amenities].map((place) => ({
  place,
  key: normalize(place.name),
  station: /[ML]RT station/.test(place.category),
}));

function matches(input: string) {
  const raw = input.trim().toLowerCase().replace(/\s+/g, " ");
  const expanded = Object.hasOwn(aliases, raw)
    ? aliases[raw]
    : raw.replace(
        /^([a-z]+) (mrt|lrt)/,
        (_, area, line) =>
          (Object.hasOwn(aliases, area) ? aliases[area] : area) + " " + line,
      );
  const q = normalize(expanded);
  if (!q) return [];
  return index
    .flatMap(({ key, place, station }) => {
      const exact =
        key === q ||
        (station &&
          (key + "station" === q || key.slice(0, -3) + "station" === q));
      const rank = exact
        ? 0
        : key.startsWith(q)
          ? 1
          : key.includes(q)
            ? 2
            : /^\d{6}$/.test(q) && place.category.endsWith(q)
              ? 3
              : 4;
      return rank < 4 ? [{ place, rank }] : [];
    })
    .sort(
      (a, b) => a.rank - b.rank || a.place.name.length - b.place.name.length,
    )
    .slice(0, 7)
    .map((x) => x.place);
}

export default function PlaceSearch({
  selected,
  onSelect,
  onFocus,
}: {
  selected?: Place;
  onSelect: (place?: Place) => void;
  onFocus: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(selected?.name ?? "");
  const [show, setShow] = useState(false);
  const [active, setActive] = useState(0);
  const [query, setQuery] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 180);
    return () => clearTimeout(timer);
  }, [text]);
  const { data, failed } = useResource<Address[]>(
    show && query.length >= 2
      ? "/api/address?q=" + encodeURIComponent(query)
      : "",
  );
  const results: Place[] = [
    ...matches(text),
    ...(query === text.trim() ? (data ?? []) : []).map((a) => ({
      name: a.block + " " + nameOf(a.street_name),
      category: "HDB block · " + a.postal,
      lat: a.lat,
      lng: a.lng,
      zoom: 17,
      address: a,
    })),
  ];
  const indexActive = active < results.length ? active : 0;
  const [enter, submit] = useState("");
  useEffect(() => {
    if (!show || !enter || text !== enter) return;
    if (results.length) {
      submit("");
      choose(results[0]);
    }
  }, [enter, show, data, text]);
  const open = show && !!text.trim();
  useEffect(() => {
    if (open) list.current?.scrollTo(0, 0);
  }, [text, open]);
  const close = () => {
    submit("");
    setShow(false);
    setActive(0);
  };
  function choose(place: Place) {
    onSelect(place);
    setText(place.name);
    close();
    input.current?.blur();
  }
  return (
    <div
      className="placeSearch"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close();
      }}
    >
      <div className="searchBox">
        <Search size={19} aria-hidden="true" />
        <input
          ref={input}
          autoComplete="off"
          spellCheck={false}
          role="combobox"
          aria-label="Search Singapore places"
          placeholder="Search places, MRT or HDB blocks"
          enterKeyHint="search"
          aria-expanded={open}
          aria-controls="place-suggestions"
          aria-autocomplete="list"
          aria-activedescendant={
            open && results[active] ? "place-" + active : undefined
          }
          value={text}
          onFocus={(e) => {
            onFocus();
            setShow(true);
            e.target.select();
          }}
          onClick={() => setShow(true)}
          onChange={(e) => {
            submit("");
            setText(e.target.value);
            setShow(true);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === "Escape") {
              close();
              setText(selected?.name ?? "");
              input.current?.blur();
            }
            if (e.key === "Enter") {
              e.preventDefault();
              if (results[indexActive]) choose(results[indexActive]);
              else {
                setShow(true);
                submit(text);
              }
            }
            if (
              (e.key === "ArrowDown" || e.key === "ArrowUp") &&
              results.length
            ) {
              e.preventDefault();
              const next =
                (active + (e.key === "ArrowDown" ? 1 : -1) + results.length) %
                results.length;
              setShow(true);
              setActive(next);
              document
                .getElementById("place-" + next)
                ?.scrollIntoView({ block: "nearest" });
            }
          }}
        />
        {(text || selected) && (
          <button
            aria-label="Clear place search"
            onClick={() => {
              setText("");
              close();
              onSelect();
              input.current?.focus();
            }}
          >
            <X />
          </button>
        )}
      </div>
      <div ref={list} className="suggestions" hidden={!open}>
        <ul
          id="place-suggestions"
          role="listbox"
          aria-label="Place suggestions"
        >
          {results.map((p, i) => (
            <li
              key={p.name + i}
              id={"place-" + i}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(p)}
            >
              <MapPin size={18} aria-hidden="true" />
              <div>
                <b>{p.name}</b>
                <small>{p.category}</small>
              </div>
            </li>
          ))}
        </ul>
        {open && !results.length && (
          <p role="status">
            {text.trim().length >= 2 &&
            (text.trim() !== query || (!data && !failed))
              ? "Searching addresses…"
              : failed
                ? "Address lookup unavailable."
                : "No places found. Try a neighbourhood, town or MRT station."}
          </p>
        )}
      </div>
    </div>
  );
}
