import { fetchResults, useRefresh } from "./snapshots";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownUp,
  ArrowLeft,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  House,
  RotateCcw,
} from "lucide-react";
import { nameOf, rentTier } from "./towns";
import { Spark } from "./Spark";

const flatTypes = ["1-RM", "2-RM", "3-RM", "4-RM", "5-RM", "EXEC"];
const flat = (type: string) =>
  type === "EXEC" ? "Executive" : type[0] + "-room";
const price = (value: number) => "$" + value.toLocaleString("en-SG");
export const quarterLabel = (q: string) => q.slice(-2) + " " + q.slice(0, 4);
type Row = {
  quarter: string;
  town: string;
  type: string;
  median: number | null;
  conflict: boolean;
};
type RentalData = {
  latest: string;
  synced: string;
  quarter: string;
  quarters: string[];
  rows: Row[];
};

export function useRent(active: boolean) {
  const [type, setType] = useState("4-RM");
  const [period, setPeriod] = useState("");
  const [data, show] = useState<RentalData>();
  const [failure, setFailure] = useState(false);
  const refresh = useRefresh();
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    let timer: number;
    async function load() {
      try {
        const response = await fetchResults(
          "/api/rents" + (period ? "?quarter=" + period : ""),
          { signal: controller.signal },
        );
        if (controller.signal.aborted) return;
        if (response.status === 202) {
          timer = window.setTimeout(load, 4000);
          return;
        }
        if (!response.ok) throw Error();
        const result = await response.json();
        if (!controller.signal.aborted) show(result);
      } catch {
        if (!controller.signal.aborted) setFailure(true);
      }
    }
    setFailure(false);
    load();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [period, attempt, active, refresh]);
  const quarter = period || data?.latest;
  const rows = useMemo(
    () => (data?.quarter === quarter && !failure ? data?.rows : undefined),
    [data, quarter, failure],
  );
  const towns = useMemo(() => {
    const current = rows?.filter((r) => r.quarter === quarter) ?? [];
    return [...new Set(current.map((r) => r.town))].map((town) => {
      const row = current.find((r) => r.town === town && r.type === type);
      return {
        town,
        median: row?.median ?? null,
        conflict: row?.conflict ?? false,
      };
    });
  }, [rows, type, quarter]);
  return {
    data,
    quarter,
    rows,
    towns,
    failure,
    retry: () => retry((v) => v + 1),
    type,
    setType,
    setPeriod,
  };
}

