import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { UnemLogo } from "./UnemLogo";

describe("UnemLogo", () => {
  it("renders the scalable logo paths", () => {
    const { container } = render(<UnemLogo />);
    const logo = container.querySelector("svg");

    expect(logo).toHaveAttribute("width", "104");
    expect(logo).toHaveAttribute("height", "32");
    expect(logo).toHaveAttribute("viewBox", "0 0 104 32");
    expect(logo?.querySelectorAll("path")).toHaveLength(4);
  });
});
