import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DestinationPicker } from "@/components/publishing/DestinationPicker";

const mocks = vi.hoisted(() => ({ read: vi.fn(), add: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/destinations.functions", () => ({ getPublisherDestinations: mocks.read, addPublisherDestination: mocks.add }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });

describe("custom publisher destination selection", () => {
  it("adds a typed destination and passes its stored ID to the post or offer form", async () => {
    mocks.read.mockResolvedValue([{ id: "dhaka", name: "Dhaka", country: "Bangladesh" }]);
    mocks.add.mockResolvedValue({ id: "bandarban", name: "Bandarban", country: "Bangladesh" });
    const changed = vi.fn();
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<QueryClientProvider client={client}><DestinationPicker businessId="business-1" value="" onChange={changed} /></QueryClientProvider>);
    await waitFor(() => expect(mocks.read).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: "Add a destination" }));
    fireEvent.change(screen.getByLabelText("New destination name"), { target: { value: " Bandarban " } });
    fireEvent.click(screen.getByRole("button", { name: "Add & select" }));
    await waitFor(() => expect(changed).toHaveBeenCalledWith("bandarban"));
    expect(mocks.add).toHaveBeenCalledWith({ data: { businessId: "business-1", name: "Bandarban", country: "Bangladesh" } });
    expect(client.getQueryData(["me", "publisher-destinations", "business-1"])).toEqual([
      { id: "bandarban", name: "Bandarban", country: "Bangladesh" },
      { id: "dhaka", name: "Dhaka", country: "Bangladesh" },
    ]);
  });
});