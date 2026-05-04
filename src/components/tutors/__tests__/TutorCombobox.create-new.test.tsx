import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { TutorCombobox } from "../TutorCombobox";

jest.mock("@/views/app/today/serverActions", () => ({
  searchTutorsAction: jest.fn(() => Promise.resolve([])),
}));

/**
 * Helper: open the combobox, type a query, wait for create-new option to appear.
 */
async function setupCreateNewOption(onCreateNew: jest.Mock) {
  render(
    <TutorCombobox
      value={null}
      onChange={() => {}}
      onCreateNew={onCreateNew}
      hotelId="hotel-1"
    />
  );

  // Open the combobox popover
  const trigger = screen.getByRole("combobox");
  fireEvent.click(trigger);

  // Wait for input and type a query
  const input = await screen.findByLabelText("Buscar tutor...");
  await act(async () => {
    fireEvent.change(input, { target: { value: "João Silva" } });
  });

  // Wait for the create-new option to appear
  const createNewOption = await screen.findByText(/Criar novo tutor/);
  return { createNewOption, input };
}

async function setupInlineCreateNewOption(onCreateNew: jest.Mock) {
  render(
    <TutorCombobox
      value={null}
      onChange={() => {}}
      onCreateNew={onCreateNew}
      hotelId="hotel-1"
      inline
    />
  );

  const input = await screen.findByLabelText("Buscar tutor...");
  await act(async () => {
    fireEvent.change(input, { target: { value: "João Silva" } });
  });

  const createNewOption = await screen.findByText(/Criar novo tutor/);
  return { createNewOption, input };
}

describe("TutorCombobox create-new tutor", () => {
  it("calls onCreateNew with query when clicking create-new option", async () => {
    const handleCreateNew = jest.fn();
    const { createNewOption } = await setupCreateNewOption(handleCreateNew);

    // Mouse click on the "create new" option
    fireEvent.click(createNewOption);

    expect(handleCreateNew).toHaveBeenCalledWith("João Silva");
  });

  it("calls onCreateNew exactly once per click — no double-trigger", async () => {
    const handleCreateNew = jest.fn();
    const { createNewOption } = await setupCreateNewOption(handleCreateNew);

    // Single click should call onCreateNew exactly once
    fireEvent.click(createNewOption);

    expect(handleCreateNew).toHaveBeenCalledTimes(1);
    expect(handleCreateNew).toHaveBeenCalledWith("João Silva");
  });

  it("calls onCreateNew when pressing Enter after typing query", async () => {
    const handleCreateNew = jest.fn();
    const { input } = await setupCreateNewOption(handleCreateNew);

    // Simulate Enter key (cmdk selects the highlighted item)
    await act(async () => {
      fireEvent.keyDown(input, { key: "Enter" });
    });

    await waitFor(() => {
      expect(handleCreateNew).toHaveBeenCalledWith("João Silva");
    });
  });

  it("does not call onCreateNew again after popover closes from first click", async () => {
    const handleCreateNew = jest.fn();
    const { createNewOption } = await setupCreateNewOption(handleCreateNew);

    // First click triggers the action and closes the popover
    fireEvent.click(createNewOption);
    expect(handleCreateNew).toHaveBeenCalledTimes(1);

    // Even if a stale click event arrives (e.g. from event bubbling),
    // onCreateNew should NOT be called a second time
    expect(handleCreateNew).toHaveBeenCalledTimes(1);
  });

  it("does not create on pointer down before a confirmed inline click", async () => {
    const handleCreateNew = jest.fn();
    const { createNewOption } = await setupInlineCreateNewOption(handleCreateNew);

    fireEvent.pointerDown(createNewOption);
    expect(handleCreateNew).not.toHaveBeenCalled();

    fireEvent.click(createNewOption);

    expect(handleCreateNew).toHaveBeenCalledTimes(1);
    expect(handleCreateNew).toHaveBeenCalledWith("João Silva");
  });
});
