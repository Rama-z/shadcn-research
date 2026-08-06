import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { Checkbox } from "./checkbox";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "./sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";

describe("interactive UI components", () => {
  it("changes a checkbox value", () => {
    const onCheckedChange = vi.fn();
    render(<Checkbox aria-label="Enable feature" onCheckedChange={onCheckedChange} />);

    const checkbox = screen.getByRole("checkbox", { name: "Enable feature" });
    fireEvent.click(checkbox);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it("selects an option from the Radix select", () => {
    render(
      <Select defaultValue="one">
        <SelectTrigger aria-label="Pick an option">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="one">One</SelectItem>
          <SelectItem value="two">Two</SelectItem>
        </SelectContent>
      </Select>
    );

    const trigger = screen.getByRole("combobox", { name: "Pick an option" });
    expect(trigger).toHaveTextContent("One");
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("option", { name: "Two" }));
    expect(trigger).toHaveTextContent("Two");
  });

  it("supports dropdown item and checkbox interactions", () => {
    const onItemSelect = vi.fn();
    const onCheckedChange = vi.fn();
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>Open actions</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={onItemSelect}>Refresh</DropdownMenuItem>
          <DropdownMenuCheckboxItem checked={false} onCheckedChange={onCheckedChange}>
            Include archived
          </DropdownMenuCheckboxItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );

    fireEvent.pointerDown(screen.getByRole("button", { name: "Open actions" }), { button: 0 });
    fireEvent.click(screen.getByRole("menuitem", { name: "Refresh" }));
    expect(onItemSelect).toHaveBeenCalled();

    fireEvent.pointerDown(screen.getByRole("button", { name: "Open actions" }), { button: 0 });
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Include archived" }));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it("opens a popover and switches tabs", () => {
    render(
      <>
        <Popover>
          <PopoverTrigger>Open details</PopoverTrigger>
          <PopoverContent>Details content</PopoverContent>
        </Popover>
        <Tabs defaultValue="overview">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>
          <TabsContent value="overview">Overview content</TabsContent>
          <TabsContent value="history">History content</TabsContent>
        </Tabs>
      </>
    );

    expect(screen.queryByText("Details content")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Open details" }));
    expect(screen.getByText("Details content")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Open details" }));

    expect(screen.getByText("Overview content")).toBeInTheDocument();
    const historyTab = screen.getByRole("tab", { name: "History" });
    fireEvent.mouseDown(historyTab);
    fireEvent.click(historyTab);
    expect(screen.getByText("History content")).toBeInTheDocument();
  });

  it("opens and closes a sheet", () => {
    render(
      <Sheet>
        <SheetTrigger>Open panel</SheetTrigger>
        <SheetContent>
          <SheetTitle>Panel title</SheetTitle>
          <SheetDescription>Panel description</SheetDescription>
          <SheetClose>Close panel</SheetClose>
        </SheetContent>
      </Sheet>
    );

    fireEvent.click(screen.getByRole("button", { name: "Open panel" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Panel title");
    fireEvent.click(screen.getByRole("button", { name: "Close panel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
