import { fetchResults, useRefresh, OfflineMiss } from "./snapshots";
import { InstallCard, Connection, UpdateNotice } from "./Pwa";
import { Calculator } from "./Calculator";
import { Compare } from "./Compare";
import { Nearby, type NearbyBlock } from "./Nearby";
import { psf } from "./metrics";
import { BlockPanel, type Address } from "./Blocks";
import "./workbench.css";
import { Spark } from "./Spark";
import { useRent, RentPanel, RentFilters, quarterLabel } from "./Rent";
import { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Info,
  House,
  CalendarDays,
  Wallet,
  ChevronDown,
  ChevronRight,
  ArrowLeft,
  RotateCcw,
  ArrowDownUp,
  RefreshCw,
  CircleCheck,
  X,
  SlidersHorizontal,
  MapPin,
} from "lucide-react";
import TownMap from "./Map";
import { nameOf, tier } from "./towns";
import { types, type Results, type Stats } from "./types";
import "@fontsource-variable/instrument-sans";
import "@fontsource-variable/red-hat-text";
import "./style.css";
import { Appearance, useTheme } from "./Theme";
import "./theme.css";
import "./pwa.css";

const count = (n: number) => n.toLocaleString("en-SG");
const price = (n: number) => "$" + count(n);
const date = (m: string) =>
  new Date(m + "-01T12:00Z").toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: "Asia/Singapore",
  });
const flat = (t: string) => (t.includes(" ROOM") ? t[0] + "-room" : nameOf(t));
const defaults = {
  type: "4 ROOM",
  months: "12",
  from: "",
  to: "",
  budget: "",
  psf: "",
  lease: "",
};
const empty: Stats[] = [];

