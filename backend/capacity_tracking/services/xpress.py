"""
Xpress (DCSA Operational Vessel Schedule) sync service.

Actual API response shape:
  {
    "services": [
      {
        "carrierServiceName": "...",
        "carrierServiceCode": "SGX",
        "vesselSchedules": [
          {
            "vesselImoNumber": "9933834",
            "vesselName": "...",
            "isDummyVessel": false,
            "transportCalls": [
              {
                "portVisitReference": "...",
                "transportCallReference": "...",
                "carrierImportVoyageNumber": "0003E",
                "carrierExportVoyageNumber": "0003E",
                "location": { "UNLocationCode": "LKCMB", "facilitySMDGCode": "SAGT", ... },
                "timeStamps": [
                  { "eventTypeCode": "ARRI", "eventClassifierCode": "ACT", "eventDateTime": "..." },
                  ...
                ]
              },
              ...
            ]
          }
        ]
      }
    ]
  }

Sync strategy: one VesselSchedule per service+vessel+exportVoyage combination.
"""
import logging
import requests
from django.conf import settings
from django.utils.dateparse import parse_datetime

from capacity_tracking.models import Vessel, Service, Port, VesselSchedule, PortOfCall

logger = logging.getLogger(__name__)


# ── helpers ───────────────────────────────────────────────────────────── #

def _dt(value):
    """Parse an ISO datetime string (including timezone offsets); return None if blank/invalid."""
    if not value:
        return None
    try:
        return parse_datetime(str(value))
    except Exception:
        return None


def _str(value, maxlen=None):
    """Coerce to str, truncate if needed, return '' for None."""
    s = str(value).strip() if value is not None else ''
    return s[:maxlen] if maxlen else s


def _get_timestamps(timestamps: list, event_type: str, classifier: str):
    """
    Find the first timestamp matching eventTypeCode and eventClassifierCode.
    eventClassifierCode: 'EST' = estimated, 'ACT' = actual, 'PLN' = planned
    eventTypeCode      : 'ARRI' = arrival, 'DEPA' = departure
    """
    for ts in timestamps:
        if (ts.get('eventTypeCode') == event_type and
                ts.get('eventClassifierCode') == classifier):
            return _dt(ts.get('eventDateTime'))
    return None


# ── API fetch ─────────────────────────────────────────────────────────── #

def fetch_vessel_schedules(start_date: str, vessel_imo: str = None) -> dict:
    """Call the Xpress DCSA API and return the raw response dict.

    Args:
        start_date: ISO date string (YYYY-MM-DD); converted to DD-MM-YYYY for the API.
        vessel_imo: Optional IMO number to filter by a single vessel.
    """
    base_url = settings.XPRESS_VESSEL_SCHEDULE_API

    # Convert YYYY-MM-DD → DD-MM-YYYY as required by the Xpress API
    try:
        from datetime import datetime as _dtp
        formatted_date = _dtp.strptime(start_date, '%Y-%m-%d').strftime('%d-%m-%Y')
    except (ValueError, TypeError):
        formatted_date = start_date

    qs = f'startDate={formatted_date}'
    if vessel_imo:
        qs += f'&vesselIMO={vessel_imo}'
    url = f'{base_url}?{qs}'

    headers = {
        'Authorization': f'Bearer {settings.XPRESS_BEARER_TOKEN}',
        'Accept': 'application/json',
    }
    logger.info("Xpress API request: %s", url)
    response = requests.get(url, headers=headers, timeout=60)
    response.raise_for_status()
    return response.json()


# ── transport call helpers ────────────────────────────────────────────── #

def _merge_consecutive_same_port(calls: list) -> list:
    """
    Merge consecutive transport calls that share the same UNLocationCode
    (e.g. same port, different berth/terminal).

    Merge rule:
      - ATA  → first occurrence (vessel arrived at the port)
      - ETA  → first occurrence
      - ATD  → last occurrence  (vessel departed the port)
      - ETD  → last occurrence
      - call_no → comma-joined list of transportCallReferences
    """
    if not calls:
        return calls

    merged = []
    group = [calls[0]]

    for tc in calls[1:]:
        prev_loc = group[0].get('location', {}).get('UNLocationCode', '')
        curr_loc = tc.get('location', {}).get('UNLocationCode', '')
        if curr_loc and curr_loc == prev_loc:
            group.append(tc)
        else:
            merged.append(_collapse_group(group))
            group = [tc]
    merged.append(_collapse_group(group))
    return merged


