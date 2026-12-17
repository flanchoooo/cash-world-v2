import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/session";
import type { Row } from "../lib/operations";
import { DataTable } from "./Operations";
export function BankingSummary() {
  const q = useQuery({
    queryKey: ["dashboard"],
    queryFn: () =>
      api<{
        pendingRemittances: number;
        remittanceTotals: Row[];
      }>("/api/admin/workspace/dashboard"),
    refetchInterval: 60000,
  });
  if (q.isPending)
    return (
      <section className="records-panel records-empty">
        Loading remittance totals…
      </section>
    );
  if (q.isError)
    return (
      <p role="alert" className="operation-error">
        Remittance totals unavailable.{" "}
        <button onClick={() => void q.refetch()}>Retry</button>
      </p>
    );
  const totals = q.data.remittanceTotals ?? [];
  const sum = (key: string) =>
    totals.reduce((n, row) => n + Number(row[key]), 0);
  return (
    <section className="records-panel dashboard-panel">
      <div className="banking-metrics">
        {[
          ["Remittances", sum("orders")],
          ["Paid out", sum("paid")],
          ["Collection currencies", totals.length],
          ["Awaiting payout", q.data.pendingRemittances],
        ].map(([label, value]) => (
          <section key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </section>
        ))}
      </div>
      <div className="records-section-heading">
        <h2>Collections by currency</h2>
      </div>
      <DataTable
        rows={totals}
        columns={[
          ["currency", "Currency"],
          ["orders", "Remittances"],
          ["collected", "Total collected"],
          ["charges", "Charges"],
          ["principal", "Amount before FX"],
        ]}
      />
    </section>
  );
}
