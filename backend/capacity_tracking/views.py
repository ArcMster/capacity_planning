import requests
from django.conf import settings
from rest_framework import viewsets, filters, status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from .models import Vessel, Service, Port, Terminal, VesselSchedule, PortOfCall, SlotOpening, SlotWeightStatus
from .serializers import (
    VesselSerializer, ServiceSerializer, PortSerializer, TerminalSerializer,
    VesselScheduleSerializer, PortOfCallSerializer, SlotOpeningSerializer, SlotWeightStatusSerializer
)
from .services.xpress import sync_xpress


@api_view(['POST'])
def sync_from_xpress(request):
    """Fetch vessel schedules from the Xpress DCSA API and sync into local DB.

    Body (JSON, all optional):
        start_date  – ISO date string YYYY-MM-DD (defaults to today UTC)
        vessel_imos – list of IMO strings to query; omit to use all DB vessels
    """
    from datetime import date as _date
    start_date = request.data.get('start_date') or str(_date.today())
    vessel_imos = request.data.get('vessel_imos')  # None → auto-detect from DB

    try:
        result = sync_xpress(start_date, vessel_imos)
        has_errors = len(result['errors']) > 0
        return Response(result, status=status.HTTP_207_MULTI_STATUS if has_errors else status.HTTP_200_OK)
    except requests.HTTPError as exc:
        resp = exc.response
        code = resp.status_code if resp is not None else 502
        # Try to extract the actual error body from the upstream API response
        try:
            upstream_body = resp.json()
        except Exception:
            upstream_body = resp.text if resp is not None else str(exc)
        return Response({
            'detail': f'Xpress API returned {code}',
            'upstream_status': code,
            'upstream_url': str(resp.url) if resp is not None else settings.XPRESS_VESSEL_SCHEDULE_API,
            'upstream_error': upstream_body,
        }, status=code)
    except requests.RequestException as exc:
        return Response({'detail': f'Connection error: {exc}'}, status=status.HTTP_502_BAD_GATEWAY)


class VesselViewSet(viewsets.ModelViewSet):
    queryset = Vessel.objects.all()
    serializer_class = VesselSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'code']


class ServiceViewSet(viewsets.ModelViewSet):
    queryset = Service.objects.all()
    serializer_class = ServiceSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['name', 'code']


class PortViewSet(viewsets.ModelViewSet):
    queryset = Port.objects.all()
    serializer_class = PortSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['name', 'code']


class TerminalViewSet(viewsets.ModelViewSet):
    queryset = Terminal.objects.select_related('port').all()
    serializer_class = TerminalSerializer
    filter_backends = [filters.SearchFilter, DjangoFilterBackend]
    search_fields = ['name', 'code']
    filterset_fields = ['port']


class VesselScheduleViewSet(viewsets.ModelViewSet):
    queryset = VesselSchedule.objects.select_related('vessel', 'service').all()
    serializer_class = VesselScheduleSerializer
    filter_backends = [filters.SearchFilter, DjangoFilterBackend, filters.OrderingFilter]
    search_fields = ['voyage', 'vessel__name']
    filterset_fields = ['vessel', 'service', 'status', 'direction']
    ordering_fields = ['arrival_berthed', 'departure_time']


class PortOfCallViewSet(viewsets.ModelViewSet):
    queryset = PortOfCall.objects.select_related('port', 'to_port', 'terminal', 'vessel_schedule').all()
    serializer_class = PortOfCallSerializer
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['vessel_schedule', 'port', 'status', 'port_status']
    ordering_fields = ['port_order', 'eta', 'etd']


class SlotOpeningViewSet(viewsets.ModelViewSet):
    queryset = SlotOpening.objects.select_related(
        'vessel', 'vessel_schedule', 'port', 'to_port', 'operator'
    ).prefetch_related('weight_statuses').all()
    serializer_class = SlotOpeningSerializer
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['vessel_schedule', 'vessel', 'port', 'to_port', 'operator', 'opening_criteria']


class SlotWeightStatusViewSet(viewsets.ModelViewSet):
    queryset = SlotWeightStatus.objects.select_related('slot_opening').all()
    serializer_class = SlotWeightStatusSerializer
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['slot_opening', 'status']
