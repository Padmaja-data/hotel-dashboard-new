from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import generics
from .models import Hotel, Booking, Review
from .serializers import HotelSerializer, BookingSerializer, ReviewSerializer
from datetime import datetime
import math
from django.db.models import Sum, Avg
import requests as http_requests
from django.utils import timezone
import os
 
class HotelListCreateView(generics.ListCreateAPIView):
    queryset = Hotel.objects.all()
    serializer_class = HotelSerializer
 
 
@api_view(['POST'])
def create_booking(request):
    data = request.data
 
    new_check_in = datetime.strptime(data.get('check_in'), "%Y-%m-%d").date()
    new_check_out = datetime.strptime(data.get('check_out'), "%Y-%m-%d").date()
 
    if new_check_in > new_check_out:
        return Response({"error": "Check-out must be after check-in ❌"}, status=400)
 
    hotel = Hotel.objects.get(id=data.get("hotel"))
 
    guests = int(data.get('guests'))
    new_rooms = math.ceil(guests / 2)
 
    existing_bookings = Booking.objects.filter(
        hotel_id=data.get('hotel'),
        check_in__lt=new_check_out,
        check_out__gt=new_check_in
    ).exclude(status="Cancelled")
 
    booked_rooms = sum(b.rooms for b in existing_bookings)
 
    if booked_rooms + new_rooms > hotel.total_rooms:
        return Response({"error": "Not enough rooms available ❌"}, status=400)
 
    Booking.objects.create(
        hotel_id=data.get('hotel'),
        name=data.get('name'),
        check_in=new_check_in,
        check_out=new_check_out,
        guests=guests,
        rooms=new_rooms
    )
 
    return Response({"message": "Booking Successful ✅"})
 
 
@api_view(['POST'])
def check_availability(request):
    data = request.data
 
    check_in = datetime.strptime(data.get('check_in'), "%Y-%m-%d").date()
    check_out = datetime.strptime(data.get('check_out'), "%Y-%m-%d").date()
 
    hotel = Hotel.objects.get(id=data.get("hotel"))
 
    booked_rooms = Booking.objects.filter(
        hotel_id=data.get('hotel'),
        check_in__lt=check_out,
        check_out__gt=check_in
    ).exclude(status="Cancelled").aggregate(total=Sum('rooms'))['total'] or 0
 
    available_rooms = max(0, hotel.total_rooms - booked_rooms)
 
    return Response({"available_rooms": available_rooms})
 
 
@api_view(['GET'])
def get_bookings(request):
    hotel_id = request.GET.get("hotel_id")

    if hotel_id:
        bookings = Booking.objects.filter(hotel_id=hotel_id)
    else:
        bookings = Booking.objects.all()

    serializer = BookingSerializer(bookings, many=True)
    return Response(serializer.data)
 
 
@api_view(['DELETE'])
def delete_booking(request, pk):
    try:
        booking = Booking.objects.get(id=pk)
        booking.delete()
        return Response({"message": "Deleted"}, status=200)
    except Booking.DoesNotExist:
        return Response({"error": "Not found"}, status=404)
 
 
@api_view(['PUT'])
def cancel_booking(request, pk):
    try:
        booking = Booking.objects.get(id=pk)
        if booking.status == "cancelled":
            return Response({"message": "Already Cancelled"}, status=400)
        
        booking.hotel.available_rooms += booking.rooms
        booking.hotel.save()

        booking.status = "cancelled"
        booking.save()

        return Response({"message": "Booking Cancelled"})
    except Booking.DoesNotExist:
        return Response({"error": "Booking not found"}, status=404)
 
 
def update_hotel_rating(hotel):
    avg = Review.objects.filter(hotel=hotel).aggregate(Avg('rating'))['rating__avg']
    hotel.rating = round(avg or 0, 1)
    hotel.save()
 
 
@api_view(["POST"])
def add_review(request):
    hotel_id = request.data.get('hotel')
    booking_id = request.data.get('booking')   # ✅ ADD THIS
    rating = request.data.get('rating')
    comment = request.data.get('comment', '')
    user_name = request.data.get('user_name', 'Guest')
    photo = request.FILES.get('photo')

    if not hotel_id or not rating:
        return Response({"error": "hotel and rating are required"}, status=400)

    try:
        hotel = Hotel.objects.get(id=hotel_id)
    except Hotel.DoesNotExist:
        return Response({"error": "Hotel not found"}, status=404)

    try:
        booking = Booking.objects.get(id=booking_id)   # ✅ ADD THIS
    except Booking.DoesNotExist:
        return Response({"error": "Booking not found"}, status=404)

    # ✅ Check duplicate review for same booking
    if Review.objects.filter(booking=booking).exists():
        return Response({"error": "Review already submitted for this booking"}, status=400)

    review = Review.objects.create(
        hotel=hotel,
        booking=booking,       # ✅ ADD THIS
        rating=int(rating),
        comment=comment,
        user_name=user_name,
        photo=photo,
    )

    update_hotel_rating(hotel)

    return Response({"message": "Review added ✅", "id": review.id}, status=201)
 
@api_view(["GET"])
def get_reviews(request):
    reviews = Review.objects.all().order_by("-created_at")
    serializer = ReviewSerializer(reviews, many=True)
    return Response(serializer.data)

@api_view(["POST"])
def claude_proxy(request):
    GROQ_API_KEY = os.getenv("GROQ_API_KEY")
    
    data = request.data
    messages = data.get("messages", [])
    system = data.get("system", "")

    groq_messages = []
    if system:
        groq_messages.append({"role": "system", "content": system})
    groq_messages.extend(messages)

    try:
        response = http_requests.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {GROQ_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "model": "llama-3.1-8b-instant",
                "messages": groq_messages,
                "max_tokens": 1000,
            },
            timeout=30,
        )
        print("GROQ STATUS:", response.status_code)
        print("GROQ RESPONSE:", response.json())

        groq_data = response.json()
        text = groq_data["choices"][0]["message"]["content"]
        return Response({
            "content": [{"type": "text", "text": text}]
        }, status=200)

    except Exception as e:
        print("ERROR:", str(e))
        return Response({"error": str(e)}, status=500)
    

@api_view(["POST"])
def early_checkout(request, booking_id):
    booking = Booking.objects.get(id=booking_id)

    booking.actual_check_out = timezone.now().date()
    booking.status = "completed"
    booking.save()

    return Response({"message": "Checked out successfully"})