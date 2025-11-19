from django.db import models
from django.conf import settings
import json
from datetime import datetime, time, timedelta
from django.utils import timezone

class Restaurant(models.Model):
    class ApprovalStatus(models.TextChoices):
        PENDING = 'pending', 'Pending'
        APPROVED = 'approved', 'Approved'
        REJECTED = 'rejected', 'Rejected'

    yelp_id = models.CharField(max_length=255, unique=True, null=True, blank=True)  # Making it optional
    name = models.CharField(max_length=255)
    address = models.TextField()
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=50)
    zip_code = models.CharField(max_length=20)
    phone = models.CharField(max_length=20, null=True, blank=True)
    categories = models.JSONField()  # Store as JSON
    rating = models.FloatField()
    review_count = models.IntegerField()
    price = models.CharField(max_length=5, null=True, blank=True)
    latitude = models.FloatField()
    longitude = models.FloatField()
    hours = models.JSONField(null=True, blank=True)  # Store hours as JSON
    total_capacity = models.PositiveIntegerField(default=0)  # Total number of people the restaurant can accommodate
    managed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='restaurants_managed'
    )
    approval_status = models.CharField(
        max_length=20,
        choices=ApprovalStatus.choices,
        default=ApprovalStatus.PENDING
    )
    rejection_reason = models.TextField(null=True, blank=True)  # Optional field to store rejection reasons
    approval_date = models.DateTimeField(null=True, blank=True)  # To track when the restaurant was approved

    def __str__(self):
        return self.name

    def is_within_operating_hours(self, date, time):
        """
        Check if the given date and time are within restaurant operating hours
        """
        if not self.hours:
            return True  # If no hours specified, assume always open
            
        # Get day of week (0 = Monday, 6 = Sunday)
        day_of_week = date.weekday()
        day_names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
        day_name = day_names[day_of_week]
        
        # Get operating hours for the day
        day_hours = self.hours.get(day_name)
        
        # If no hours specified for the day, restaurant is closed
        if not day_hours:
            return False
            
        # Parse the hours string (format: "HH:MM-HH:MM")
        try:
            start_time_str, end_time_str = day_hours.split('-')
            start_time = datetime.strptime(start_time_str, '%H:%M').time()
            end_time = datetime.strptime(end_time_str, '%H:%M').time()
            
            # Convert times to datetime objects for proper comparison
            current_datetime = datetime.combine(date, time)
            start_datetime = datetime.combine(date, start_time)
            
            # If end time is earlier than start time, it means it crosses midnight
            if end_time < start_time:
                # Add one day to end time
                end_datetime = datetime.combine(date + timedelta(days=1), end_time)
            else:
                end_datetime = datetime.combine(date, end_time)
            
            # Check if current time is between start and end
            return start_datetime <= current_datetime <= end_datetime
            
        except (ValueError, AttributeError):
            return False

    def get_available_tables(self, date, time, number_of_people):
        """
        Get available tables for a specific date, time and number of people
        """
        # Check if restaurant is open at this time
        if not self.is_within_operating_hours(date, time):
            return []
            
        # Get all tables that can accommodate the number of people
        suitable_tables = self.tables.filter(capacity__gte=number_of_people)
        
        # Get bookings for the specified date and time
        booked_tables = TableBooking.objects.filter(
            restaurant=self,
            booking_date=date,
            booking_time=time,
            status__in=['pending', 'confirmed']
        ).values_list('table_id', flat=True)
        
        # Return tables that are not booked
        return suitable_tables.exclude(id__in=booked_tables)

    def get_available_time_slots(self, date, number_of_people=2):
        """
        Get available time slots for a specific date and number of people
        """
        if not self.hours:
            return []
            
        # Get day of week (0 = Monday, 6 = Sunday)
        day_of_week = date.weekday()
        day_names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
        day_name = day_names[day_of_week]
        
        # Get operating hours for the day
        day_hours = self.hours.get(day_name)
        if not day_hours:
            return []
            
        available_slots = []
        
        try:
            # Parse the hours string (format: "HH:MM-HH:MM")
            start_time_str, end_time_str = day_hours.split('-')
            start_time = datetime.strptime(start_time_str, '%H:%M').time()
            end_time = datetime.strptime(end_time_str, '%H:%M').time()
            
            # Generate time slots every 30 minutes
            current_time = datetime.combine(date, start_time)
            end_datetime = datetime.combine(date, end_time)
            
            while current_time < end_datetime:
                # Check if there are available tables for this time slot
                available_tables = self.get_available_tables(
                    date=date,
                    time=current_time.time(),
                    number_of_people=number_of_people
                )
                
                if available_tables:
                    available_slots.append({
                        'time': current_time.time().strftime('%H:%M'),
                        'available_tables': len(available_tables)
                    })
                
                # Move to next 30-minute slot
                current_time += timedelta(minutes=30)
        except (ValueError, AttributeError):
            return []
        
        return available_slots

    def get_todays_booking_count(self):
        """
        Get the number of bookings for today
        """
        today = timezone.now().date()
        return self.bookings.filter(
            booking_date=today,
            status__in=['pending', 'confirmed']
        ).count()

class Table(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name='tables')
    table_number = models.CharField(max_length=10)  # e.g., "T1", "T2", etc.
    capacity = models.PositiveIntegerField()  # Number of people the table can accommodate
    description = models.CharField(max_length=255, blank=True, null=True)  # e.g., "Window table", "Private booth", etc.

    class Meta:
        unique_together = ['restaurant', 'table_number']

    def __str__(self):
        return f"Table {self.table_number} at {self.restaurant.name}"

class Review(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name='reviews')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='reviews')
    rating = models.IntegerField(choices=[(i, i) for i in range(1, 6)])  # 1-5 star rating
    comment = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']  # Most recent reviews first
        unique_together = ['restaurant', 'user']  # One review per user per restaurant

    def __str__(self):
        return f"{self.user.username}'s review for {self.restaurant.name}"

class TableBooking(models.Model):
    class BookingStatus(models.TextChoices):
        PENDING = 'pending', 'Pending'
        CONFIRMED = 'confirmed', 'Confirmed'
        CANCELLED = 'cancelled', 'Cancelled'
        COMPLETED = 'completed', 'Completed'

    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name='bookings')
    table = models.ForeignKey(Table, on_delete=models.CASCADE, related_name='bookings')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='bookings')
    booking_date = models.DateField()
    booking_time = models.TimeField()
    number_of_people = models.PositiveIntegerField()
    status = models.CharField(
        max_length=20,
        choices=BookingStatus.choices,
        default=BookingStatus.PENDING
    )
    special_requests = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        unique_together = ['restaurant', 'table', 'booking_date', 'booking_time']

    def __str__(self):
        return f"Booking for {self.number_of_people} people at {self.restaurant.name} on {self.booking_date} at {self.booking_time}"

class RestaurantPhoto(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name='photos')
    photo_url = models.URLField()
    uploaded_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='uploaded_photos')
    uploaded_at = models.DateTimeField(auto_now_add=True)
    is_primary = models.BooleanField(default=False)  # To mark the main/primary photo of the restaurant

    class Meta:
        ordering = ['-uploaded_at']

    def __str__(self):
        return f"Photo for {self.restaurant.name}"

    def save(self, *args, **kwargs):
        # If this photo is marked as primary, unmark any other primary photos
        if self.is_primary:
            RestaurantPhoto.objects.filter(
                restaurant=self.restaurant,
                is_primary=True
            ).exclude(id=self.id).update(is_primary=False)
        super().save(*args, **kwargs)