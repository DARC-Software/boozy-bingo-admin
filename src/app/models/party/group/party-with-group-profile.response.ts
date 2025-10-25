import { PartyResponse } from "../person/party.response";
import { GroupProfileGetResponse } from "./group-profile-get.response";

export interface PartyWithGroupProfileResponse {
  party: PartyResponse;
  profile: GroupProfileGetResponse;
}