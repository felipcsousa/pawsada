export { clientKeys } from "@/domains/clients/queryKeys";
export { fetchClients } from "@/domains/clients/api";
export type {
  AddPetInput,
  CreateClientInput,
  UpdateClientInput,
  UpdatePetInput,
} from "@/domains/clients/actions";
export type {
  ClientFilterKey,
  ClientWithPets,
  Pet,
  PetTutor,
  Tutor,
} from "@/domains/clients/types";
export { CLIENT_FILTERS } from "@/domains/clients/types";
export {
  findOrCreateTutor,
  searchTutors,
} from "@/domains/clients/repositories/tutors";
export type {
  TutorRecord,
  TutorSearchResult,
} from "@/domains/clients/repositories/tutors";
export {
  ensurePetsForTutor,
  getPetRecordByDescriptor,
} from "@/domains/clients/repositories/pets";
export type { PetRecord } from "@/domains/clients/repositories/pets";
