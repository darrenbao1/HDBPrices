import { grossYield } from "./finance";
import { useState } from "react";
import { nameOf } from "./towns";
import { money, useResource } from "./Blocks";
import { quarterLabel } from "./Rent";
export type Summary = {
  town: string;
  q: string;
  sale: number | null;
  psf: number | null;
  rent: number | null;
  n: number | null;
};
export const flatOptions = ["1-RM", "2-RM", "3-RM", "4-RM", "5-RM", "EXEC"];
export const prettyType = (t: string) =>
  t === "EXEC" ? "Executive" : t[0] + "-room";
const colors = ["var(--trend)", "var(--series-blue)", "var(--series-purple)"];
const metrics = { sale: "Resale", psf: "PSF", rent: "Rent" };
type Metric = keyof typeof metrics;
export function Compare({
  type,
  change,
  towns,
  select,
}: {
  type: string;
  change: (s: string) => void;
  towns: string[];
  select: (a: string[]) => void;
}) {
  const { data, failed, retry } = useResource<Summary[]>(
    "/api/compare?type=" + type,
  );
  const [metric, show] = useState<Metric>("sale");
  const [years, range] = useState(3);
  const [q, period] = useState("");
  if (!data)
    return (
      <button className="notice" onClick={retry}>
        {failed ? "Retry comparison" : "Loading quarterly history…"}
      </button>
    );
  const options = [...new Set(data.map((r) => r.town))].sort();
  const dates = [...new Set(data.map((r) => r.q))].slice(-4 * years);
  const active = dates.includes(q) ? q : dates.at(-1)!;
  const values = towns.map((t) =>
    dates.map((d) => data.find((r) => r.q === d && r.town === t)),
  );
  const all = values
    .flatMap((s) => s.map((r) => r?.[metric]))
    .filter((x): x is number => x != null);
  const low = Math.min(...all),
    high = Math.max(...all);
  const x = (i: number) => 54 + (i / Math.max(1, dates.length - 1)) * 247;
  const y = (v: number) => 133 - (114 * (v - low)) / (high - low || 1);
  const fmt = (n: number) =>
    n >= 100000 ? "$" + Math.round(n / 1000) + "k" : money(Math.round(n));
  const index = dates.indexOf(active);
  return (
    <section className="analysisPane">
      <h2>Compare towns</h2>
      <p>Quarterly medians · Through {quarterLabel(dates.at(-1)!)}</p>
      <div className="pair">
        <select
          aria-label="Comparison flat type"
          value={type}
          onChange={(e) => change(e.target.value)}
        >
          {flatOptions.map((t) => (
            <option key={t} value={t}>
              {prettyType(t)}
            </option>
          ))}
        </select>
        <select
          aria-label="Chart period"
          value={years}
          onChange={(e) => range(+e.target.value)}
        >
          {[1, 3, 5, 10].map((n) => (
            <option key={n} value={n}>
              {n === 10 ? "Since 2017" : n + " year" + (n === 1 ? "" : "s")}
            </option>
          ))}
        </select>
      </div>
      {towns.map((t, i) => (
        <label className="townSelect" key={i}>
          <b style={{ color: colors[i] }}>● {i + 1}</b>
          <select
            aria-label={"Town " + (i + 1)}
            value={t}
            onChange={(e) =>
              select(towns.map((v, j) => (j === i ? e.target.value : v)))
            }
          >
            {options.map((v) => (
              <option key={v} disabled={v !== t && towns.includes(v)} value={v}>
                {nameOf(v)}
              </option>
            ))}
          </select>
        </label>
      ))}
      <div className="historyTabs">
        {(Object.keys(metrics) as Metric[]).map((k) => (
          <button key={k} aria-pressed={metric === k} onClick={() => show(k)}>
            {metrics[k]}
          </button>
        ))}
      </div>
      {all.length ? (
        <svg
          className="chart"
          viewBox="0 0 316 160"
          role="img"
          aria-label={metrics[metric] + " by quarter"}
        >
          {[high, (low + high) / 2, low].map((v, i) => (
            <g key={i}>
              <path
                d={"M52 " + y(v) + "H310"}
                stroke="var(--line)"
                strokeDasharray="4 3"
              />
              <text x={0} y={y(v) + 3}>
                {fmt(v)}
              </text>
            </g>
          ))}
          <path
            d={"M" + x(index) + " 8V139"}
            stroke="var(--sub)"
            strokeDasharray="3 3"
          />
          {values.map((series, i) => (
            <g key={i} stroke={colors[i]}>
              {series.map((r, j) => {
                const v = r?.[metric],
                  prev = series[j - 1]?.[metric];
                if (v == null) return null;
                return (
                  <g key={j}>
                    {prev != null && (
                      <line
                        x1={x(j - 1)}
                        y1={y(prev)}
                        x2={x(j)}
                        y2={y(v)}
                        strokeWidth="2"
                      />
                    )}
                    <circle
                      cx={x(j)}
                      cy={y(v)}
                      r={j === index ? 4 : 1.7}
                      fill={j === index ? "var(--surface)" : colors[i]}
                      strokeWidth="2"
                    />
                  </g>
                );
              })}
            </g>
          ))}
          <text x={48} y={154}>
            {quarterLabel(dates[0])}
          </text>
          <text x={310} y={154} textAnchor="end">
            {quarterLabel(dates.at(-1)!)}
          </text>
        </svg>
      ) : (
        <p>No published values in this period.</p>
      )}
      <label className="scrub">
        {quarterLabel(active)}
        <input
          aria-label="Comparison quarter"
          type="range"
          min={0}
          max={dates.length - 1}
          value={index}
          onChange={(e) => period(dates[+e.target.value])}
        />
      </label>
      <table>
        <thead>
          <tr>
            <th>Town</th>
            <th>Sale</th>
            <th>PSF</th>
            <th>Rent</th>
            <th>Yield</th>
          </tr>
        </thead>
        <tbody>
          {towns.map((t, i) => {
            const r = values[i][index];
            return (
              <tr key={t}>
                <th style={{ color: colors[i] }}>
                  {nameOf(t)}
                  <small>
                    {r?.n ?? 0} sales{r?.n && r.n < 10 ? " · Small sample" : ""}
                  </small>
                </th>
                {(["sale", "psf", "rent"] as Metric[]).map((k) => (
                  <td key={k}>{r?.[k] ? money(Math.round(r[k]!)) : "—"}</td>
                ))}
                <td>
                  {r?.sale && r.rent
                    ? grossYield(r.sale, r.rent)!.toFixed(2) + "%"
                    : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p>
        Yield uses annualised monthly rent divided by resale price, before
        costs. All sales for this flat type and quarter. Map filters do not
        apply. Gaps indicate unavailable data.
      </p>
    </section>
  );
}
