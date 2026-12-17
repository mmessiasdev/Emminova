import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useScrollAnimation } from "./useScrollAnimation";

function Harness({ enabled }: { enabled: boolean }) {
  useScrollAnimation(enabled);
  return <div data-scroll-animate>Visible content</div>;
}

afterEach(() => vi.restoreAllMocks());

describe("landing motion hooks", () => {
  it("materializes the final visible state without constructing an observer", () => {
    const observer = vi.fn();
    vi.stubGlobal("IntersectionObserver", observer);
    const { container } = render(<Harness enabled={false} />);
    expect(container.querySelector("[data-scroll-animate]")).toHaveClass("in-view");
    expect(observer).not.toHaveBeenCalled();
  });

  it("observes and disconnects when motion is enabled", () => {
    const observe = vi.fn();
    const disconnect = vi.fn();
    const Observer = vi.fn(() => ({ observe, disconnect, unobserve: vi.fn(), takeRecords: vi.fn(), root: null, rootMargin: "", thresholds: [] }));
    vi.stubGlobal("IntersectionObserver", Observer);
    const { unmount } = render(<Harness enabled />);
    expect(Observer).toHaveBeenCalledTimes(1);
    expect(observe).toHaveBeenCalledTimes(1);
    unmount();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });
});

