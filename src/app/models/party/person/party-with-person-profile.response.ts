import { PartyResponse } from "./party.response";
import { PersonProfileGetResponse } from "./person-profile-get.response";

export interface PartyWithPersonProfileResponse {
  party: PartyResponse;
  profile: PersonProfileGetResponse;
}