from django.urls import path
from .views import HotelListCreateView, create_booking,get_bookings,delete_booking,cancel_booking,check_availability,add_review,get_reviews,claude_proxy

urlpatterns = [
    path('hotels/', HotelListCreateView.as_view(), name='hotel-list'),
    path('book/', create_booking, name='create-booking'),
    path('bookings/', get_bookings, name='get-bookings'),
    path('book/<int:pk>/', delete_booking, name='delete-bookings'),
    path('book/cancel/<int:pk>/', cancel_booking, name='cancel-booking'),
    path('check-availability/',check_availability,name= 'check-availability'),
    path("review/", add_review),
    path("reviews/", get_reviews),
    path('claude/', claude_proxy),
]