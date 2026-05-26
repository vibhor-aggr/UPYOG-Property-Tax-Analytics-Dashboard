type KpiCardProps = {
  label: string;
  value: string;
  tone: 'blue' | 'green' | 'red' | 'amber';
};

export function KpiCard({ label, value, tone }: KpiCardProps) {
  return (
    <article className={`kpi-card ${tone}`}>
      <p>{label}</p>
      <strong>{value}</strong>
    </article>
  );
}

