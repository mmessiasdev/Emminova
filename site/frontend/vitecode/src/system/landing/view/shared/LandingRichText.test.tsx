import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LandingRichText } from "./LandingRichText";

describe("LandingRichText", () => {
  it("renders supported line breaks and semantic brand colors", () => {
    const { container } = render(
      <LandingRichText text={'Da lista fria<br />ao <span class="text-primary">vendedor</span>'} />,
    );

    expect(container).toHaveTextContent("Da lista friaao vendedor");
    expect(screen.getByText("vendedor")).toHaveAttribute("data-landing-color", "primary");
    expect(document.querySelector("br")).toBeInTheDocument();
  });

  it("keeps unsupported HTML as visible text instead of executing it", () => {
    render(<LandingRichText text={'<strong>Texto</strong> <script>alert("x")</script>'} />);

    expect(screen.getByText('<strong>Texto</strong> <script>alert("x")</script>')).toBeInTheDocument();
    expect(document.querySelector("script")).toBeNull();
  });
});
