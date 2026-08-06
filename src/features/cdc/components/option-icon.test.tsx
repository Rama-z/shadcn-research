import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import OptionsIcon from "./option-icon";

describe("OptionsIcon", () => {
  it("renders the database abbreviation with its configured color", () => {
    render(<OptionsIcon value="PG" color="#172554" />);

    const fallback = screen.getByText("PG");
    expect(fallback).toBeInTheDocument();
    expect(fallback).toHaveStyle({ backgroundColor: "rgb(23, 37, 84)" });
  });
});
