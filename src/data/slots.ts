import type {FaceId, SlotName} from '../types';

export const SLOTS: SlotName[] = ['Front Right', 'Front Left', 'Back Right', 'Back Left'];

export const FACES: FaceId[] = ['U', 'R', 'F', 'D', 'L', 'B'];

export const GROUP_SHORT_LABELS: Record<string, string> = {
  'All groups': 'All',
  'Standard Inserts': 'Standard',
  'Disconnected Pair - Standard': 'Free · Standard',
  'Connected Pair - Standard': 'Connected · Standard',
  'Connected Pair - White Facing Up': 'Connected · White Up',
  'Disconnected Pair - White Facing Up': 'Free · White Up',
  'Slotted Corner': 'Slotted Corner',
  'Slotted Edge': 'Slotted Edge',
  'Slotted Corner & Edge': 'Slotted Both',
};

export function makeSlotKey(caseNo: number, slot: SlotName): string {
  return `${caseNo}|${slot}`;
}