type Rent = ReturnType<typeof useRent>;
export function RentFilters({
  rent,
  reset,
}: {
  rent: Rent;
  reset: () => void;
}) {
  return (
    <nav className="rentFilters" aria-label="Rental filters">
      <div className="field">
        <House />
        <span>Flat type</span>
        <b>{flat(rent.type)}</b>
        <ChevronDown />
        <select
          aria-label="Flat type"
          value={rent.type}
          onChange={(e) => rent.setType(e.target.value)}
        >
          {flatTypes.map((t) => (
            <option key={t} value={t}>
              {flat(t)}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <CalendarDays />
        <span>Quarter</span>
        <b>{rent.quarter ? quarterLabel(rent.quarter) : "Latest"}</b>
        <ChevronDown />
        <select
          aria-label="Quarter"
          value={rent.quarter ?? ""}
          onChange={(e) => rent.setPeriod(e.target.value)}
        >
          {rent.data?.quarters.map((q) => (
            <option key={q} value={q}>
              {quarterLabel(q)}
            </option>
          ))}
        </select>
      </div>
      <button
        onClick={() => {
          rent.setType("4-RM");
          rent.setPeriod("");
          reset();
        }}
        aria-label="Reset rental view"
        className="reset"
      >
        <RotateCcw />
        <span>Reset</span>
      </button>
    </nav>
  );
}

export function RentPanel({
  rent,
  town,
  choose,
  back,
  toggle,
}: {
  rent: Rent;
  town: string;
  choose: (town: string) => void;
  back: () => void;
  toggle: () => void;
}) {
  const [sort, order] = useState("low");
  const { data, rows, towns, quarter, type } = rent;
  if (!data || !rows || !quarter)
    return (
      <div className="summary">
        <div role="status" className="notice">
          {rent.failure ? (
            <>
              Couldn’t load rents.<button onClick={rent.retry}>Retry</button>
            </>
          ) : (
            "Loading HDB rental data…"
          )}
        </div>
      </div>
    );
  const sorted = [...towns].sort((a, b) => {
    if (sort === "az") return a.town.localeCompare(b.town);
    if (a.median === null || b.median === null)
      return Number(a.median === null) - Number(b.median === null);
    return (a.median - b.median) * (sort === "low" ? 1 : -1);
  });
  const reported = towns.flatMap((t) => (t.median === null ? [] : [t.median]));
  const current = towns.find((t) => t.town === town);
  const unavailable = current?.conflict ? "Conflicting values" : "Unavailable";
  // Keep calendar gaps visible (the source omits 2019-Q4).
  const index = Number(quarter.slice(0, 4)) * 4 + Number(quarter.at(-1)) - 1;
  const periods = Array.from({ length: 8 }, (_, i) => index - i)
    .map((n) => Math.floor(n / 4) + "-Q" + ((n % 4) + 1))
    .filter((q) => q >= data.quarters.at(-1)!);
  const history = (name: string) =>
    periods.map((q) =>
      rows.find((r) => r.quarter === q && r.type === type && r.town === name),
    );
  const trendFor = (name: string) => {
    const series = history(name).reverse();
    return series
      .slice(series.findLastIndex((r) => !r?.median) + 1)
      .map((r) => r!.median!);
  };
  const display = (r?: Row) =>
    r?.median
      ? price(r.median)
      : r?.conflict
        ? "Conflicting values"
        : "Unavailable";
  return (
    <>
      <div className="summary rentSummary">
        {town && (
          <button className="back" onClick={back}>
            <ArrowLeft />
            All towns
          </button>
        )}
        <div className="heading" onClick={toggle}>
          <h2>{town ? nameOf(town) : "Monthly rent"}</h2>
          <span className="badge">{quarterLabel(quarter)}</span>
          <ChevronDown className="mobileArrow" />
        </div>
        {town ? (
          <div className="rentValue">
            <span>{flat(type)} median rent</span>
            <Spark trend={trendFor(town)} label="Quarterly median rents" />
            <strong>
              {current?.median ? price(current.median) + " /mo" : unavailable}
            </strong>
          </div>
        ) : (
          <div className="rentValue">
            <span>
              {reported.length} of {towns.length} towns reporting
            </span>
            <strong>
              {!reported.length
                ? "No published medians"
                : price(Math.min(...reported)) +
                  (Math.max(...reported) !== Math.min(...reported)
                    ? " – " + price(Math.max(...reported))
                    : "") +
                  " /mo"}
            </strong>
          </div>
        )}
      </div>
      {town ? (
        <div className="list rentDetail" key={town + type + quarter}>
          <div className="toolbar">Median monthly rent by flat type</div>
          {flatTypes.map((t) => (
            <button
              key={t}
              className={"rentLine " + (type === t ? "active" : "")}
              onClick={() => rent.setType(t)}
            >
              {flat(t)}
              <b>
                {display(
                  rows.find(
                    (r) =>
                      r.town === town && r.type === t && r.quarter === quarter,
                  ),
                )}
              </b>
            </button>
          ))}
          <div className="toolbar">Previous quarters · {flat(type)}</div>
          {history(town)
            .slice(1)
            .map((r, i) => (
              <div className="rentLine" key={periods[i + 1]}>
                {quarterLabel(periods[i + 1])}
                <b>{display(r)}</b>
              </div>
            ))}
          {periods.length === 1 && (
            <div className="notice">No earlier quarters available.</div>
          )}
        </div>
      ) : (
        <>
          <div className="toolbar">
            {sort === "az" ? "Towns" : "Towns by monthly rent"}
            <label>
              <ArrowDownUp />
              {sort === "az"
                ? "Town A–Z"
                : sort === "low"
                  ? "Lowest first"
                  : "Highest first"}
              <select
                aria-label="Sort towns"
                value={sort}
                onChange={(e) => order(e.target.value)}
              >
                <option value="low">Lowest first</option>
                <option value="high">Highest first</option>
                <option value="az">Town A–Z</option>
              </select>
            </label>
          </div>
          <div className="list" key={type + quarter + sort}>
            {sorted.map((t) => {
              return (
                <button
                  className="row rentRow"
                  key={t.town}
                  onClick={() => choose(t.town)}
                >
                  <i className={rentTier(t.median)} />
                  <span>
                    <b>{nameOf(t.town)}</b>
                    <small>
                      {t.conflict
                        ? "Conflicting values"
                        : t.median
                          ? flat(type)
                          : "Unavailable"}
                    </small>
                  </span>
                  <Spark
                    trend={trendFor(t.town)}
                    label="Quarterly median rents"
                  />
                  <strong>
                    {t.median ? (
                      <>
                        {price(t.median)} <small>/mo</small>
                      </>
                    ) : (
                      "—"
                    )}
                  </strong>
                  <ChevronRight />
                </button>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
