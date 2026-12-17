import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Banknote,
  CalendarDays,
  Download,
  FileChartColumn,
  FileText,
  Hourglass,
  Landmark,
  LoaderCircle,
  ReceiptText,
} from "lucide-react";
import { DataTable } from "../components/Operations";
import { api, apiBlob } from "../lib/session";
import type { Row } from "../lib/operations";

type ReportType =
  | "RBZ"
  | "INCOME_BY_CURRENCY"
  | "PENDING_CASHOUT_BY_CURRENCY"
  | "CASHED_OUT_BY_CURRENCY"
  | "DAY_END";
type Period = "DAY" | "WEEK" | "MONTH";
type Report = {
  type: ReportType;
  title: string;
  period: Period | "RANGE";
  anchor: string;
  from: string;
  to: string;
  columns: { key: string; label: string }[];
  rows: Row[];
};

const reports: {
  type: ReportType;
  label: string;
  description: string;
  icon: typeof Landmark;
}[] = [
  {
    type: "RBZ",
    label: "RBZ report",
    description: "Detailed sender, recipient, FX and order audit data.",
    icon: Landmark,
  },
  {
    type: "INCOME_BY_CURRENCY",
    label: "Platform income",
    description: "Charges and collections grouped by sender currency.",
    icon: Banknote,
  },
  {
    type: "PENDING_CASHOUT_BY_CURRENCY",
    label: "Pending cash-outs",
    description: "Available payout orders grouped by payout currency.",
    icon: Hourglass,
  },
  {
    type: "CASHED_OUT_BY_CURRENCY",
    label: "Cashed-out orders",
    description: "Completed payout orders grouped by payout currency.",
    icon: ReceiptText,
  },
  {
    type: "DAY_END",
    label: "Day-end",
    description: "Teller remittance and cash-out totals by currency.",
    icon: FileChartColumn,
  },
];

function localDate() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Africa/Harare",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function RemittanceReports() {
  const [type, setType] = useState<ReportType>("RBZ");
  const [period, setPeriod] = useState<Period>("DAY");
  const [anchor, setAnchor] = useState(localDate);
  const [downloading, setDownloading] = useState<"CSV" | "PDF" | null>(null);
  const [downloadError, setDownloadError] = useState("");
  const [startDate, setStartDate] = useState(localDate);
  const [endDate, setEndDate] = useState(localDate);
  const range = type === "RBZ";
  const invalid = range
    ? !startDate || !endDate || startDate > endDate
    : !anchor;
  const params = range
    ? new URLSearchParams({ type, startDate, endDate })
    : new URLSearchParams({ type, period, anchor });
  const query = useQuery({
    queryKey: ["remittance-report", params.toString()],
    enabled: !invalid,
    queryFn: () => api<Report>(`/api/admin/remittance-reports?${params}`),
  });

  async function download(format: "CSV" | "PDF") {
    setDownloading(format);
    setDownloadError("");
    try {
      const exportParams = new URLSearchParams(params);
      exportParams.set("format", format);
      const blob = await apiBlob(
        `/api/admin/remittance-reports/export?${exportParams}`,
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${type.toLowerCase().replaceAll("_", "-")}-${range ? startDate + "-to-" + endDate : anchor}.${format.toLowerCase()}`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setDownloadError(
        error instanceof Error
          ? error.message
          : "The report could not be downloaded.",
      );
    } finally {
      setDownloading(null);
    }
  }

  return (
    <div className="reports-page">
      <div className="page-heading reports-heading">
        <div className="breadcrumb">Payments / Remittance reports</div>
        <h1>Remittance reports</h1>
        <p>Regulatory, income, cash-out and teller reporting in one place.</p>
      </div>

      <div className="report-type-grid">
        {reports.map((report) => (
          <button
            key={report.type}
            className={`report-type-card ${type === report.type ? "active" : ""}`}
            onClick={() => setType(report.type)}
          >
            <report.icon size={20} />
            <span>
              <strong>{report.label}</strong>
              <small>{report.description}</small>
            </span>
          </button>
        ))}
      </div>

      <section className="report-panel">
        <div className="report-toolbar">
          <div className="report-title">
            <span className="report-title-icon">
              <FileChartColumn size={21} />
            </span>
            <div>
              <span>SELECTED REPORT</span>
              <h2>
                {query.data?.title ??
                  reports.find((r) => r.type === type)?.label}
              </h2>
            </div>
          </div>
          <div className="report-filters">
            {range ? (
              <>
                <label>
                  <span>Start date</span>
                  <div className="report-date-input">
                    <CalendarDays size={16} />
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      required
                    />
                  </div>
                </label>
                <label>
                  <span>End date</span>
                  <div className="report-date-input">
                    <CalendarDays size={16} />
                    <input
                      type="date"
                      value={endDate}
                      min={startDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      required
                    />
                  </div>
                </label>
              </>
            ) : (
              <>
                <label>
                  <span>Period</span>
                  <select
                    value={period}
                    onChange={(e) => setPeriod(e.target.value as Period)}
                  >
                    <option value="DAY">Day</option>
                    <option value="WEEK">Week</option>
                    <option value="MONTH">Month</option>
                  </select>
                </label>
                <label>
                  <span>Reporting date</span>
                  <div className="report-date-input">
                    <CalendarDays size={16} />
                    <input
                      type="date"
                      value={anchor}
                      onChange={(e) => setAnchor(e.target.value)}
                    />
                  </div>
                </label>
              </>
            )}
            <div className="report-downloads">
              <button
                className="button secondary"
                disabled={!!downloading || invalid || !query.isSuccess}
                onClick={() => void download("CSV")}
              >
                {downloading === "CSV" ? (
                  <LoaderCircle className="spin" size={16} />
                ) : (
                  <Download size={16} />
                )}
                CSV
              </button>
              <button
                className="button primary"
                disabled={!!downloading || invalid || !query.isSuccess}
                onClick={() => void download("PDF")}
              >
                {downloading === "PDF" ? (
                  <LoaderCircle className="spin" size={16} />
                ) : (
                  <FileText size={16} />
                )}
                PDF
              </button>
            </div>
          </div>
        </div>

        {!invalid && query.data && (
          <div className="report-period-summary">
            <span>
              {query.data.rows.length} report row
              {query.data.rows.length === 1 ? "" : "s"}
            </span>
            <span>
              {new Date(query.data.from).toLocaleDateString("en-GB", {
                timeZone: "Africa/Harare",
              })}{" "}
              –{" "}
              {new Date(Date.parse(query.data.to) - 1).toLocaleDateString(
                "en-GB",
                { timeZone: "Africa/Harare" },
              )}{" "}
              (Harare, inclusive)
            </span>
          </div>
        )}
        {(query.error || downloadError) && (
          <p className="operation-error" role="alert">
            {downloadError ||
              (query.error instanceof Error
                ? query.error.message
                : "The report could not be loaded.")}
          </p>
        )}
        {invalid ? (
          <p role="alert" className="operation-error">
            {range
              ? "Select both dates. End date must be on or after start date."
              : "Select a reporting date."}
          </p>
        ) : query.isLoading ? (
          <div className="report-loading">
            <LoaderCircle className="spin" /> Loading report…
          </div>
        ) : (
          <DataTable
            rows={query.data?.rows ?? []}
            columns={(query.data?.columns ?? []).map((column) => [
              column.key,
              column.label,
            ])}
          />
        )}
      </section>
    </div>
  );
}
