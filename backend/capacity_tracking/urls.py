from django.urls import path
from rest_framework.routers import DefaultRouter
from .views import (
    VesselViewSet, ServiceViewSet, PortViewSet, TerminalViewSet,
    VesselScheduleViewSet, PortOfCallViewSet, SlotOpeningViewSet, SlotWeightStatusViewSet,
    sync_from_xpress,
)
from . import views_linescape as ls

router = DefaultRouter()
router.register(r'vessels', VesselViewSet)
router.register(r'services', ServiceViewSet)
router.register(r'ports', PortViewSet)
router.register(r'terminals', TerminalViewSet)
router.register(r'vessel-schedules', VesselScheduleViewSet)
router.register(r'port-of-calls', PortOfCallViewSet)
router.register(r'slot-openings', SlotOpeningViewSet)
router.register(r'slot-weight-statuses', SlotWeightStatusViewSet)

# Linescape API proxy endpoints — all prefixed with /api/linescape/
linescape_urlpatterns = [
    path('linescape/carriers/',        ls.carriers,         name='ls-carriers'),
    path('linescape/contacts/',        ls.contacts,         name='ls-contacts'),
    path('linescape/locations/',       ls.locations,        name='ls-locations'),
    path('linescape/portcalls/',       ls.portcalls,        name='ls-portcalls'),
    path('linescape/portpairs/',       ls.portpairs,        name='ls-portpairs'),
    path('linescape/ports/',           ls.ports_external,   name='ls-ports'),
    path('linescape/routes/',          ls.routes,           name='ls-routes'),
    path('linescape/sailings/',        ls.sailings,         name='ls-sailings'),
    path('linescape/tracking/',        ls.tracking,         name='ls-tracking'),
    path('linescape/usage/',           ls.usage,            name='ls-usage'),
    path('linescape/vessels/',         ls.vessels_external, name='ls-vessels'),
    path('linescape/voyages/',         ls.voyages,          name='ls-voyages'),
]

urlpatterns = router.urls + linescape_urlpatterns + [
    path('sync/xpress/', sync_from_xpress, name='sync-xpress'),
]
