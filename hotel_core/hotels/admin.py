from django.contrib import admin
from .models import Hotel, Booking, HotelImage, Review

class HotelImageInline(admin.TabularInline):
    model = HotelImage
    extra = 3

class HotelAdmin(admin.ModelAdmin):
    list_display = ['id', 'name', 'city', 'price_per_night', 'rating']
    inlines = [HotelImageInline]

@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ['name', 'hotel', 'check_in', 'check_out', 'status']
    list_filter = ['hotel', 'status']  

admin.site.register(Hotel, HotelAdmin)
admin.site.register(Review)

