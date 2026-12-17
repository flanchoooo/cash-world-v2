import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { Workspace } from "../lib/workspaces";

export function Overview({
  items,
  summary,
}: {
  items: Workspace[];
  summary: ReactNode;
}) {
  return (
    <div className="reports-page">
      <div className="page-heading reports-heading">
        <h1>Remittance overview</h1>
        <p>All-time collections, charges and payout status.</p>
      </div>
      <div className="remittance-actions">
        {items
          .filter((w) => w.id !== "overview")
          .map((w) => (
            <Link key={w.id} className="report-type-card" to={`/${w.id}`}>
              <w.icon size={21} />
              <span>
                <strong>{w.name}</strong>
                <small>{w.description}</small>
              </span>
            </Link>
          ))}
      </div>
      {summary}
    </div>
  );
}