function App() {
  const theme = useTheme();
  const [rental, changeMode] = useState(false);
  const rent = useRent(true);
  const [tab, setTab] = useState("Explore");
  const [comparisonType, changeType] = useState("4-RM");
  const [comparisonTowns, changeTowns] = useState([
    "QUEENSTOWN",
    "BUKIT MERAH",
    "TOA PAYOH",
  ]);
  const [radius, setRadius] = useState(0);
  const [near, publish] = useState<{ name: string; items?: NearbyBlock[] }>({
    name: "",
  });
  const [address, pick] = useState<Address>();
  const chooseBlock = useCallback((a: Address) => {
    setTab("Explore");
    pick(a);
    expand(true);
    select("");
  }, []);
  function switchView(next: boolean) {
    setTab("Explore");
    changeMode(next);
    open("");
    toggle(false);
  }
  const [filters, set] = useState(defaults);
  const [town, select] = useState("");
  const [sort, order] = useState("low");
  const [expanded, expand] = useState(false);
  const [mobileFilters, toggle] = useState(false);
  const [data, show] = useState<Results>();
  const [message, status] = useState("Loading registered sales…");
  const refresh = useRefresh();
  const [reload, retry] = useState(0);
  const [mapReset, resetMap] = useState(0);
  const [popover, open] = useState("");
  const about = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const limited = !rental && !!filters.budget;
  const syncTime = rental ? rent.data?.synced : data?.synced;
  const latest = rental
    ? rent.data && quarterLabel(rent.data.latest)
    : data && date(data.latest);
  const choose = useCallback((t: string) => {
    setTab("Explore");
    pick(undefined);
    select(t);
    expand(true);
    open("");
    toggle(false);
  }, []);
  const reset = () => {
    pick(undefined);
    resetMap((v) => v + 1);
    set(defaults);
    expand(false);
    select("");
    open("");
    toggle(false);
    order("low");
  };
  useEffect(() => {
    const controller = new AbortController();
    let timer: number;
    const load = async () => {
      const params = new URLSearchParams();
      for (const [key, v] of Object.entries({ ...filters, town }))
        if (v) params.set(key, v);
      try {
        const result = await fetchResults("/api/results?" + params, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (result.status === 202) {
          status(
            "Importing registered sales. This page will update automatically.",
          );
          timer = window.setTimeout(load, 4000);
          return;
        }
        if (!result.ok) throw Error();
        const body = await result.json();
        if (controller.signal.aborted) return;
        show(body);
        status("");
        list.current?.scrollTo(0, 0);
      } catch (error) {
        if (!controller.signal.aborted) {
          show(undefined);
          status(
            error instanceof OfflineMiss
              ? "No saved results for these filters."
              : "Couldn’t load sales.",
          );
        }
      }
    };
    status("Loading registered sales…");
    load();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [filters, town, reload, refresh]);
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!(e.target as Element).closest(".field")) open("");
      if (!(e.target as Element).closest("nav,.mobileFilters,.pop"))
        toggle(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        open("");
        toggle(false);
      }
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  const stats = town ? data?.towns.find((t) => t.town === town) : data?.all;
  const towns = [...(data?.towns ?? [])].sort((a, b) =>
    sort === "high"
      ? b.median - a.median
      : sort === "sales"
        ? b.total - a.total
        : sort === "az"
          ? a.town!.localeCompare(b.town!)
          : a.median - b.median,
  );
  const range = filters.from
    ? date(filters.from) + " – " + date(filters.to)
    : filters.months === "all"
      ? "All dates"
      : "Latest " + filters.months + " months";
  const active = popover;
  const [start, startAt] = useState("");
  const [end, endAt] = useState("");
  const reveal = (id: string) => {
    open(active === id ? "" : id);
    startAt(data?.from ?? "");
    endAt(data?.to ?? "");
  };
  return (
    <>
      <svg
        style={{ position: "absolute", height: 0, width: 0 }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="fade" x2="0" y2="1">
            <stop stopColor="#0d9989" stopOpacity=".22" />
            <stop offset="1" stopColor="#0d9989" stopOpacity=".02" />
          </linearGradient>
        </defs>
      </svg>
      <header>
        <div className="logo">
          <svg viewBox="0 0 28 26" fill="white">
            <path d="M2 23V9l7-3v17zm18 0V10l6 3v10z" />
            <path fill="#91ebd7" d="M10.5 23V4l8-3v22z" />
            <path
              stroke="#00655b"
              strokeWidth="2"
              strokeDasharray="2 2"
              d="M5.5 11v10m9-14v14m8.4-6v6"
            />
          </svg>
        </div>
        <h1>HDB Resale Explorer</h1>
        <div className="modes" role="group" aria-label="Price view">
          <button aria-pressed={!rental} onClick={() => switchView(false)}>
            Resale
          </button>
          <button aria-pressed={rental} onClick={() => switchView(true)}>
            Rent
          </button>
        </div>
        {latest && (
          <span className="fresh">
            <i />
            Data through {latest}
          </span>
        )}
        <Appearance {...theme} />
        <button
          className="about"
          onClick={() => about.current?.showModal()}
          aria-label="About"
        >
          <Info /> <span>About</span>
        </button>
      </header>
      <Connection />
      {rental ? (
        <RentFilters
          rent={rent}
          reset={() => {
            select("");
            expand(false);
            resetMap((v) => v + 1);
          }}
        />
      ) : (
        <>
          <button
            className="mobileFilters"
            onClick={() => {
              toggle(!mobileFilters);
              open("");
            }}
            aria-expanded={mobileFilters}
          >
            <SlidersHorizontal />{" "}
            {filters.type === "all" ? "All types" : flat(filters.type)} ·{" "}
            {range} · {limited ? price(+filters.budget) : "Any budget"}
            <ChevronDown />
          </button>
          <nav className={mobileFilters ? "open" : ""} aria-label="Filters">
            <div className="field">
              <House />
              <span>Flat type</span>
              <b>{filters.type === "all" ? "All types" : flat(filters.type)}</b>
              <ChevronDown />
              <select
                aria-label="Flat type"
                value={filters.type}
                onChange={(e) => {
                  open("");
                  set({ ...filters, type: e.target.value });
                }}
              >
                <option value="all">All types</option>
                {types.map((t) => (
                  <option key={t} value={t}>
                    {flat(t)}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <button
                onClick={() => reveal("dates")}
                aria-expanded={active === "dates"}
              >
                <CalendarDays />
                <span>Date range</span>
                <b>{range}</b>
                <ChevronDown />
              </button>
              {active === "dates" && (
                <form
                  className="pop"
                  onSubmit={(e) => {
                    e.preventDefault();
                    set({ ...filters, months: "", from: start, to: end });
                    open("");
                  }}
                >
                  {["3", "6", "12", "24", "all"].map((m) => (
                    <button
                      type="button"
                      key={m}
                      onClick={() => {
                        set({ ...filters, months: m, from: "", to: "" });
                        open("");
                      }}
                    >
                      {m === "all" ? "All dates" : "Latest " + m + " months"}
                    </button>
                  ))}
                  <label>
                    From
                    <input
                      type="month"
                      required
                      min={data?.earliest}
                      max={data?.latest}
                      value={start}
                      onChange={(e) => startAt(e.target.value)}
                    />
                  </label>
                  <label>
                    To
                    <input
                      type="month"
                      required
                      min={start || data?.earliest}
                      max={data?.latest}
                      value={end}
                      onChange={(e) => endAt(e.target.value)}
                    />
                  </label>
                  <button className="apply">Apply dates</button>
                </form>
              )}
            </div>
            <div className="field">
              <button
                onClick={() => reveal("budget")}
                aria-expanded={active === "budget"}
              >
                <Wallet />
                <span>Max budget</span>
                <b>{limited ? price(+filters.budget) : "Any"}</b>
                <ChevronDown />
              </button>
              {active === "budget" && (
                <form
                  className="pop"
                  onSubmit={(e) => {
                    e.preventDefault();
                    set({
                      ...filters,
                      budget: String(
                        Number(new FormData(e.currentTarget).get("amount")),
                      ),
                    });
                    open("");
                  }}
                >
                  {["", "500000", "600000", "700000", "800000", "1000000"].map(
                    (n) => (
                      <button
                        type="button"
                        key={n}
                        onClick={() => {
                          set({ ...filters, budget: n });
                          open("");
                        }}
                      >
                        {n ? price(+n) : "Any budget"}
                      </button>
                    ),
                  )}
                  <label>
                    S$
                    <input
                      name="amount"
                      aria-label="Custom budget"
                      placeholder="Custom amount"
                      type="number"
                      min="1"
                      max="99999999"
                      defaultValue={filters.budget}
                      required
                    />
                  </label>
                  <button className="apply">Apply budget</button>
                </form>
              )}
            </div>
            {(["psf", "lease"] as const).map((key) => (
              <div className="field extra" key={key}>
                <b>
                  {key === "psf"
                    ? filters.psf
                      ? "< $" + filters.psf + " psf"
                      : "All PSF"
                    : filters.lease
                      ? filters.lease + "+ yrs"
                      : "Any lease"}
                </b>
                <ChevronDown />
                <select
                  aria-label={key === "psf" ? "Maximum PSF" : "Remaining lease"}
                  value={filters[key]}
                  onChange={(e) => set({ ...filters, [key]: e.target.value })}
                >
                  <option value="">
                    {key === "psf" ? "All PSF" : "Any lease"}
                  </option>
                  {(key === "psf"
                    ? [500, 650, 750, 850, 950, 1050, 1200, 1500]
                    : [40, 50, 60, 65, 70, 75, 80, 85, 90, 95]
                  ).map((n) => (
                    <option value={n} key={n}>
                      {key === "psf" ? "Under $" + n + " psf" : n + "+ years"}
                    </option>
                  ))}
                </select>
              </div>
            ))}
            <button className="reset" onClick={reset}>
              <RotateCcw />
              Reset
            </button>
            <button
              className="done"
              onClick={() => {
                toggle(false);
                expand(false);
              }}
            >
              Done
            </button>
          </nav>
        </>
      )}
      <main className={rental ? "rental" : limited ? "limited" : ""}>
        <TownMap
          dark={theme.dark}
          radius={radius}
          publish={publish}
          around={(r) => {
            setTab("Explore");
            pick(undefined);
            setRadius(r);
            if (r) {
              select("");
              expand(false);
            }
          }}
          blockQuery={
            rental
              ? rent.quarter
                ? "/api/rents?scope=blocks&type=" +
                  rent.type +
                  "&quarter=" +
                  rent.quarter
                : ""
              : "/api/results?scope=blocks&" +
                new URLSearchParams(
                  Object.entries(filters).filter(([, value]) => !!value),
                ).toString()
          }
          address={address}
          chooseBlock={chooseBlock}
          resetCount={mapReset}
          onSearchFocus={() => {
            setTab("Explore");
            expand(false);
          }}
          onSearch={() => {
            pick(undefined);
            expand(false);
            select("");
          }}
          towns={rental ? rent.towns : (data?.towns ?? empty)}
          rental={rental}
          selected={town}
          choose={choose}
          limited={limited}
        />
        <aside
          className={
            (expanded ? "expanded " : "") +
            (tab === "Explore" ? "" : "analytic")
          }
        >
          <button
            className="handle"
            aria-label={expanded ? "Collapse results" : "Expand results"}
            aria-expanded={expanded}
            onClick={() => {
              if (tab !== "Explore") setTab("Explore");
              expand(!expanded);
            }}
          >
            <i />
          </button>
          <UpdateNotice />
          <div className="workTabs">
            {["Explore", "Compare", "Yield / Buy"].map((t) => (
              <button
                key={t}
                aria-pressed={tab === t}
                onClick={() => {
                  setTab(t);
                  expand(true);
                }}
              >
                {t}
              </button>
            ))}
          </div>
          {tab === "Yield / Buy" ? (
            <Calculator
              address={address}
              initialTown={
                town && town !== "LIM CHU KANG" ? town : "QUEENSTOWN"
              }
              initialType={
                rental
                  ? rent.type
                  : filters.type === "EXECUTIVE"
                    ? "EXEC"
                    : /^[1-5] ROOM$/.test(filters.type)
                      ? filters.type[0] + "-RM"
                      : "4-RM"
              }
            />
          ) : tab === "Compare" ? (
            <Compare
              type={comparisonType}
              change={changeType}
              towns={comparisonTowns}
              select={changeTowns}
            />
          ) : (
            <>
              {address ? (
                <BlockPanel
                  nearby={!!radius}
                  cap={filters.psf}
                  years={filters.lease}
                  rental={rental}
                  rent={rent}
                  address={address}
                  back={() => pick(undefined)}
                  toggle={() => expand(!expanded)}
                />
              ) : radius ? (
                <Nearby
                  limited={limited}
                  radius={radius}
                  {...near}
                  rental={rental}
                  choose={chooseBlock}
                  close={() => setRadius(0)}
                  toggle={() => expand(!expanded)}
                />
              ) : rental ? (
                <RentPanel
                  rent={rent}
                  town={town}
                  choose={choose}
                  back={() => select("")}
                  toggle={() => expand(!expanded)}
                />
              ) : (
                <>
                  <div className="summary">
                    {town && (
                      <button className="back" onClick={() => select("")}>
                        <ArrowLeft />
                        All towns
                      </button>
                    )}
                    <div className="heading" onClick={() => expand(!expanded)}>
                      <h2>{town ? nameOf(town) : "All towns"}</h2>
                      {!town && data && (
                        <span className="badge">{towns.length} towns</span>
                      )}
                      <ChevronDown className="mobileArrow" />
                    </div>
                    {message ? (
                      <div role="status" className="notice">
                        {message}
                        {message.startsWith("Could") && (
                          <button onClick={() => retry(reload + 1)}>
                            Retry
                          </button>
                        )}
                      </div>
                    ) : stats?.total ? (
                      <>
                        <div className="metrics">
                          <div>
                            <span>{town ? "Town" : "Islandwide"} median</span>
                            <strong>{price(stats.median)}</strong>
                            <small>{price(Math.round(stats.psf))} /sq ft</small>
                          </div>
                          <div>
                            <span>Transactions</span>
                            <strong>{count(stats.total)}</strong>
                          </div>
                        </div>
                        {stats.total < 10 && (
                          <div className="warn">
                            Small sample · Fewer than 10 sales
                          </div>
                        )}
                        {limited && (
                          <div className="match">
                            {stats.matched === 0 && (
                              <div>No sales within budget.</div>
                            )}
                            <b>
                              {count(stats.matched)} of {count(stats.total)}{" "}
                              sales within budget
                            </b>
                            <br />
                            Medians include sales above budget.
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="notice">
                        No sales match these filters.{" "}
                        <button onClick={reset}>Reset filters</button>
                      </div>
                    )}
                  </div>
                  {!message && !!stats?.total && (
                    <>
                      <div className="toolbar">
                        {town
                          ? "Recent sales"
                          : sort === "sales"
                            ? "Towns by sales"
                            : sort === "az"
                              ? "Towns"
                              : "Towns by median price"}
                        {!town ? (
                          <label>
                            <ArrowDownUp />
                            {
                              (
                                {
                                  low: "Lowest first",
                                  high: "Highest first",
                                  az: "Town A–Z",
                                  sales: "Most sales",
                                } as Record<string, string>
                              )[sort]
                            }
                            <select
                              aria-label="Sort towns"
                              value={sort}
                              onChange={(e) => order(e.target.value)}
                            >
                              <option value="low">Lowest first</option>
                              <option value="high">Highest first</option>
                              <option value="az">Town A–Z</option>
                              <option value="sales">Most sales</option>
                            </select>
                          </label>
                        ) : (
                          <small>{data?.recent.length} shown</small>
                        )}
                      </div>
                      <div className="list" ref={list}>
                        {town ? (
                          data?.recent.length ? (
                            data.recent.map((s, i) => (
                              <div className="sale" key={i}>
                                <div>
                                  <b>
                                    {s.block} {nameOf(s.street_name)}
                                  </b>
                                  <b>{price(s.price)}</b>
                                </div>
                                <div>
                                  <small>
                                    {flat(s.flat_type)} · {s.area} m² ·{" "}
                                    {price(Math.round(psf(s.price, s.area)))}{" "}
                                    psf · Floors{" "}
                                    {s.storey_range.replace(" TO ", "–")}
                                  </small>
                                  <small>{date(s.month)}</small>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="notice">
                              No sales within budget.
                            </div>
                          )
                        ) : (
                          towns.map((t) => (
                            <button
                              key={t.town}
                              className="row"
                              onClick={() => choose(t.town!)}
                            >
                              <i className={tier(t.median)} />
                              <span>
                                <b>{nameOf(t.town!)}</b>
                                <small>
                                  {limited ? count(t.matched) + " of " : ""}
                                  {count(t.total)} sales
                                  {limited ? " in budget" : ""}
                                  {t.total < 10 ? " · Small sample" : ""}
                                </small>
                              </span>
                              <Spark trend={t.trend} />
                              <strong>{price(t.median)}</strong>
                              <ChevronRight />
                            </button>
                          ))
                        )}
                      </div>
                    </>
                  )}
                </>
              )}
              <button className="viewResults" onClick={() => expand(true)}>
                {address
                  ? "View block history"
                  : radius
                    ? "View nearby blocks"
                    : town
                      ? rental
                        ? "View rent details"
                        : "View recent sales"
                      : "View towns"}
                <ChevronRight />
              </button>
              <footer>
                <span>
                  <CircleCheck />
                  {address
                    ? "Sales & rent approvals"
                    : rental
                      ? "HDB whole-flat monthly rents"
                      : "Registered resale transactions"}
                  {latest && <span className="through">· {latest}</span>}
                </span>
                {syncTime && (
                  <span>
                    <RefreshCw />
                    Last sync{" "}
                    {new Date(syncTime).toLocaleString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                      timeZone: "Asia/Singapore",
                    })}{" "}
                    SGT
                  </span>
                )}
              </footer>
            </>
          )}
        </aside>
      </main>
      <dialog ref={about}>
        <button
          className="close"
          aria-label="Close"
          onClick={() => about.current?.close()}
        >
          <X />
        </button>
        <h2>About the explorer</h2>
        <div className="mobileTheme">
          <b>Appearance</b>
          <Appearance {...theme} />
        </div>
        <InstallCard />
        {rental ? (
          <>
            <p>
              Rent shows HDB’s median monthly rent in Singapore dollars for
              whole flats, by town, flat type and quarter. The range compares
              published town medians. It excludes unavailable figures.
            </p>
            <p>
              HDB withholds some medians for small samples. A dash means no
              reliable median was published. Conflicting records are flagged
              separately. Lines show up to eight consecutive published quarterly
              medians, scaled per town.
            </p>
          </>
        ) : (
          <>
            <p>
              Explore registered HDB resale transactions in Singapore dollars.
              These are recorded sales, not listings or valuations.
            </p>
            {data && (
              <p>
                Data through {date(data.latest)}. Your selection covers{" "}
                {date(data.from)} to {date(data.to)}, inclusive. The latest
                month may be incomplete.
              </p>
            )}
            <p>
              Medians use all sales matching flat type, dates, price per square
              foot and remaining lease at registration. The budget limits recent
              sales and highlights how many qualify. Faded markers have no sales
              within budget.
            </p>
            <p>
              Lines show monthly medians for months with sales, scaled
              separately for each town. Fewer than 10 sales is a small sample.
            </p>
            <p>Prices on the resale map are rounded.</p>
          </>
        )}
        <p>
          <MapPin size={16} /> Zoom to street level for HDB blocks. Sale markers
          follow the filters. Select a block for its full recorded history.
          Coordinates are approximate. Block rents are medians of individual
          approvals for the selected quarter. Town rents are published
          separately.
        </p>
        <p>
          Search zooms to an approximate place. Individual{" "}
          <a href="https://data.gov.sg/datasets/d_c9f57187485a850908655db0e8cfe651/view">
            rental approvals
          </a>{" "}
          are indicative owner declarations. The local directory includes{" "}
          <a href="https://data.gov.sg/datasets/d_8594ae9ff96d0c708bc2af633048edfb/view">
            URA neighbourhoods
          </a>
          ,{" "}
          <a href="https://data.gov.sg/datasets/d_2cc750190544007400b2cfd5d7f53209/view">
            planning areas
          </a>
          ,{" "}
          <a href="https://data.gov.sg/datasets/d_b39d3a0871985372d7e1637193335da5/view">
            LTA stations
          </a>{" "}
          and{" "}
          <a href="https://data.gov.sg/datasets/d_4a086da0a5553be1d89383cd90d07ecd/view">
            NEA hawker centres
          </a>
          . Block and amenity locations use{" "}
          <a href="https://data.gov.sg/datasets/d_16b157c52ed637edd6ba1232e026258d/view">
            HDB buildings
          </a>
          ,{" "}
          <a href="https://data.gov.sg/datasets/d_688b934f82c1059ed0a6993d2a829089/view">
            MOE schools
          </a>{" "}
          and{" "}
          <a href="https://data.gov.sg/datasets/d_0542d48f0991541706b58059381a6eca/view">
            NParks parks
          </a>
          .
        </p>
        <p>
          Source · Housing &amp; Development Board,{" "}
          <a
            target="_blank"
            rel="noreferrer"
            href={
              rental
                ? "https://data.gov.sg/datasets/d_23000a00c52996c55106084ed0339566/view"
                : "https://data.gov.sg/datasets/d_8b84c4ee58e3cfc0ece0d773c8ca6abc/view"
            }
          >
            data.gov.sg
          </a>{" "}
          ·{" "}
          <a
            href="https://data.gov.sg/open-data-licence"
            target="_blank"
            rel="noreferrer"
          >
            Singapore Open Data Licence
          </a>
        </p>
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
