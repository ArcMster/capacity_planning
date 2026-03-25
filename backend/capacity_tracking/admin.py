from django.contrib import admin
from .models import Vessel, Service, Port, Terminal, VesselSchedule, PortOfCall, SlotOpening, SlotWeightStatus


@admin.register(Vessel)
class VesselAdmin(admin.ModelAdmin):
    list_display = ['name', 'code', 'current_latitude', 'current_longitude']
    search_fields = ['name', 'code']


@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    list_display = ['name', 'code']
    search_fields = ['name', 'code']


@admin.register(Port)
class PortAdmin(admin.ModelAdmin):
    list_display = ['name', 'code']
    search_fields = ['name', 'code']


@admin.register(Terminal)
class TerminalAdmin(admin.ModelAdmin):
    list_display = ['name', 'code', 'port']
    search_fields = ['name', 'code']
    list_filter = ['port']


class PortOfCallInline(admin.TabularInline):
    model = PortOfCall
    extra = 0
    fields = ['port', 'terminal', 'eta', 'etd', 'ata', 'atd', 'status', 'port_status', 'port_order']


@admin.register(VesselSchedule)
class VesselScheduleAdmin(admin.ModelAdmin):
    list_display = ['voyage', 'vessel', 'service', 'status', 'direction', 'arrival_berthed', 'departure_time']
    search_fields = ['voyage', 'vessel__name']
    list_filter = ['status', 'direction', 'service']
    inlines = [PortOfCallInline]


@admin.register(PortOfCall)
class PortOfCallAdmin(admin.ModelAdmin):
    list_display = ['vessel_schedule', 'port', 'port_order', 'eta', 'etd', 'status', 'port_status']
    list_filter = ['status', 'port_status']
    search_fields = ['vessel_schedule__voyage', 'port__name']


class SlotWeightStatusInline(admin.TabularInline):
    model = SlotWeightStatus
    extra = 0


@admin.register(SlotOpening)
class SlotOpeningAdmin(admin.ModelAdmin):
    list_display = ['vessel', 'vessel_schedule', 'opening_criteria', 'port', 'to_port', 'operator']
    list_filter = ['opening_criteria']
    inlines = [SlotWeightStatusInline]


@admin.register(SlotWeightStatus)
class SlotWeightStatusAdmin(admin.ModelAdmin):
    list_display = ['slot_opening', 'status', 'total_slots', 'used_slots', 'provisioned_slots']
    list_filter = ['status']
