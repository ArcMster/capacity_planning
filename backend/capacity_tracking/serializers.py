from rest_framework import serializers
from .models import Vessel, Service, Port, Terminal, VesselSchedule, PortOfCall, SlotOpening, SlotWeightStatus


class VesselSerializer(serializers.ModelSerializer):
    class Meta:
        model = Vessel
        fields = '__all__'


class ServiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Service
        fields = '__all__'


class PortSerializer(serializers.ModelSerializer):
    class Meta:
        model = Port
        fields = '__all__'


class TerminalSerializer(serializers.ModelSerializer):
    port_name = serializers.CharField(source='port.name', read_only=True)

    class Meta:
        model = Terminal
        fields = '__all__'


class VesselScheduleSerializer(serializers.ModelSerializer):
    vessel_name = serializers.CharField(source='vessel.name', read_only=True)
    service_name = serializers.CharField(source='service.name', read_only=True)
    previous_voyage = serializers.CharField(source='previous_schedule.voyage', read_only=True, default=None)

    class Meta:
        model = VesselSchedule
        fields = '__all__'


class PortOfCallSerializer(serializers.ModelSerializer):
    port_name = serializers.CharField(source='port.name', read_only=True)
    to_port_name = serializers.CharField(source='to_port.name', read_only=True)
    terminal_name = serializers.CharField(source='terminal.name', read_only=True)

    class Meta:
        model = PortOfCall
        fields = '__all__'


class SlotWeightStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = SlotWeightStatus
        fields = '__all__'


class SlotOpeningSerializer(serializers.ModelSerializer):
    vessel_name = serializers.CharField(source='vessel.name', read_only=True)
    port_name = serializers.CharField(source='port.name', read_only=True)
    to_port_name = serializers.CharField(source='to_port.name', read_only=True)
    operator_name = serializers.CharField(source='operator.name', read_only=True)
    weight_statuses = SlotWeightStatusSerializer(many=True, read_only=True)

    class Meta:
        model = SlotOpening
        fields = '__all__'
