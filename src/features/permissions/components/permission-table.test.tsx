import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PermissionTable } from "./permission-table";

describe("PermissionTable", () => {
  it("renders the current placeholder without throwing", () => {
    const { container } = render(<PermissionTable />);

    expect(container.firstChild).toBeNull();
  });
});
