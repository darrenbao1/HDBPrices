export function Spark({
  trend,
  label = "Monthly median prices",
}: {
  trend: number[];
  label?: string;
}) {
  if (trend.length < 2) return <span />;
  const min = Math.min(...trend),
    range = Math.max(...trend) - min;
  const points = trend
    .map((p, i) =>
      [
        (i * 80) / (trend.length - 1),
        range ? 23 - (20 * (p - min)) / range : 13,
      ].join(","),
    )
    .join(" ");
  return (
    <svg viewBox="0 0 80 28" className="spark" role="img" aria-label={label}>
      <polygon fill="url(#fade)" points={"0,28 " + points + " 80,28"} />
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle
        cx="80"
        cy={points.split(" ").pop()!.split(",")[1]}
        r="2"
        fill="currentColor"
      />
    </svg>
  );
}