def _collapse_group(group: list) -> dict:
    """Collapse a group of same-port calls into one synthetic call dict."""
    if len(group) == 1:
        return group[0]

    first, last = group[0], group[-1]
    first_ts = first.get('timeStamps', [])
    last_ts  = last.get('timeStamps', [])

    def _pick(ts_list, event_type, classifier):
        for ts in ts_list:
            if ts.get('eventTypeCode') == event_type and ts.get('eventClassifierCode') == classifier:
                return ts
        return None

    # Build merged timestamp list: arrival from first, departure from last
    merged_ts = []
    for classifier in ('ACT', 'EST', 'PLN'):
        arri = _pick(first_ts, 'ARRI', classifier)
        depa = _pick(last_ts,  'DEPA', classifier)
        if arri:
            merged_ts.append(arri)
        if depa:
            merged_ts.append(depa)

    call_refs = ', '.join(
        tc.get('transportCallReference', '') for tc in group if tc.get('transportCallReference')
    )
    return {
        **first,
        'timeStamps': merged_ts,
        'transportCallReference': call_refs,
        # portVisitReference stays from first (same visit)
    }


# ── upsert helpers ────────────────────────────────────────────────────── #

def _upsert_vessel(imo: str, name: str) -> Vessel:
    imo  = _str(imo, 100)
    name = _str(name or 'Unknown', 100)
    code = _str(name[:10], 10)
    vessel, _ = Vessel.objects.update_or_create(
        imo=imo,
        defaults={'name': name, 'code': code},
    )
    return vessel


def _upsert_service(service_code: str, service_name: str = '') -> Service:
    code = _str(service_code or 'UNKNOWN', 25)
    name = _str(service_name or service_code or 'Unknown Service', 255)
    service, _ = Service.objects.update_or_create(
        code=code,
        defaults={'name': name},
    )
    return service


def _upsert_port(un_location_code: str, facility_code: str = '') -> Port:
    code = _str(un_location_code, 25)
    if not code:
        return None
    name = _str(facility_code or un_location_code, 255)
    port, _ = Port.objects.get_or_create(
        code=code,
        defaults={'name': name},
    )
    return port


# ── main sync ─────────────────────────────────────────────────────────── #

