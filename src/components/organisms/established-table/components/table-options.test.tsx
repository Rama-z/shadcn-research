import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { TTableColumn } from "@/shared";

import { TableOptions } from "./table-options";

type Row = { id: number; name: string; status: string };

const columns: TTableColumn<Row>[] = [
  { key: "id", label: "ID" },
  { key: "name", label: "Name" },
  { key: "status", label: "Status" },
];

describe("TableOptions", () => {
  it("toggles visible columns and applies the draft in order", () => {
    const onOpenChange = vi.fn();
    const onApply = vi.fn();

    render(<TableOptions open onOpenChange={onOpenChange} columns={columns} onApply={onApply} />);

    expect(screen.getByRole("dialog")).toHaveTextContent("Configure Column");
    const checkboxes = screen.getAllByRole("checkbox");
    expect(checkboxes).toHaveLength(3);
    fireEvent.click(checkboxes[0]);
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(onApply).toHaveBeenCalledWith([
      { key: "name", label: "Name" },
      { key: "status", label: "Status" },
    ]);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("resets hidden columns before applying", () => {
    const onApply = vi.fn();

    render(<TableOptions open onOpenChange={vi.fn()} columns={columns} onApply={onApply} />);

    fireEvent.click(screen.getAllByRole("checkbox")[1]);
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(onApply).toHaveBeenCalledWith(columns);
  });

  it("syncs newly supplied columns when props change", () => {
    const onApply = vi.fn();
    const view = render(
      <TableOptions open onOpenChange={vi.fn()} columns={columns.slice(0, 2)} onApply={onApply} />
    );

    view.rerender(<TableOptions open onOpenChange={vi.fn()} columns={columns} onApply={onApply} />);
    expect(screen.getAllByRole("checkbox")).toHaveLength(3);
  });

  it("reorders columns through drag events and ignores a no-op drag", () => {
    const onApply = vi.fn();
    render(<TableOptions open onOpenChange={vi.fn()} columns={columns} onApply={onApply} />);

    const rows = screen
      .getAllByText(/^(ID|Name|Status)$/)
      .map((label) => label.closest("[draggable]"))
      .filter((row): row is HTMLElement => row instanceof HTMLElement);

    fireEvent.dragEnd(rows[0]);
    fireEvent.dragStart(rows[0]);
    fireEvent.dragEnter(rows[0]);
    fireEvent.dragEnd(rows[0]);
    fireEvent.dragStart(rows[0]);
    fireEvent.dragEnter(rows[2]);
    fireEvent.dragEnd(rows[0]);
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(onApply).toHaveBeenCalledWith([
      { key: "name", label: "Name" },
      { key: "status", label: "Status" },
      { key: "id", label: "ID" },
    ]);
  });
});
