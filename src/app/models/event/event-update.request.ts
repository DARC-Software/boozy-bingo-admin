import { EventCreateRequest } from "./event-create.request";
import { EventHostLinkCreate } from "./event-host-link.create";

export interface EventUpdateRequest extends Partial<EventCreateRequest> {
  hostsReplace?: EventHostLinkCreate[];
}