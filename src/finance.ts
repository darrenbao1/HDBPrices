export function grossYield(price: number, rent: number) {
  return price > 0 && rent >= 0 ? (rent * 1200) / price : null;
}
export type Inputs = {
  price: number;
  rent: number;
  down: number;
  rate: number;
  years: number;
  expenses: number;
  upfront: number;
};
export function estimate({
  price,
  rent,
  down,
  rate,
  years,
  expenses,
  upfront,
}: Inputs) {
  if (
    ![price, rent, down, rate, years, expenses, upfront].every(
      Number.isFinite,
    ) ||
    price <= 0 ||
    rent < 0 ||
    down < 0 ||
    down > 100 ||
    rate < 0 ||
    rate > 100 ||
    !Number.isInteger(years) ||
    years < 1 ||
    years > 40 ||
    expenses < 0 ||
    upfront < 0
  )
    return null;
  const deposit = (price * down) / 100;
  const loan = price - deposit;
  const i = rate / 1200;
  const months = years * 12;
  const payment =
    i === 0 ? loan / months : (loan * i) / -Math.expm1(-months * Math.log1p(i));
  let balance = loan,
    interest = 0;
  for (let m = 0; m < Math.min(months, 60); m++) {
    const charge = balance * i;
    interest += charge;
    balance -= payment - charge;
  }
  const principal = loan - Math.max(0, balance);
  const buyerCost = interest + expenses * 60 + upfront;
  return {
    gross: grossYield(price, rent)!,
    payment,
    deposit,
    monthly: payment + expenses,
    principal,
    interest,
    buyerCost,
    rentCost: rent * 60,
    difference: payment + expenses - rent,
  };
}
