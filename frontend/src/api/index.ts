import client from './client';
import {
  Vessel, Service, Port, Terminal, VesselSchedule,
  PortOfCall, SlotOpening, SlotWeightStatus, PaginatedResponse
} from '../types';

export function syncFromXpress(startDate: string, vesselImos?: string[]) {
  return client.post('/sync/xpress/', {
    start_date: startDate,
    ...(vesselImos ? { vessel_imos: vesselImos } : {}),
  }).then(r => r.data);
}

function list<T>(path: string, params?: object) {
  return client.get<PaginatedResponse<T>>(path, { params }).then(r => r.data);
}
function retrieve<T>(path: string, id: number) {
  return client.get<T>(`${path}/${id}/`).then(r => r.data);
}
function create<T>(path: string, data: Partial<T>) {
  return client.post<T>(`${path}/`, data).then(r => r.data);
}
function update<T>(path: string, id: number, data: Partial<T>) {
  return client.patch<T>(`${path}/${id}/`, data).then(r => r.data);
}
function destroy(path: string, id: number) {
  return client.delete(`${path}/${id}/`);
}

export const vesselApi = {
  list: (params?: object) => list<Vessel>('/vessels', params),
  retrieve: (id: number) => retrieve<Vessel>('/vessels', id),
  create: (data: Partial<Vessel>) => create<Vessel>('/vessels', data),
  update: (id: number, data: Partial<Vessel>) => update<Vessel>('/vessels', id, data),
  destroy: (id: number) => destroy('/vessels', id),
};

export const serviceApi = {
  list: (params?: object) => list<Service>('/services', params),
  create: (data: Partial<Service>) => create<Service>('/services', data),
  update: (id: number, data: Partial<Service>) => update<Service>('/services', id, data),
  destroy: (id: number) => destroy('/services', id),
};

export const portApi = {
  list: (params?: object) => list<Port>('/ports', params),
  create: (data: Partial<Port>) => create<Port>('/ports', data),
  update: (id: number, data: Partial<Port>) => update<Port>('/ports', id, data),
  destroy: (id: number) => destroy('/ports', id),
};

export const terminalApi = {
  list: (params?: object) => list<Terminal>('/terminals', params),
  create: (data: Partial<Terminal>) => create<Terminal>('/terminals', data),
  update: (id: number, data: Partial<Terminal>) => update<Terminal>('/terminals', id, data),
  destroy: (id: number) => destroy('/terminals', id),
};

export const vesselScheduleApi = {
  list: (params?: object) => list<VesselSchedule>('/vessel-schedules', params),
  retrieve: (id: number) => retrieve<VesselSchedule>('/vessel-schedules', id),
  create: (data: Partial<VesselSchedule>) => create<VesselSchedule>('/vessel-schedules', data),
  update: (id: number, data: Partial<VesselSchedule>) => update<VesselSchedule>('/vessel-schedules', id, data),
  destroy: (id: number) => destroy('/vessel-schedules', id),
};

export const portOfCallApi = {
  list: (params?: object) => list<PortOfCall>('/port-of-calls', params),
  create: (data: Partial<PortOfCall>) => create<PortOfCall>('/port-of-calls', data),
  update: (id: number, data: Partial<PortOfCall>) => update<PortOfCall>('/port-of-calls', id, data),
  destroy: (id: number) => destroy('/port-of-calls', id),
};

export const slotOpeningApi = {
  list: (params?: object) => list<SlotOpening>('/slot-openings', params),
  retrieve: (id: number) => retrieve<SlotOpening>('/slot-openings', id),
  create: (data: Partial<SlotOpening>) => create<SlotOpening>('/slot-openings', data),
  update: (id: number, data: Partial<SlotOpening>) => update<SlotOpening>('/slot-openings', id, data),
  destroy: (id: number) => destroy('/slot-openings', id),
};

export const slotWeightStatusApi = {
  list: (params?: object) => list<SlotWeightStatus>('/slot-weight-statuses', params),
  create: (data: Partial<SlotWeightStatus>) => create<SlotWeightStatus>('/slot-weight-statuses', data),
  update: (id: number, data: Partial<SlotWeightStatus>) => update<SlotWeightStatus>('/slot-weight-statuses', id, data),
  destroy: (id: number) => destroy('/slot-weight-statuses', id),
};
