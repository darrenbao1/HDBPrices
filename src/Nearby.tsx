import { ChevronDown, ChevronRight, X } from "lucide-react";
import { money, type Address, type Block } from "./Blocks";
import { nameOf, rentTier, tier } from "./towns";
export type NearbyBlock = Block & { distance: number };
export const rangeText = (r: number) =>
  r >= 1000 ? r / 1000 + " km" : r + " m";
export function Nearby({
  radius,
  items,
  name,
  total,
  limited,
  rental,
  choose,
  close,
  toggle,
}: {
  radius: number;
  total?: number;
  limited: boolean;
  items?: NearbyBlock[];
  name: string;
  rental: boolean;
  choose: (b: Address) => void;
  close: () => void;
  toggle: () => void;
}) {
  return (
    <>
      <div className="summary nearby">
        <div className="heading" onClick={toggle}>
          <h2>
            {rangeText(radius)} from {name}
          </h2>
          <ChevronDown className="mobileArrow" />
          <button
            aria-label="Clear radius"
            onClick={(e) => {
              e.stopPropagation();
              close();
            }}
          >
            <X />
          </button>
        </div>
        <div>
          {items
            ? items.length +
              " blocks · " +
              items.reduce((n, x) => n + x.matched, 0).toLocaleString("en-SG") +
              (limited
                ? " of " +
                  total?.toLocaleString("en-SG") +
                  " sales within budget"
                : rental
                  ? " rent approvals"
                  : " sales")
            : "Loading blocks…"}
        </div>
        <small>Straight-line distance · Approximate block centres</small>
      </div>
      <div className="toolbar">
        Nearest blocks first
        <span>{rental ? "Median /mo" : "Median price"}</span>
      </div>
      <div className="list" key={name + radius + rental}>
        {items?.length === 0 && (
          <p className="notice">
            No matching blocks. Try a wider radius or change filters.
          </p>
        )}
        {items?.map((b) => (
          <button
            key={b.postal}
            className="row nearRow"
            onClick={() => choose(b)}
          >
            <i className={rental ? rentTier(b.median) : tier(b.median)} />
            <span>
              <b>
                {b.block} {nameOf(b.street_name)}
              </b>
              <small>
                {Math.round(b.distance)} m ·{" "}
                {b.matched !== b.total ? b.matched + " of " : ""}
                {b.total} {rental ? "approvals" : "sales"}
              </small>
            </span>
            <strong>{money(b.median)}</strong>
            <ChevronRight />
          </button>
        ))}
      </div>
    </>
  );
}
