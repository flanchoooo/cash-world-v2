import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it } from "vitest";
import { Overview } from "./Overview";
import { canAccess, remittanceWorkspaces } from "../lib/workspaces";

it("only links to remittance workspaces", () => {
  render(
    <MemoryRouter>
      <Overview items={remittanceWorkspaces} summary={null} />
    </MemoryRouter>,
  );
  expect(
    screen.getAllByRole("link").map((link) => link.getAttribute("href")),
  ).toEqual(["/remittances", "/cash-out", "/remittance-reports"]);
});

it("respects the corporate workspace permissions", () => {
  const items = remittanceWorkspaces.filter((w) =>
    canAccess(w.id, "CORPORATE_ADMIN"),
  );
  render(
    <MemoryRouter>
      <Overview items={items} summary={null} />
    </MemoryRouter>,
  );
  expect(screen.getAllByRole("link")).toHaveLength(1);
  expect(screen.getByRole("link")).toHaveAttribute("href", "/remittances");
});
