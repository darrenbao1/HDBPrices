import { useState } from "react";
import { estimate, type Inputs } from "./finance";
import { useResource, money, type Address } from "./Blocks";
import { flatOptions, prettyType, type Summary } from "./Compare";
import { nameOf } from "./towns";
import { quarterLabel } from "./Rent";

const labels: Record<keyof Inputs, string> = {
  price: "Purchase price ($)",
  rent: "Monthly rent ($)",
  down: "Down payment (%)",
  rate: "Annual interest (%)",
  years: "Loan term (years)",
  expenses: "Owner costs ($/mo)",
  upfront: "One-off costs ($)",
};
const fmt = (value: number) => money(Math.round(value));
export function Calculator({
  address,
  initialTown,
  initialType,
}: {
  address?: Address;
  initialTown: string;
  initialType: string;
}) {
  const [type, set] = useState(initialType);
  const [town, select] = useState(initialTown);
  const { data, failed, retry } = useResource<Summary[]>(
    "/api/compare?type=" + type,
  );
  const block = useResource<{
    sales: { month: string; town: string; flat_type: string; price: number }[];
    leases: { town: string }[];
  }>(address ? "/api/block/" + address.postal : "");
  const [useBlock, local] = useState(!!address);
  const [edit, update] = useState<Partial<Record<keyof Inputs, string>>>({});
  if (!data || (useBlock && !block.data))
    return (
      <button
        className="notice"
        onClick={() => {
          retry();
          block.retry();
        }}
      >
        {failed || block.failed
          ? "Retry loading comparison"
          : "Loading benchmark…"}
      </button>
    );
  const latest = data.at(-1)!.q;
  const blockTown = block.data?.sales[0]?.town ?? block.data?.leases[0]?.town;
  const selected = useBlock ? blockTown : town;
  const benchmark = data.find((r) => r.q === latest && r.town === selected);
  const sales =
    block.data?.sales
      .filter(
        (s) =>
          s.flat_type === (type === "EXEC" ? "EXECUTIVE" : type[0] + " ROOM") &&
          s.month.slice(0, 4) + "-Q" + Math.ceil(+s.month.slice(-2) / 3) ===
            latest,
      )
      .map((s) => s.price)
      .sort((a, b) => a - b) ?? [];
  const n = sales.length;
  const median = n
    ? (sales[Math.floor(n / 2)] + sales[Math.floor((n - 1) / 2)]) / 2
    : null;
  const base = {
    price: (useBlock && median ? median : benchmark?.sale) ?? "",
    rent: benchmark?.rent ?? "",
    down: 25,
    rate: 3,
    years: 25,
    expenses: 0,
    upfront: 0,
  };
  const fields = Object.keys(labels) as (keyof Inputs)[];
  const values = { ...base, ...edit };
  const calc = estimate(
    Object.fromEntries(
      fields.map((k) => [k, values[k] === "" ? NaN : Number(values[k])]),
    ) as Inputs,
  );
  const price = Number(values.price);
  const rent = Number(values.rent);
  return (
    <section className="analysisPane calculator">
      <h2>Rent vs buy</h2>
      <p>
        Starting values · {quarterLabel(latest)} ·{" "}
        {useBlock && median
          ? "Block median (" +
            n +
            " sales" +
            (n < 10 ? ", small sample" : "") +
            ")"
          : "Town resale median"}{" "}
        and {selected ? nameOf(selected) : "town"} whole-flat rent. Enter
        missing values manually.
      </p>
      <div className="pair">
        <select
          aria-label="Benchmark town"
          value={useBlock ? "block" : town}
          onChange={(e) => {
            const t = e.target.value;
            local(t === "block");
            if (t !== "block") select(t);
            update({});
          }}
        >
          {address && (
            <option value="block">
              Blk {address.block} {nameOf(address.street_name)}
            </option>
          )}
          {data
            .filter((r) => r.q === latest)
            .map((r) => (
              <option value={r.town} key={r.town}>
                {nameOf(r.town)}
              </option>
            ))}
        </select>
        <select
          aria-label="Calculator flat type"
          value={type}
          onChange={(e) => {
            set(e.target.value);
            update({});
          }}
        >
          {flatOptions.map((t) => (
            <option key={t} value={t}>
              {prettyType(t)}
            </option>
          ))}
        </select>
      </div>
      <div className="pair">
        {fields.map((k) => (
          <label key={k}>
            {labels[k]}
            <input
              type="number"
              min="0"
              step="any"
              placeholder="Enter amount"
              value={values[k]}
              onChange={(e) => update({ ...edit, [k]: e.target.value })}
            />
          </label>
        ))}
        <button className="reset" onClick={() => update({})}>
          Reset inputs
        </button>
      </div>
      {calc ? (
        <div aria-live="polite">
          <div className="benchmark">
            <small>Estimated gross rental yield</small>
            <strong>{calc.gross.toFixed(2)}%</strong>12 × {money(rent)} ÷{" "}
            {money(price)}
          </div>
          <h3>Monthly cash outflow</h3>
          <Metric title="Mortgage" value={calc.payment} />
          <Metric title="Buy including owner costs" value={calc.monthly} />
          <Metric title="Rent" value={rent} />
          <Metric
            title={calc.difference >= 0 ? "Extra to buy" : "Extra to rent"}
            value={Math.abs(calc.difference)}
          />
          <h3>Five-year comparison</h3>
          <Metric title="Initial down payment" value={calc.deposit} />
          <Metric title="Principal repaid" value={calc.principal} />
          <Metric title="Interest paid" value={calc.interest} />
          <Metric
            title="Buying costs excluding equity"
            value={calc.buyerCost}
          />
          <Metric title="Rent paid" value={calc.rentCost} />
        </div>
      ) : (
        <div className="notice">
          Enter a positive price, nonnegative costs and rent, 0–100% rates and
          1–40 whole years.
        </div>
      )}
      <p>
        Illustrative fixed monthly payments and constant rent. Include tax,
        upkeep and fees in the cost fields. Buying costs include interest, owner
        costs and one-off costs. Excludes changes in property value, grants, CPF
        effects and investment returns. Gross yield is before expenses and
        vacancies.
      </p>
    </section>
  );
}
function Metric({ title, value }: { title: string; value: number }) {
  return (
    <div className="rentLine">
      {title}
      <b>{fmt(value)}</b>
    </div>
  );
}
