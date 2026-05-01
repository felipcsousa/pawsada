"use server";

export {
  addPetToClientAction,
  createClientAction,
  updateClientAction,
  updatePetAction,
} from "@/domains/clients/actions";

export type {
  AddPetInput,
  CreateClientInput,
  PetRecord,
  UpdateClientInput,
  UpdatePetInput,
} from "@/domains/clients/actions";
