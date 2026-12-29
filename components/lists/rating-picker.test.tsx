import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { RatingPicker } from "./rating-picker";

const actions = vi.hoisted(() => ({ rateEntry: vi.fn() }));
vi.mock("@/lib/lists/actions", () => actions);

const face = (name: string) => screen.getByRole("button", { name });

beforeEach(() => {
  vi.clearAllMocks();
  actions.rateEntry.mockResolvedValue({ status: "ok" });
});

describe("RatingPicker", () => {
  it("shows three faces and the saved rating, with no heart", () => {
    render(<RatingPicker entryId="e1" initial={1} />);
    expect(face("Not for me")).toHaveAttribute("aria-pressed", "true");
    expect(face("Liked it")).toHaveAttribute("aria-pressed", "false");
    expect(screen.getAllByRole("button")).toHaveLength(3);
  });

  it("rates, switches, and clears by tapping the chosen face again", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<RatingPicker entryId="e1" initial={null} onChange={onChange} />);

    await user.click(face("Liked it"));
    expect(face("Liked it")).toHaveAttribute("aria-pressed", "true");
    expect(actions.rateEntry).toHaveBeenLastCalledWith("e1", 3);

    await user.click(face("It was okay"));
    expect(face("Liked it")).toHaveAttribute("aria-pressed", "false");
    expect(actions.rateEntry).toHaveBeenLastCalledWith("e1", 2);

    await user.click(face("It was okay"));
    expect(face("It was okay")).toHaveAttribute("aria-pressed", "false");
    expect(actions.rateEntry).toHaveBeenLastCalledWith("e1", null);
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it("reverts and explains when saving fails", async () => {
    actions.rateEntry.mockResolvedValue({ status: "error", message: "That album isn't in your lists anymore." });
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<RatingPicker entryId="e1" initial={null} onChange={onChange} />);

    await user.click(face("Liked it"));
    expect(await screen.findByRole("alert")).toHaveTextContent("isn't in your lists anymore");
    expect(face("Liked it")).toHaveAttribute("aria-pressed", "false");
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
});
