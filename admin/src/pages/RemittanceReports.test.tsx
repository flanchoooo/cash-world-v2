import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { api, apiBlob } from "../lib/session";
import { RemittanceReports } from "./RemittanceReports";

vi.mock("../lib/session", () => ({ api: vi.fn(), apiBlob: vi.fn() }));

it("applies the same inclusive RBZ range to the table and exports", async () => {
  vi.mocked(api).mockResolvedValue({
    rows: [],
    columns: [],
    from: "2026-12-15T22:00:00Z",
    to: "2026-12-17T22:00:00Z",
  });
  vi.mocked(apiBlob).mockRejectedValue(new Error("Test download"));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RemittanceReports />
    </QueryClientProvider>,
  );
  const change = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  change("End date", "2026-12-17");
  change("Start date", "2026-12-18");
  expect(screen.getByRole("alert")).toHaveTextContent("End date");
  expect(screen.getByRole("button", { name: "CSV" })).toBeDisabled();
  change("Start date", "2026-12-16");
  const query = "?type=RBZ&startDate=2026-12-16&endDate=2026-12-17";
  await waitFor(() =>
    expect(api).toHaveBeenCalledWith("/api/admin/remittance-reports" + query),
  );
  for (const name of ["CSV", "PDF"]) {
    const button = screen.getByRole("button", { name });
    await waitFor(() => expect(button).toBeEnabled());
    fireEvent.click(button);
    expect(apiBlob).toHaveBeenCalledWith(
      "/api/admin/remittance-reports/export" + query + "&format=" + name,
    );
  }
  await screen.findByText("Test download");
});
