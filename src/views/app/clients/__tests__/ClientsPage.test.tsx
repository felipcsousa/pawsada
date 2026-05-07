import { render, screen } from "@testing-library/react";
import ClientsPage from "../ClientsPage";

jest.mock("@tanstack/react-query", () => ({
    useQuery: jest.fn(),
}));

jest.mock("@/hooks/useAuth", () => ({
    useAuth: () => ({ user: { id: "user-1" } }),
}));

jest.mock("@/hooks/useDebounce", () => ({
    useDebounce: (value: string) => value,
}));

jest.mock("@/domains/hotels", () => ({
    fetchHotelByOwner: jest.fn(),
    hotelKeys: {
        byOwner: jest.fn(() => ["hotel", "owner"]),
    },
}));

jest.mock("@/domains/clients", () => ({
    CLIENT_FILTERS: [
        { key: "all", label: "Todos" },
        { key: "with_pets", label: "Com pets" },
        { key: "recent", label: "Recentes" },
    ],
    clientKeys: {
        byHotelAndSearch: jest.fn(() => ["clients", "search"]),
    },
    fetchClients: jest.fn(),
}));

jest.mock("../ClientListSection", () => ({
    ClientListSection: () => <div>ClientListSection</div>,
}));

jest.mock("../ClientDetailsDrawer", () => ({
    ClientDetailsDrawer: () => null,
}));

jest.mock("../ClientFilterSection", () => ({
    ClientFilterSection: () => <div>ClientFilterSection</div>,
}));

jest.mock("../NewClientDrawer", () => ({
    NewClientDrawer: () => null,
}));

describe("ClientsPage", () => {
    it("keeps a 44px mobile search input hit area", () => {
        const { useQuery } = jest.requireMock("@tanstack/react-query") as {
            useQuery: jest.Mock;
        };

        useQuery
            .mockReturnValueOnce({ data: { id: "hotel-1" }, isLoading: false })
            .mockReturnValueOnce({ data: [], isLoading: false });

        render(<ClientsPage />);

        const inputs = screen.getAllByLabelText("Buscar clientes");
        expect(inputs.some((input) => input.className.includes("h-11") && input.className.includes("md:h-10"))).toBe(true);
    });
});
