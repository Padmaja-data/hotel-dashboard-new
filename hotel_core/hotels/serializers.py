from rest_framework import serializers
from .models import Hotel, HotelImage, Booking, Review


# ✅ Added HotelImageSerializer
class HotelImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = HotelImage
        fields = ['id', 'image']


class HotelSerializer(serializers.ModelSerializer):
    images = HotelImageSerializer(many=True, read_only=True)  # ✅ nested images

    class Meta:
        model = Hotel
        fields = '__all__'


# ✅ Removed duplicate BookingSerializer (you had two!)
class BookingSerializer(serializers.ModelSerializer):
    total_days = serializers.SerializerMethodField()
    total_price = serializers.SerializerMethodField()
    gst = serializers.SerializerMethodField()
    final_price = serializers.SerializerMethodField()

    hotel_name = serializers.CharField(source='hotel.name', read_only=True)
    price_per_night = serializers.IntegerField(source='hotel.price_per_night', read_only=True)

    class Meta:
        model = Booking
        fields = '__all__'

    def validate(self, data):
        if data['check_in'] > data['check_out']:
            raise serializers.ValidationError("Check-out must be after check-in ❗")
        return data

    def get_total_days(self, obj):
        return max(1,(obj.check_out - obj.check_in).days)

    def get_total_price(self, obj):
        days = max(1,(obj.check_out - obj.check_in).days)
        rooms = -(-obj.guests // 2)  # ✅ ceiling division (e.g. 3 guests = 2 rooms)
        return days * rooms * obj.hotel.price_per_night

    def get_gst(self, obj):
        price = obj.hotel.price_per_night
        if price <= 7500:
            return 12
        else:
            return 18

    def get_final_price(self, obj):
        total = self.get_total_price(obj)
        gst_percent = self.get_gst(obj)
        gst_amount = (total * gst_percent) / 100
        return total + gst_amount
    
class ReviewSerializer(serializers.ModelSerializer):
    # ✅ Make these optional — frontend doesn't always send them
    photo = serializers.ImageField(required=False, allow_null=True)
    user_name = serializers.CharField(required=False, default='Guest')

    class Meta:
        model = Review
        fields = ['id','hotel','rating','comment','photo','user_name']