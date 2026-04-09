from django.db import models
from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator,MaxValueValidator
import json

class Hotel(models.Model):
    name = models.CharField(max_length=100)
    city = models.CharField(max_length=100)
    address = models.TextField()
    price_per_night = models.IntegerField()
    total_rooms = models.IntegerField(default=10)
    rating = models.FloatField(
        default=0,
        validators=[MinValueValidator(1),MaxValueValidator(5)])
    description = models.TextField(blank=True)

    amenities = models.TextField(blank=True,null=True)
    available_rooms = models.IntegerField(default=0)

   

    def __str__(self):
        return str(self.name)
    
class HotelImage(models.Model):
    hotel = models.ForeignKey(Hotel, on_delete=models.CASCADE, related_name='images')
    image = models.ImageField(upload_to='hotel_images/')
    
class Booking(models.Model):
    hotel = models.ForeignKey(Hotel, on_delete=models.CASCADE)
    name = models.CharField(max_length=100)
    check_in = models.DateField()
    check_out = models.DateField()
    actual_check_out = models.DateField(null=True,blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    guests = models.IntegerField(default=1)
    rooms = models.IntegerField(default=1)
    
    STATUS_CHOICES = [
    ("booked", "Booked"),
    ("completed", "Completed"),
    ("cancelled", "Cancelled"),
     ]

    status = models.CharField(
    max_length=20,
    choices=STATUS_CHOICES,
    default="booked"
    )

    def clean(self):
        if self.check_in > self.check_out:
            raise ValidationError("Check_out must be after Check_in ")
        
    def save(self,*args,**kwargs):
        self.clean() #validation call
        super().save(*args,**kwargs)

    def __str__(self):
        return self.name
    
class Review(models.Model):
    hotel = models.ForeignKey(Hotel, on_delete=models.CASCADE)
    booking = models.ForeignKey(Booking, on_delete=models.CASCADE)
    rating = models.IntegerField()
    comment = models.TextField(blank=True, null=True)
    photo = models.ImageField(upload_to='reviews/', null=True, blank=True)
    user_name = models.CharField(max_length=100, default="Guest")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together =('booking',)

    def __str__(self):
        return f"{self.hotel.name} - {self.rating}"