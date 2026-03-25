"""
Proxy views for the Linescape Schedule API.

Each view:
 - Reads query params from the incoming request
 - Calls the LinescapeService method
 - Returns the result as JSON

Errors from the upstream API are forwarded with the original status code.
"""
import requests
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status

from .services.linescape import LinescapeService


def _svc():
    return LinescapeService()


def _proxy(fn, *args, **kwargs):
    """Call a service method and wrap exceptions into DRF Responses."""
    try:
        return Response(fn(*args, **kwargs))
    except requests.HTTPError as exc:
        code = exc.response.status_code if exc.response is not None else 502
        try:
            detail = exc.response.json()
        except Exception:
            detail = str(exc)
        return Response({"detail": detail}, status=code)
    except requests.RequestException as exc:
        return Response({"detail": str(exc)}, status=status.HTTP_502_BAD_GATEWAY)


# ── carriers ──────────────────────────────────────────────────────────── #
@api_view(["GET"])
def carriers(request):
    q = request.query_params
    return _proxy(
        _svc().get_carriers,
        id=q.get("id"), scac=q.get("scac"), name=q.get("name"),
        search=q.get("search"), has_schedules=q.get("has_schedules"),
        limit=q.get("limit"), offset=q.get("offset"),
    )


# ── contacts ──────────────────────────────────────────────────────────── #
@api_view(["GET"])
def contacts(request):
    q = request.query_params
    return _proxy(
        _svc().get_contacts,
        carrier_id=q.get("carrier_id"), carrier_scac=q.get("carrier_scac"),
        country_id=q.get("country_id"),
        limit=q.get("limit"), offset=q.get("offset"),
    )


# ── locations ─────────────────────────────────────────────────────────── #
@api_view(["GET"])
def locations(request):
    q = request.query_params
    return _proxy(
        _svc().get_locations,
        search=q.get("search"),
        limit=q.get("limit"), offset=q.get("offset"),
    )


# ── portcalls ─────────────────────────────────────────────────────────── #
@api_view(["GET"])
def portcalls(request):
    q = request.query_params
    return _proxy(
        _svc().get_portcalls,
        schedule_id=q.get("schedule_id"), port_id=q.get("port_id"),
        port_code=q.get("port_code"), vessel_id=q.get("vessel_id"),
        vessel_imo=q.get("vessel_imo"), voyage=q.get("voyage"),
        carriers_id=q.get("carriers_id"), carriers_scac=q.get("carriers_scac"),
        carriers_id__ne=q.get("carriers_id.ne"), carriers_scac__ne=q.get("carriers_scac.ne"),
        carrier_kinds=q.get("carrier_kinds"),
        routes_id=q.get("routes_id"), routes_code=q.get("routes_code"),
        eta__gte=q.get("eta.gte"), eta__lte=q.get("eta.lte"), eta__lt=q.get("eta.lt"),
        etd__gte=q.get("etd.gte"), etd__lte=q.get("etd.lte"), etd__lt=q.get("etd.lt"),
        sort=q.get("sort"), with_terms=q.get("with_terms"),
        limit=q.get("limit"), offset=q.get("offset"),
    )


# ── portpairs ─────────────────────────────────────────────────────────── #
@api_view(["GET"])
def portpairs(request):
    q = request.query_params
    return _proxy(
        _svc().get_portpairs,
        carrier_id=q.get("carrier_id"), carrier_scac=q.get("carrier_scac"),
        end_date__gte=q.get("end_date.gte"), end_date__lte=q.get("end_date.lte"),
        end_date__lt=q.get("end_date.lt"),
        limit=q.get("limit"), offset=q.get("offset"),
    )


# ── ports ─────────────────────────────────────────────────────────────── #
@api_view(["GET"])
def ports_external(request):
    q = request.query_params
    return _proxy(
        _svc().get_ports,
        id=q.get("id"), code=q.get("code"), name=q.get("name"),
        region_id=q.get("region_id"), country_id=q.get("country_id"),
        search=q.get("search"), with_terms=q.get("with_terms"),
        in_schedules=q.get("in_schedules"),
        limit=q.get("limit"), offset=q.get("offset"),
    )