def sync_xpress(start_date: str, vessel_imos: list = None) -> dict:
    """
    Fetch vessel schedules from the Xpress API and upsert into local DB.

    Response structure: services[] → vesselSchedules[] → transportCalls[]
    Transport calls are grouped by carrierExportVoyageNumber to create one
    VesselSchedule record per voyage leg per vessel.

    Args:
        start_date   : ISO date string (YYYY-MM-DD).
        vessel_imos  : Explicit IMO list; None = auto-load from Vessel table.

    Returns a summary dict: {vessels, schedules, port_of_calls, errors}.
    """
    counters = {'vessels': 0, 'schedules': 0, 'port_of_calls': 0, 'errors': []}

    # Resolve IMO list
    if vessel_imos is None:
        vessel_imos = list(
            Vessel.objects.exclude(imo='').exclude(imo__isnull=True)
            .values_list('imo', flat=True)
        )

    print(f"[XPRESS] vessel_imos resolved: {vessel_imos}")

    # Collect raw response dicts — one per IMO (or one un-filtered seed call)
    raw_responses = []
    if not vessel_imos:
        print("[XPRESS] No IMOs in DB — making unfiltered seed call")
        try:
            raw_responses.append(fetch_vessel_schedules(start_date))
        except Exception:
            raise
    else:
        for imo in vessel_imos:
            try:
                print(f"[XPRESS] Fetching for IMO={imo}")
                resp = fetch_vessel_schedules(start_date, vessel_imo=imo)
                print(f"[XPRESS] Response type={type(resp).__name__}  top-level keys={list(resp.keys()) if isinstance(resp, dict) else 'LIST'}")
                raw_responses.append(resp)
            except Exception as exc:
                print(f"[XPRESS] ERROR for IMO={imo}: {exc}")
                counters['errors'].append(f"IMO {imo}: {exc}")
        if not raw_responses and counters['errors']:
            raise requests.HTTPError(counters['errors'][-1])

    print(f"[XPRESS] {len(raw_responses)} response(s) to process")

    # ── Process each API response ──────────────────────────────────────── #
    for resp_idx, resp_data in enumerate(raw_responses):
        if not isinstance(resp_data, dict):
            print(f"[XPRESS] Response {resp_idx} is not a dict — type={type(resp_data).__name__}  value={resp_data}")
            counters['errors'].append(f"Unexpected response type: {type(resp_data).__name__}")
            continue

        services = resp_data.get('services', [])
        print('response data: ', resp_data)
        print(f"[XPRESS] Response {resp_idx}: top-level keys={list(resp_data.keys())}  services count={len(services)}")
        print('services: ', services)

        for svc_entry in services:
            service_code = svc_entry.get('carrierServiceCode', '')
            service_name = svc_entry.get('carrierServiceName', '')
            print(f"[XPRESS]   Service: {service_name!r} ({service_code!r})  vesselSchedules={len(svc_entry.get('vesselSchedules', []))}")
            service = _upsert_service(service_code, service_name)

            for vs in svc_entry.get('vesselSchedules', []):
                vessel_imo  = _str(vs.get('vesselImoNumber', ''), 100)
                vessel_name = _str(vs.get('vesselName', 'Unknown'), 100)
                print(f"[XPRESS]     Vessel: {vessel_name!r}  IMO={vessel_imo!r}  isDummy={vs.get('isDummyVessel')}  transportCalls={len(vs.get('transportCalls', []))}")

                try:
                    vessel = _upsert_vessel(vessel_imo, vessel_name)
                    counters['vessels'] += 1
                except Exception as exc:
                    print(f"[XPRESS]     ERROR upserting vessel: {exc}")
                    counters['errors'].append(f"Vessel upsert error ({vessel_imo}): {exc}")
                    continue

                transport_calls = vs.get('transportCalls', [])
                print(f"[XPRESS]     {len(transport_calls)} transport call(s)")

                # ── Group transport calls by export voyage number ──────── #
                # Each unique export voyage becomes one VesselSchedule row.
                voyage_groups: dict[str, list] = {}
                for tc in transport_calls:
                    voy = (tc.get('carrierExportVoyageNumber')
                           or tc.get('carrierImportVoyageNumber')
                           or service_code)
                    voyage_groups.setdefault(voy, []).append(tc)

                print(f"[XPRESS]     voyage groups: {list(voyage_groups.keys())}")

                # prev_voyage_map: voyage_no → predecessor voyage string
                prev_voyage_map: dict[str, str] = {}

                for voyage_no, calls in voyage_groups.items():
                    print(f"[XPRESS]       voyage={voyage_no!r}  calls={len(calls)}")
                    try:
                        # ── Detect previous voyage ─────────────────────────── #
                        # A transition call has carrierImportVoyageNumber ≠ carrierExportVoyageNumber.
                        # The import voyage of that call is the predecessor.
                        prev_voyage = None
                        for tc in calls:
                            imp = tc.get('carrierImportVoyageNumber', '')
                            if imp and imp != voyage_no:
                                prev_voyage = imp
                                break
                        if prev_voyage:
                            prev_voyage_map[voyage_no] = prev_voyage
                            print(f"[XPRESS]         prev_voyage={prev_voyage!r}")

                        # ── Derive direction from voyage suffix ────────────── #
                        direction = None
                        suffix = voyage_no[-1].upper() if voyage_no else ''
                        if suffix == 'E':
                            direction = 'EAST'
                        elif suffix == 'W':
                            direction = 'WEST'

                        # Schedule-level times: first call arrival → last call departure
                        first_ts = calls[0].get('timeStamps', [])
                        last_ts  = calls[-1].get('timeStamps', [])

                        arrival_berthed = (
                            _get_timestamps(first_ts, 'ARRI', 'ACT') or
                            _get_timestamps(first_ts, 'ARRI', 'EST')
                        )
                        departure_time = (
                            _get_timestamps(last_ts, 'DEPA', 'ACT') or
                            _get_timestamps(last_ts, 'DEPA', 'EST')
                        )

                        vessel_schedule, _ = VesselSchedule.objects.update_or_create(
                            voyage=_str(voyage_no, 35),
                            vessel=vessel,
                            defaults={
                                'service': service,
                                'arrival_berthed': arrival_berthed,
                                'departure_time': departure_time,
                                'status': 'UCMP',
                                'direction': direction,
                            }
                        )
                        counters['schedules'] += 1
                        logger.info("      Voyage %s (%s): %d port call(s)", voyage_no, direction, len(calls))

                        # Merge consecutive calls at the same port before saving
                        deduped_calls = _merge_consecutive_same_port(calls)
                        print(f"[XPRESS]         port calls: {len(calls)} raw → {len(deduped_calls)} after merge")

                        # Clear old port calls for this voyage before re-importing
                        vessel_schedule.port_of_calls.all().delete()

                        for seq, tc in enumerate(deduped_calls, start=1):
                            location = tc.get('location', {})
                            un_loc   = location.get('UNLocationCode', '')
                            fac_code = location.get('facilitySMDGCode', '')
                            port = _upsert_port(un_loc, fac_code)
                            if not port:
                                logger.warning("        skipping call %d — no UNLocationCode", seq)
                                continue

                            timestamps = tc.get('timeStamps', [])
                            eta = _get_timestamps(timestamps, 'ARRI', 'EST')
                            etd = _get_timestamps(timestamps, 'DEPA', 'EST')
                            ata = _get_timestamps(timestamps, 'ARRI', 'ACT')
                            atd = _get_timestamps(timestamps, 'DEPA', 'ACT')

                            # to_port = UNLocationCode of the next call in the deduped list
                            to_port = None
                            if seq < len(deduped_calls):
                                next_loc = deduped_calls[seq].get('location', {}).get('UNLocationCode', '')
                                if next_loc:
                                    to_port = _upsert_port(next_loc)

                            if atd:
                                call_status = 'SAILED'
                            elif ata:
                                call_status = 'ARRIVED'
                            else:
                                call_status = 'NOT ARRIVED'

                            PortOfCall.objects.create(
                                vessel_schedule=vessel_schedule,
                                port=port,
                                to_port=to_port,
                                eta=eta, etd=etd, ata=ata, atd=atd,
                                status=call_status,
                                port_status='ACTIVE',
                                call_no=_str(tc.get('transportCallReference', ''), 255),
                                port_order=seq,
                            )
                            counters['port_of_calls'] += 1

                    except Exception as exc:
                        import traceback
                        msg = f"Voyage {voyage_no} ({vessel_imo}): {exc}"
                        print(f"[XPRESS]       ERROR: {msg}")
                        print(traceback.format_exc())
                        logger.error("%s\n%s", msg, traceback.format_exc())
                        counters['errors'].append(msg)

                # ── Wire previous_schedule FK (second pass) ────────────── #
                # All voyage schedules for this vessel are now saved; link them.
                for voyage_no, prev_voyage_no in prev_voyage_map.items():
                    try:
                        prev_sched = VesselSchedule.objects.get(voyage=prev_voyage_no, vessel=vessel)
                        VesselSchedule.objects.filter(voyage=voyage_no, vessel=vessel).update(
                            previous_schedule=prev_sched
                        )
                        print(f"[XPRESS]     Linked {voyage_no} → prev={prev_voyage_no}")
                    except VesselSchedule.DoesNotExist:
                        pass  # prev voyage not in DB (outside the sync window) — that's fine

    print(f"[XPRESS] DONE: {counters}")
    return counters
