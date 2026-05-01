import * as clientsDomain from "@/domains/clients";
import * as clientActions from "@/domains/clients/actions";

describe("clients domain exports", () => {
  it("exposes client data, mutations, types, and query keys from one boundary", () => {
    expect(typeof clientsDomain.fetchClients).toBe("function");
    expect(typeof clientActions.createClientAction).toBe("function");
    expect(typeof clientActions.updateClientAction).toBe("function");
    expect(typeof clientActions.addPetToClientAction).toBe("function");
    expect(typeof clientActions.updatePetAction).toBe("function");
    expect(clientsDomain.clientKeys.byHotelAndSearch("hotel-1", "maria")).toEqual([
      "hotel:clients",
      "hotel-1",
      "maria",
    ]);
  });
});
