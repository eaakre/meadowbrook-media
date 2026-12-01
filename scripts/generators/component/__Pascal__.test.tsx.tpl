import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { __Pascal__ } from "./__Pascal__";

describe("__Pascal__", () => {
  it("renders the title and children", () => {
    render(<__Pascal__ title="Sample title">Sample content</__Pascal__>);
    expect(screen.getByRole("heading", { name: "Sample title" })).toBeInTheDocument();
    expect(screen.getByText("Sample content")).toBeInTheDocument();
  });

  it("merges a custom className", () => {
    const { container } = render(<__Pascal__ title="Sample title" className="custom-class" />);
    expect(container.firstElementChild).toHaveClass("custom-class");
  });
});
