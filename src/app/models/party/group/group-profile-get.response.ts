import { GroupProfileListRow } from "./group-profile-list.row";

export interface GroupProfileGetResponse extends GroupProfileListRow {
  bio?: string | null;
}