# ── routes ────────────────────────────────────────────────────────────── #
@api_view(["GET"])
def routes(request):
    q = request.query_params
    return _proxy(
        _svc().get_routes,
        id=q.get("id"), code=q.get("code"), name=q.get("name"),
        vessel_id=q.get("vessel_id"), vessel_imo=q.get("vessel_imo"),
        carrier_id=q.get("carrier_id"), carrier_scac=q.get("carrier_scac"),
        search=q.get("search"), ports_id=q.get("ports_id"), ports_code=q.get("ports_code"),
        start_date__gte=q.get("start_date.gte"), start_date__lte=q.get("start_date.lte"),
        start_date__lt=q.get("start_date.lt"),
        end_date__gte=q.get("end_date.gte"), end_date__lte=q.get("end_date.lte"),
        end_date__lt=q.get("end_date.lt"),
        with_terms=q.get("with_terms"),
        limit=q.get("limit"), offset=q.get("offset"),
    )


# ── sailings ──────────────────────────────────────────────────────────── #
@api_view(["GET"])
def sailings(request):
    q = request.query_params
    return _proxy(
        _svc().get_sailings,
        origins_id=q.get("origins_id"), origins_code=q.get("origins_code"),
        destinations_id=q.get("destinations_id"), destinations_code=q.get("destinations_code"),
        duration__lte=q.get("duration.lte"), duration__gte=q.get("duration.gte"),
        carriers_id=q.get("carriers_id"), carriers_scac=q.get("carriers_scac"),
        carriers_id__ne=q.get("carriers_id.ne"), carriers_scac__ne=q.get("carriers_scac.ne"),
        carrier_kinds=q.get("carrier_kinds"),
        transhipment_counts=q.get("transhipment_counts"),
        start_date__gte=q.get("start_date.gte"), start_date__lte=q.get("start_date.lte"),
        start_date__lt=q.get("start_date.lt"),
        end_date__gte=q.get("end_date.gte"), end_date__lte=q.get("end_date.lte"),
        end_date__lt=q.get("end_date.lt"),
        sort=q.get("sort"), with_terms=q.get("with_terms"),
        with_distances=q.get("with_distances"),
        with_nearby_origins=q.get("with_nearby_origins"),
        with_nearby_destinations=q.get("with_nearby_destinations"),
        with_alias_ports=q.get("with_alias_ports"),
        limit=q.get("limit"), offset=q.get("offset"),
    )


# ── tracking ──────────────────────────────────────────────────────────── #
@api_view(["GET"])
def tracking(request):
    q = request.query_params
    return _proxy(
        _svc().get_tracking,
        vessel_id=q.get("vessel_id"), vessel_imo=q.get("vessel_imo"),
        ports_id=q.get("ports_id"), ports_code=q.get("ports_code"),
        sort=q.get("sort"), with_nearby_ports=q.get("with_nearby_ports"),
        limit=q.get("limit"), offset=q.get("offset"),
    )


# ── usage ─────────────────────────────────────────────────────────────── #
@api_view(["GET"])
def usage(request):
    return _proxy(_svc().get_usage)


# ── vessels (external) ────────────────────────────────────────────────── #
@api_view(["GET"])
def vessels_external(request):
    q = request.query_params
    return _proxy(
        _svc().get_vessels,
        id=q.get("id"), imo=q.get("imo"), call_sign=q.get("call_sign"),
        mmsi=q.get("mmsi"), name=q.get("name"),
        carrier_id=q.get("carrier_id"), carrier_scac=q.get("carrier_scac"),
        search=q.get("search"), sort=q.get("sort"),
        limit=q.get("limit"), offset=q.get("offset"),
    )


# ── voyages ───────────────────────────────────────────────────────────── #
@api_view(["GET"])
def voyages(request):
    q = request.query_params
    return _proxy(
        _svc().get_voyages,
        id=q.get("id"), vessel_id=q.get("vessel_id"), vessel_imo=q.get("vessel_imo"),
        voyage=q.get("voyage"), route_id=q.get("route_id"),
        carrier_id=q.get("carrier_id"), carrier_scac=q.get("carrier_scac"),
        start_port_id=q.get("start_port_id"), start_port_code=q.get("start_port_code"),
        end_port_id=q.get("end_port_id"), end_port_code=q.get("end_port_code"),
        start_date__gte=q.get("start_date.gte"), start_date__lte=q.get("start_date.lte"),
        start_date__lt=q.get("start_date.lt"),
        end_date__gte=q.get("end_date.gte"), end_date__lte=q.get("end_date.lte"),
        end_date__lt=q.get("end_date.lt"),
        carrier_kinds=q.get("carrier_kinds"), sort=q.get("sort"),
        with_terms=q.get("with_terms"),
        limit=q.get("limit"), offset=q.get("offset"),
    )
