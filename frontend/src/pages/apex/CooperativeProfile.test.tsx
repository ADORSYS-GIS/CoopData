import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import type { CooperativeProfile } from "@/hooks/cooperatives/useCooperativeProfile";
import { CooperativeProfileForm } from "./CooperativeProfile";

const createMutate = vi.fn();
const updateMutate = vi.fn();

vi.mock("@/hooks/cooperatives/useCooperatives", () => ({
  useCreateCooperative: () => ({ mutate: createMutate, isPending: false }),
}));

vi.mock("@/hooks/cooperatives/useCooperativeProfile", () => ({
  useUpdateCooperativeProfile: () => ({ mutate: updateMutate, isPending: false }),
}));

vi.mock("@/components/mambu/MambuBranchField", () => ({
  MambuBranchField: () => null,
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const existing = {
  id: "11111111-1111-1111-1111-111111111111",
  name: "Umhlaba Cooperative",
  institution_type: "multipurpose",
  reg_no: "REG-001",
  tin: "1234567",
  address: "Plot 4, Nhlangano",
  postal_address: "P.O. Box 12, Nhlangano",
  georeference: "",
  region: "Shiselweni",
  geographic_classif: "Rural",
  phone: "",
  sector: "other",
  sector_other: "Fishing",
  status: "Active",
  registered_on: "2024-01-15",
  accounting_year: "calendar",
  tier: "standard",
  has_submissions: true,
} as unknown as CooperativeProfile;

const submit = (label: string) => fireEvent.click(screen.getByRole("button", { name: label }));

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

/** Fills every field a new SACCO needs; the selects keep their defaults. */
const fillRegistration = () => {
  type("coopProfile.name", "Umhlaba Cooperative");
  type("coopProfile.regNo", "REG-001");
  type("coopProfile.tinLabel", "1234567");
  type("coopProfile.physicalAddressLabel", "Plot 4, Nhlangano");
  type("coopProfile.postalAddressLabel", "P.O. Box 12, Nhlangano");
  type("coopProfile.registeredOn", "2024-01-15");
};

describe("CooperativeProfileForm", () => {
  beforeEach(() => {
    createMutate.mockReset();
    updateMutate.mockReset();
  });

  it("locks the name and registration number of a registered cooperative", () => {
    render(<CooperativeProfileForm existing={existing} />);

    expect(screen.getByLabelText("coopProfile.name")).toBeDisabled();
    expect(screen.getByLabelText("coopProfile.regNo")).toBeDisabled();
  });

  it("locks a recorded TIN", () => {
    render(<CooperativeProfileForm existing={existing} />);

    expect(screen.getByLabelText("coopProfile.tinOptional")).toBeDisabled();
  });

  it("lets an older cooperative without a TIN add one", async () => {
    render(<CooperativeProfileForm existing={{ ...existing, tin: null }} />);

    const tin = screen.getByLabelText("coopProfile.tinOptional");
    expect(tin).toBeEnabled();
    fireEvent.change(tin, { target: { value: "7654321" } });
    submit("coopProfile.updateProfileBtn");

    await waitFor(() => expect(updateMutate).toHaveBeenCalledTimes(1));
    expect(updateMutate.mock.calls[0][0]).toMatchObject({ tin: "7654321" });
  });

  it("leaves the name and registration number out of an update", async () => {
    render(<CooperativeProfileForm existing={existing} />);

    submit("coopProfile.updateProfileBtn");

    await waitFor(() => expect(updateMutate).toHaveBeenCalledTimes(1));
    const payload = updateMutate.mock.calls[0][0];
    expect(payload).not.toHaveProperty("name");
    expect(payload).not.toHaveProperty("reg_no");
    expect(payload).not.toHaveProperty("tin");
    expect(payload).toMatchObject({
      address: "Plot 4, Nhlangano",
      postal_address: "P.O. Box 12, Nhlangano",
      sector: "other",
      sector_other: "Fishing",
    });
  });

  it("asks which sector when 'Other' is chosen", async () => {
    render(<CooperativeProfileForm existing={{ ...existing, sector_other: "" }} />);

    expect(screen.getByLabelText("coopProfile.sectorOtherLabel")).toBeInTheDocument();
    submit("coopProfile.updateProfileBtn");

    expect(await screen.findByText("coopProfile.errors.sectorOtherRequired")).toBeInTheDocument();
    expect(updateMutate).not.toHaveBeenCalled();
  });

  it("shows no sector description field for a listed sector", () => {
    render(<CooperativeProfileForm existing={{ ...existing, sector: "agriculture" }} />);

    expect(screen.queryByLabelText("coopProfile.sectorOtherLabel")).not.toBeInTheDocument();
  });

  it("asks the apex to confirm the fixed fields before creating", async () => {
    render(<CooperativeProfileForm existing={null} />);
    fillRegistration();

    submit("coopProfile.createCooperativeBtn");

    expect(await screen.findByText("coopProfile.confirmCore.title")).toBeInTheDocument();
    expect(screen.getByText("Umhlaba Cooperative", { selector: "dd" })).toBeInTheDocument();
    expect(screen.getByText("REG-001", { selector: "dd" })).toBeInTheDocument();
    expect(screen.getByText("1234567", { selector: "dd" })).toBeInTheDocument();
    expect(createMutate).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "coopProfile.confirmCore.confirm" }));

    await waitFor(() => expect(createMutate).toHaveBeenCalledTimes(1));
    expect(createMutate.mock.calls[0][0]).toMatchObject({ name: "Umhlaba Cooperative" });
  });

  it("creates nothing when the apex goes back to edit", async () => {
    render(<CooperativeProfileForm existing={null} />);
    fillRegistration();

    submit("coopProfile.createCooperativeBtn");
    fireEvent.click(await screen.findByRole("button", { name: "coopProfile.confirmCore.back" }));

    await waitFor(() =>
      expect(screen.queryByText("coopProfile.confirmCore.title")).not.toBeInTheDocument(),
    );
    expect(createMutate).not.toHaveBeenCalled();
  });

  it("requires a postal address when registering a cooperative", async () => {
    render(<CooperativeProfileForm />);

    expect(screen.getByLabelText("coopProfile.physicalAddressLabel")).toBeInTheDocument();
    expect(screen.getByLabelText("coopProfile.postalAddressLabel")).toBeInTheDocument();
    submit("coopProfile.createCooperativeBtn");

    expect(await screen.findByText("coopProfile.errors.postalAddressRequired")).toBeInTheDocument();
    expect(createMutate).not.toHaveBeenCalled();
  });
});
