import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ReactionPicker } from "./reaction-picker";

const actions = vi.hoisted(() => ({ rateEntry: vi.fn(), heartEntry: vi.fn() }));
vi.mock("@/lib/lists/actions", () => actions);

const face = (name: string) => screen.getByRole("button", { name });

beforeEach(() => {
  vi.clearAllMocks();
  actions.rateEntry.mockResolvedValue({ status: "ok" });
  actions.heartEntry.mockResolvedValue({ status: "ok" });
});

describe("ReactionPicker", () => {
  it("shows the saved reaction", () => {
    render(<ReactionPicker entryId="e1" initial={{ rating: 1, hearted: true }} />);
    expect(face("Not for me")).toHaveAttribute("aria-pressed", "true");
    expect(face("Liked it")).toHaveAttribute("aria-pressed", "false");
    expect(face("Hearted")).toHaveAttribute("aria-pressed", "true");
  });

  it("rates, switches, and clears by tapping the chosen face again", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<ReactionPicker entryId="e1" initial={{ rating: null, hearted: false }} onChange={onChange} />);

    await user.click(face("Liked it"));
    expect(face("Liked it")).toHaveAttribute("aria-pressed", "true");
    expect(actions.rateEntry).toHaveBeenLastCalledWith("e1", 3);

    await user.click(face("It was okay"));
    expect(face("Liked it")).toHaveAttribute("aria-pressed", "false");
    expect(actions.rateEntry).toHaveBeenLastCalledWith("e1", 2);

    await user.click(face("It was okay"));
    expect(face("It was okay")).toHaveAttribute("aria-pressed", "false");
    expect(actions.rateEntry).toHaveBeenLastCalledWith("e1", null);
    expect(onChange).toHaveBeenLastCalledWith({ rating: null, hearted: false });
  });

  it("hearts independently of the rating", async () => {
    const user = userEvent.setup();
    render(<ReactionPicker entryId="e1" initial={{ rating: 2, hearted: false }} />);
    await user.click(face("Hearted"));
    expect(actions.heartEntry).toHaveBeenCalledWith("e1", true);
    expect(face("It was okay")).toHaveAttribute("aria-pressed", "true");
  });

  it("reverts and explains when saving fails", async () => {
    actions.rateEntry.mockResolvedValue({ status: "error", message: "That album isn't in your lists anymore." });
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<ReactionPicker entryId="e1" initial={{ rating: null, hearted: false }} onChange={onChange} />);

    await user.click(face("Liked it"));
    expect(await screen.findByRole("alert")).toHaveTextContent("isn't in your lists anymore");
    expect(face("Liked it")).toHaveAttribute("aria-pressed", "false");
    expect(onChange).toHaveBeenLastCalledWith({ rating: null, hearted: false });
  });
});
