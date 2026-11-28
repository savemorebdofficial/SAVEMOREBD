import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    const builder = {
      middleware: () => builder,
      inputValidator: () => builder,
      handler: (handler: (input: unknown) => unknown) => handler,
    };
    return builder;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: mocks.from } }));

import { addPublisherDestination, getPublisherDestinations } from "@/lib/destinations.functions";

// Exercise handlers directly with the same authenticated context middleware supplies.
const add = addPublisherDestination as unknown as (input: {
  data: { businessId: string; name: string; country: string };
  context: { supabase: { rpc: typeof mocks.rpc } };
}) => Promise<{ id: string; name: string; country: string }>;
const list = getPublisherDestinations as unknown as (input: {
  data: { businessId: string }; context: { supabase: { rpc: typeof mocks.rpc } };
}) => Promise<unknown>;
const businessId = "00000000-0000-4000-8000-000000000001";
const context = { supabase: { rpc: mocks.rpc } };

beforeEach(() => vi.resetAllMocks());

describe("authorized uploader destination access", () => {
  it("blocks custom destination creation without organization permissions", async () => {
    mocks.rpc.mockResolvedValue({ data: false, error: null });
    await expect(add({ data: { businessId, name: "Bandarban", country: "Bangladesh" }, context })).rejects.toThrow("Publisher access");
    expect(mocks.from).not.toHaveBeenCalled();
    expect(mocks.rpc).toHaveBeenCalledWith("has_business_role", { _business_id: businessId, _roles: ["owner", "manager", "editor"] });
  });
  it("blocks the privileged destination list for unauthorized users", async () => {
    mocks.rpc.mockResolvedValue({ data: false, error: null });
    await expect(list({ data: { businessId }, context })).rejects.toThrow("Publisher access");
    expect(mocks.from).not.toHaveBeenCalled();
  });
  it("reuses an existing destination instead of duplicating it", async () => {
    const destination = { id: "existing", name: "Bandarban", country: "Bangladesh" };
    mocks.rpc.mockResolvedValue({ data: true, error: null });
    const query = { select: vi.fn(), ilike: vi.fn(), order: vi.fn(), limit: vi.fn(), maybeSingle: vi.fn() };
    for (const method of [query.select, query.ilike, query.order, query.limit]) method.mockReturnValue(query);
    query.maybeSingle.mockResolvedValue({ data: destination, error: null });
    mocks.from.mockReturnValue(query);
    expect(await add({ data: { businessId, name: " bandarban ", country: "bangladesh" }, context })).toEqual(destination);
    expect(mocks.from).toHaveBeenCalledTimes(1);
    expect(query.ilike).toHaveBeenCalledWith("name", "bandarban");
  });
});