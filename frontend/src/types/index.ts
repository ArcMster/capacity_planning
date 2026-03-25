export interface Vessel {
  id: number;
  name: string;
  code: string;
  imo: string;
  current_latitude: string | null;
  current_longitude: string | null;
}

export interface Service {
  id: number;
  code: string;
  name: string;
  description: string | null;
}

export interface Port {
  id: number;
  name: string;
  code: string;
}

export interface Terminal {
  id: number;
  name: string;
  code: string;
  port: number;
  port_name: string;
}

export interface VesselSchedule {
  id: number;
  voyage: string;
  vessel: number;
  vessel_name: string;
  service: number;
  service_name: string;
  status: 'UCMP' | 'CMPL';
  direction: string | null;
  arrival_berthed: string | null;
  departure_time: string | null;
  previous_schedule: number | null;
  previous_voyage: string | null;
  is_phase_in: boolean;
}

export interface PortOfCall {
  id: number;
  vessel_schedule: number;
  port: number;
  port_name: string;
  to_port: number | null;
  to_port_name: string | null;
  terminal: number | null;
  terminal_name: string | null;
  eta: string | null;
  etd: string | null;
  ata: string | null;
  atd: string | null;
  status: string;
  port_status: string;
  call_no: string | null;
  via_no: string | null;
  via_date: string | null;
  port_order: number;
}

export interface SlotWeightStatus {
  id: number;
  slot_opening: number;
  status: 'LADN' | 'TRST' | 'EMTY';
  total_slots: number;
  used_slots: number;
  provisioned_slots: number;
  total_weight: string;
  used_weight: string;
  provisioned_weight: string;
}

export interface SlotOpening {
  id: number;
  vessel: number;
  vessel_name: string;
  vessel_schedule: number;
  opening_criteria: string;
  call_port: number | null;
  port: number | null;
  port_name: string | null;
  to_port: number | null;
  to_port_name: string | null;
  to_vessel_schedule: number | null;
  to_call_port: number | null;
  operator: number | null;
  operator_name: string | null;
  weight_statuses: SlotWeightStatus[];
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
