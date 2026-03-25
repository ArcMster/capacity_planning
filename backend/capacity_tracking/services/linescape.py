"""
Linescape Schedule API v1.16 service layer.

Base URL  : settings.LINESCAPE_URL
Auth      : x-api-key header (settings.LINESCAPE_API_KEY)
Docs      : https://linescape-downloads.s3.amazonaws.com/schedule-api/latest/reference.html

All public methods accept only the query parameters documented by the API.
They return the raw parsed JSON dict so callers can forward it as-is or
post-process it.
"""
import requests
from django.conf import settings


class LinescapeService:
    def __init__(self):
        self.base_url = settings.LINESCAPE_URL.rstrip("/")
        self.session = requests.Session()
        self.session.headers.update({
            "x-api-key": settings.LINESCAPE_API_KEY,
            "Accept": "application/json",
        })

    def _get(self, endpoint: str, params: dict) -> dict:
        """Make a GET request, strip None values, and return parsed JSON."""
        clean_params = {k: v for k, v in params.items() if v not in (None, "", [])}
        url = f"{self.base_url}/{endpoint}"
        response = self.session.get(url, params=clean_params, timeout=30)
        response.raise_for_status()
        return response.json()

    # ------------------------------------------------------------------ #
    # carriers                                                             #
    # ------------------------------------------------------------------ #
    def get_carriers(
        self,
        id=None, scac=None, name=None, search=None,
        has_schedules=None, limit=None, offset=None,
    ) -> dict:
        """Return carriers matching the specified criteria."""
        return self._get("carriers", locals())

    # ------------------------------------------------------------------ #
    # contacts                                                             #
    # ------------------------------------------------------------------ #
    def get_contacts(
        self,
        carrier_id=None, carrier_scac=None,
        country_id=None, limit=None, offset=None,
    ) -> dict:
        """Return contacts for a specified carrier."""
        return self._get("contacts", locals())

    # ------------------------------------------------------------------ #
    # locations                                                            #
    # ------------------------------------------------------------------ #
    def get_locations(self, search=None, limit=None, offset=None) -> dict:
        """Return countries and/or regions matching criteria."""
        return self._get("locations", locals())

    # ------------------------------------------------------------------ #
    # portcalls                                                            #
    # ------------------------------------------------------------------ #
    def get_portcalls(
        self,
        schedule_id=None, port_id=None, port_code=None,
        vessel_id=None, vessel_imo=None, voyage=None,
        carriers_id=None, carriers_scac=None,
        carriers_id__ne=None, carriers_scac__ne=None,
        carrier_kinds=None,
        routes_id=None, routes_code=None,
        eta__gte=None, eta__lte=None, eta__lt=None,
        etd__gte=None, etd__lte=None, etd__lt=None,
        sort=None, with_terms=None,
        limit=None, offset=None,
    ) -> dict:
        """Return vessel port calls matching specified criteria."""
        params = {
            "schedule_id": schedule_id, "port_id": port_id, "port_code": port_code,
            "vessel_id": vessel_id, "vessel_imo": vessel_imo, "voyage": voyage,
            "carriers_id": carriers_id, "carriers_scac": carriers_scac,
            "carriers_id.ne": carriers_id__ne, "carriers_scac.ne": carriers_scac__ne,
            "carrier_kinds": carrier_kinds,
            "routes_id": routes_id, "routes_code": routes_code,
            "eta.gte": eta__gte, "eta.lte": eta__lte, "eta.lt": eta__lt,
            "etd.gte": etd__gte, "etd.lte": etd__lte, "etd.lt": etd__lt,
            "sort": sort, "with_terms": with_terms,
            "limit": limit, "offset": offset,
        }
        return self._get("portcalls", params)

    # ------------------------------------------------------------------ #
    # portpairs                                                            #
    # ------------------------------------------------------------------ #
    def get_portpairs(
        self,
        carrier_id=None, carrier_scac=None,
        end_date__gte=None, end_date__lte=None, end_date__lt=None,
        limit=None, offset=None,
    ) -> dict:
        """Return origin/destination port-pairs available for a carrier."""
        params = {
            "carrier_id": carrier_id, "carrier_scac": carrier_scac,
            "end_date.gte": end_date__gte, "end_date.lte": end_date__lte,
            "end_date.lt": end_date__lt,
            "limit": limit, "offset": offset,
        }
        return self._get("portpairs", params)

    # ------------------------------------------------------------------ #
    # ports                                                                #
    # ------------------------------------------------------------------ #
    def get_ports(
        self,
        id=None, code=None, name=None, region_id=None, country_id=None,
        search=None, with_terms=None, in_schedules=None,
        limit=None, offset=None,
    ) -> dict:
        """Return ports matching specified criteria."""
        return self._get("ports", locals())

    # ------------------------------------------------------------------ #
    # routes                                                               #
    # ------------------------------------------------------------------ #
    def get_routes(
        self,
        id=None, code=None, name=None,
        vessel_id=None, vessel_imo=None,
        carrier_id=None, carrier_scac=None,
        search=None, ports_id=None, ports_code=None,
        start_date__gte=None, start_date__lte=None, start_date__lt=None,
        end_date__gte=None, end_date__lte=None, end_date__lt=None,
        with_terms=None, limit=None, offset=None,
    ) -> dict:
        """Return routes matching specified criteria."""
        params = {
            "id": id, "code": code, "name": name,
            "vessel_id": vessel_id, "vessel_imo": vessel_imo,
            "carrier_id": carrier_id, "carrier_scac": carrier_scac,
            "search": search, "ports_id": ports_id, "ports_code": ports_code,
            "start_date.gte": start_date__gte, "start_date.lte": start_date__lte,
            "start_date.lt": start_date__lt,
            "end_date.gte": end_date__gte, "end_date.lte": end_date__lte,
            "end_date.lt": end_date__lt,
            "with_terms": with_terms, "limit": limit, "offset": offset,
        }
        return self._get("routes", params)

    # ------------------------------------------------------------------ #
    # sailings                                                             #
    # ------------------------------------------------------------------ #
    def get_sailings(
        self,
        origins_id=None, origins_code=None,
        destinations_id=None, destinations_code=None,
        duration__lte=None, duration__gte=None,
        carriers_id=None, carriers_scac=None,
        carriers_id__ne=None, carriers_scac__ne=None,
        carrier_kinds=None, transhipment_counts=None,
        start_date__gte=None, start_date__lte=None, start_date__lt=None,
        end_date__gte=None, end_date__lte=None, end_date__lt=None,
        sort=None, with_terms=None, with_distances=None,
        with_nearby_origins=None, with_nearby_destinations=None,
        with_alias_ports=None,
        limit=None, offset=None,
    ) -> dict:
        """Return voyages between specified origins and destinations."""
        params = {
            "origins_id": origins_id, "origins_code": origins_code,
            "destinations_id": destinations_id, "destinations_code": destinations_code,
            "duration.lte": duration__lte, "duration.gte": duration__gte,
            "carriers_id": carriers_id, "carriers_scac": carriers_scac,
            "carriers_id.ne": carriers_id__ne, "carriers_scac.ne": carriers_scac__ne,
            "carrier_kinds": carrier_kinds, "transhipment_counts": transhipment_counts,
            "start_date.gte": start_date__gte, "start_date.lte": start_date__lte,
            "start_date.lt": start_date__lt,
            "end_date.gte": end_date__gte, "end_date.lte": end_date__lte,
            "end_date.lt": end_date__lt,
            "sort": sort, "with_terms": with_terms, "with_distances": with_distances,
            "with_nearby_origins": with_nearby_origins,
            "with_nearby_destinations": with_nearby_destinations,
            "with_alias_ports": with_alias_ports,
            "limit": limit, "offset": offset,
        }
        return self._get("sailings", params)

    # ------------------------------------------------------------------ #
    # tracking                                                             #
    # ------------------------------------------------------------------ #
    def get_tracking(
        self,
        vessel_id=None, vessel_imo=None,
        ports_id=None, ports_code=None,
        sort=None, with_nearby_ports=None,
        limit=None, offset=None,
    ) -> dict:
        """Return actual (historical) port calls matching criteria."""
        return self._get("tracking", locals())

    # ------------------------------------------------------------------ #
    # usage                                                                #
    # ------------------------------------------------------------------ #
    def get_usage(self) -> dict:
        """Return remaining API quota for the current period."""
        return self._get("usage", {})

    # ------------------------------------------------------------------ #
    # vessels                                                              #
    # ------------------------------------------------------------------ #
    def get_vessels(
        self,
        id=None, imo=None, call_sign=None, mmsi=None, name=None,
        carrier_id=None, carrier_scac=None,
        search=None, sort=None,
        limit=None, offset=None,
    ) -> dict:
        """Return vessels matching specified criteria."""
        return self._get("vessels", locals())

    # ------------------------------------------------------------------ #
    # voyages                                                              #
    # ------------------------------------------------------------------ #
    def get_voyages(
        self,
        id=None, vessel_id=None, vessel_imo=None, voyage=None,
        route_id=None, carrier_id=None, carrier_scac=None,
        start_port_id=None, start_port_code=None,
        end_port_id=None, end_port_code=None,
        start_date__gte=None, start_date__lte=None, start_date__lt=None,
        end_date__gte=None, end_date__lte=None, end_date__lt=None,
        carrier_kinds=None, sort=None, with_terms=None,
        limit=None, offset=None,
    ) -> dict:
        """Return vessel schedules (voyages) matching criteria."""
        params = {
            "id": id, "vessel_id": vessel_id, "vessel_imo": vessel_imo,
            "voyage": voyage, "route_id": route_id,
            "carrier_id": carrier_id, "carrier_scac": carrier_scac,
            "start_port_id": start_port_id, "start_port_code": start_port_code,
            "end_port_id": end_port_id, "end_port_code": end_port_code,
            "start_date.gte": start_date__gte, "start_date.lte": start_date__lte,
            "start_date.lt": start_date__lt,
            "end_date.gte": end_date__gte, "end_date.lte": end_date__lte,
            "end_date.lt": end_date__lt,
            "carrier_kinds": carrier_kinds, "sort": sort, "with_terms": with_terms,
            "limit": limit, "offset": offset,
        }
        return self._get("voyages", params)
