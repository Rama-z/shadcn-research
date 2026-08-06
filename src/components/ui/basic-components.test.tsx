import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Avatar, AvatarFallback } from "./avatar";
import { Badge } from "./badge";
import { Button } from "./button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./card";
import { Input } from "./input";
import { Label } from "./label";
import { Separator } from "./separator";
import { Skeleton } from "./skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./table";

describe("basic UI components", () => {
  it("renders button loading state and asChild content", () => {
    render(
      <>
        <Button isLoading>Saving</Button>
        <Button asChild>
          <a href="/settings">Settings</a>
        </Button>
      </>
    );

    expect(screen.getByRole("button", { name: "Saving" })).toBeDisabled();
    expect(screen.getByRole("link", { name: "Settings" })).toHaveAttribute("href", "/settings");
  });

  it("renders avatar fallback and badge variants", () => {
    render(
      <>
        <Avatar>
          <AvatarFallback>AE</AvatarFallback>
        </Avatar>
        <Badge variant="success">Connected</Badge>
      </>
    );

    expect(screen.getByText("AE")).toBeInTheDocument();
    expect(screen.getByText("Connected")).toHaveClass("bg-emerald-500/15");
  });

  it("composes a card with content and footer", () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle>Summary</CardTitle>
          <CardDescription>Current status</CardDescription>
        </CardHeader>
        <CardContent>98%</CardContent>
        <CardFooter>Updated now</CardFooter>
      </Card>
    );

    expect(screen.getByRole("heading", { name: "Summary" })).toBeInTheDocument();
    expect(screen.getByText("Current status")).toBeInTheDocument();
    expect(screen.getByText("98%")).toBeInTheDocument();
    expect(screen.getByText("Updated now")).toBeInTheDocument();
  });

  it("connects labels to inputs and supports separator orientation", () => {
    render(
      <>
        <Label htmlFor="search">Search</Label>
        <Input id="search" placeholder="Search data" />
        <Separator orientation="vertical" decorative={false} aria-label="Divider" />
        <Skeleton data-testid="loading-skeleton" />
      </>
    );

    expect(screen.getByLabelText("Search")).toHaveAttribute("placeholder", "Search data");
    expect(screen.getByRole("separator", { name: "Divider" })).toHaveAttribute(
      "data-orientation",
      "vertical"
    );
    expect(screen.getByTestId("loading-skeleton")).toHaveClass("animate-pulse");
  });

  it("renders table primitives with semantic roles", () => {
    render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>Admin</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    expect(screen.getByRole("columnheader", { name: "Name" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "Admin" })).toBeInTheDocument();
    expect(document.querySelector('[data-slot="table-container"]')).toBeInTheDocument();
  });
});
