from django.core.mail import send_mail
from django.conf import settings
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.pagination import PageNumberPagination
from ..models import Restaurant, TableBooking, Table
from django.utils import timezone
from django.db import models
import datetime

class BookingPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 100

def send_booking_email(user_email, restaurant_name, date, time, people):
    subject = f'Booking Confirmation for {restaurant_name}'
    message = f'Your booking at {restaurant_name} is confirmed!\n\n' \
              f'Date: {date}\nTime: {time}\nPeople: {people}'
    send_mail(
        subject,
        message,
        settings.DEFAULT_FROM_EMAIL,
        [user_email],
        fail_silently=False,
    )

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_available_tables(request, restaurant_id):
    try:
        restaurant = get_object_or_404(Restaurant, id=restaurant_id, approval_status='approved')
        
        # Get query parameters
        date = request.query_params.get('date')
        time = request.query_params.get('time')
        number_of_people = request.query_params.get('number_of_people')
        
        if not all([date, time, number_of_people]):
            return Response({
                'status': 'error',
                'message': 'Date, time and number of people are required'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            booking_date = datetime.datetime.strptime(date, '%Y-%m-%d').date()
            booking_time = datetime.datetime.strptime(time, '%H:%M').time()
            number_of_people = int(number_of_people)
        except (ValueError, TypeError):
            return Response({
                'status': 'error',
                'message': 'Invalid date, time or number of people format'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Check if restaurant is open at this time
        if not restaurant.is_within_operating_hours(booking_date, booking_time):
            return Response({
                'status': 'error',
                'message': 'Restaurant is closed at the selected time'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Get available tables
        available_tables = restaurant.get_available_tables(booking_date, booking_time, number_of_people)
        
        tables_data = []
        for table in available_tables:
            tables_data.append({
                'id': table.id,
                'table_number': table.table_number,
                'capacity': table.capacity,
                'description': table.description
            })
        
        return Response({
            'status': 'success',
            'data': {
                'restaurant': {
                    'id': restaurant.id,
                    'name': restaurant.name,
                    'total_capacity': restaurant.total_capacity
                },
                'booking_date': date,
                'booking_time': time,
                'number_of_people': number_of_people,
                'available_tables': tables_data
            }
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            'status': 'error',
            'message': str(e)
        }, status=status.HTTP_400_BAD_REQUEST)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_booking(request, restaurant_id):
    try:
        restaurant = get_object_or_404(Restaurant, id=restaurant_id, approval_status='approved')
        user = request.user
        
        # Get booking data
        booking_date = request.data.get('booking_date')
        booking_time = request.data.get('booking_time')
        number_of_people = request.data.get('number_of_people')
        special_requests = request.data.get('special_requests')
        
        # Validate required fields
        if not all([booking_date, booking_time, number_of_people]):
            return Response({
                'status': 'error',
                'message': 'Booking date, time, and number of people are required'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Convert string dates to datetime objects
        try:
            booking_date = datetime.datetime.strptime(booking_date, '%Y-%m-%d').date()
            booking_time = datetime.datetime.strptime(booking_time, '%H:%M').time()
            number_of_people = int(number_of_people)
        except (ValueError, TypeError):
            return Response({
                'status': 'error',
                'message': 'Invalid date, time, or number of people format'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Create timezone-aware datetime for comparison
        booking_datetime = timezone.make_aware(
            datetime.datetime.combine(booking_date, booking_time)
        )
        
        # Add 30 minutes buffer to current time for today's bookings
        current_datetime = timezone.now()
        buffer_datetime = current_datetime + datetime.timedelta(minutes=30)
        
        # Check if booking is in the future with buffer time
        if booking_datetime <= buffer_datetime:
            return Response({
                'status': 'error',
                'message': 'Booking must be at least 30 minutes in the future'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Check if restaurant is open at this time
        if not restaurant.is_within_operating_hours(booking_date, booking_time):
            return Response({
                'status': 'error',
                'message': 'Restaurant is closed at the selected time'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Get available tables for this time slot
        available_tables = restaurant.get_available_tables(
            date=booking_date,
            time=booking_time,
            number_of_people=number_of_people
        )
        
        if not available_tables:
            return Response({
                'status': 'error',
                'message': 'No available tables for the selected time and party size'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Select the first available table
        table = available_tables.first()
        
        # Create new booking
        booking = TableBooking.objects.create(
            restaurant=restaurant,
            table=table,
            user=user,
            booking_date=booking_date,
            booking_time=booking_time,
            number_of_people=number_of_people,
            special_requests=special_requests,
            status='confirmed'
        )

        send_booking_email(
            user_email=user.email,
            restaurant_name=restaurant.name,
            date=booking.booking_date,
            time=booking.booking_time,
            people=booking.number_of_people
        )
        
        return Response({
            'status': 'success',
            'message': 'Booking created successfully',
            'data': {
                'id': booking.id,
                'restaurant': {
                    'id': restaurant.id,
                    'name': restaurant.name
                },
                'table': {
                    'id': table.id,
                    'table_number': table.table_number,
                    'capacity': table.capacity
                },
                'booking_date': booking.booking_date,
                'booking_time': booking.booking_time,
                'number_of_people': booking.number_of_people,
                'status': booking.status,
                'special_requests': booking.special_requests,
                'created_at': booking.created_at
            }
        }, status=status.HTTP_201_CREATED)
        
    except Exception as e:
        return Response({
            'status': 'error',
            'message': str(e)
        }, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_user_bookings(request):
    try:
        user = request.user
        bookings = TableBooking.objects.filter(user=user)
        
        # Get query parameters
        status_filter = request.query_params.get('status')
        date_from = request.query_params.get('date_from')
        date_to = request.query_params.get('date_to')
        
        # Apply filters
        if status_filter:
            bookings = bookings.filter(status=status_filter)
        if date_from:
            bookings = bookings.filter(booking_date__gte=date_from)
        if date_to:
            bookings = bookings.filter(booking_date__lte=date_to)
        
        # Initialize paginator
        paginator = BookingPagination()
        paginated_bookings = paginator.paginate_queryset(bookings, request)
        
        bookings_data = []
        for booking in paginated_bookings:
            bookings_data.append({
                'id': booking.id,
                'restaurant': {
                    'id': booking.restaurant.id,
                    'name': booking.restaurant.name,
                    'address': booking.restaurant.address
                },
                'table': {
                    'id': booking.table.id,
                    'table_number': booking.table.table_number,
                    'capacity': booking.table.capacity,
                    'description': booking.table.description
                },
                'booking_date': booking.booking_date,
                'booking_time': booking.booking_time,
                'number_of_people': booking.number_of_people,
                'status': booking.status,
                'special_requests': booking.special_requests,
                'created_at': booking.created_at,
                'updated_at': booking.updated_at
            })
        
        # Get pagination data
        current_page = paginator.page.number
        total_pages = paginator.page.paginator.num_pages
        
        pagination_data = {
            'count': paginator.page.paginator.count,
            'next': current_page + 1 if current_page < total_pages else None,
            'previous': current_page - 1 if current_page > 1 else None,
            'current_page': current_page,
            'total_pages': total_pages,
            'page_size': len(bookings_data)
        }
        
        return Response({
            'status': 'success',
            'pagination': pagination_data,
            'data': bookings_data
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            'status': 'error',
            'message': str(e)
        }, status=status.HTTP_400_BAD_REQUEST)

@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def update_booking_status(request, booking_id):
    try:
        booking = get_object_or_404(TableBooking, id=booking_id)
        user = request.user
        
        # Check if user is authorized to update this booking
        if booking.user != user and booking.restaurant.managed_by != user:
            return Response({
                'status': 'error',
                'message': 'You are not authorized to update this booking'
            }, status=status.HTTP_403_FORBIDDEN)
        
        # Get new status
        new_status = request.data.get('status')
        if not new_status:
            return Response({
                'status': 'error',
                'message': 'New status is required'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Validate status
        valid_statuses = [choice[0] for choice in TableBooking.BookingStatus.choices]
        if new_status not in valid_statuses:
            return Response({
                'status': 'error',
                'message': f'Invalid status. Must be one of: {", ".join(valid_statuses)}'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Update booking status
        booking.status = new_status
        booking.save()
        
        return Response({
            'status': 'success',
            'message': f'Booking status updated to {new_status}',
            'data': {
                'id': booking.id,
                'status': booking.status,
                'updated_at': booking.updated_at
            }
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            'status': 'error',
            'message': str(e)
        }, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_restaurant_bookings(request, restaurant_id):
    try:
        restaurant = get_object_or_404(Restaurant, id=restaurant_id)
        user = request.user
        
        # Check if user is authorized to view restaurant bookings
        if restaurant.managed_by != user and user.role != 'admin':
            return Response({
                'status': 'error',
                'message': 'You are not authorized to view these bookings'
            }, status=status.HTTP_403_FORBIDDEN)
        
        bookings = TableBooking.objects.filter(restaurant=restaurant)
        
        # Get query parameters
        status = request.query_params.get('status')
        date_from = request.query_params.get('date_from')
        date_to = request.query_params.get('date_to')
        
        # Apply filters
        if status:
            bookings = bookings.filter(status=status)
        if date_from:
            bookings = bookings.filter(booking_date__gte=date_from)
        if date_to:
            bookings = bookings.filter(booking_date__lte=date_to)
        
        # Initialize paginator
        paginator = BookingPagination()
        paginated_bookings = paginator.paginate_queryset(bookings, request)
        
        bookings_data = []
        for booking in paginated_bookings:
            bookings_data.append({
                'id': booking.id,
                'user': {
                    'id': booking.user.id,
                    'name': f"{booking.user.first_name} {booking.user.last_name}",
                    'email': booking.user.email
                },
                'table': {
                    'id': booking.table.id,
                    'table_number': booking.table.table_number,
                    'capacity': booking.table.capacity,
                    'description': booking.table.description
                },
                'booking_date': booking.booking_date,
                'booking_time': booking.booking_time,
                'number_of_people': booking.number_of_people,
                'status': booking.status,
                'special_requests': booking.special_requests,
                'created_at': booking.created_at,
                'updated_at': booking.updated_at
            })
        
        # Get pagination data
        current_page = paginator.page.number
        total_pages = paginator.page.paginator.num_pages
        
        pagination_data = {
            'count': paginator.page.paginator.count,
            'next': current_page + 1 if current_page < total_pages else None,
            'previous': current_page - 1 if current_page > 1 else None,
            'current_page': current_page,
            'total_pages': total_pages,
            'page_size': len(bookings_data)
        }
        
        return Response({
            'status': 'success',
            'pagination': pagination_data,
            'data': bookings_data
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            'status': 'error',
            'message': str(e)
        }, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
def get_available_slots(request, restaurant_id):
    try:
        restaurant = get_object_or_404(Restaurant, id=restaurant_id, approval_status='approved')
        
        # Get query parameters
        date = request.query_params.get('date')
        number_of_people = request.query_params.get('number_of_people', 2)  # Default to 2 people
        
        if not date:
            return Response({
                'status': 'error',
                'message': 'Date is required'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            booking_date = datetime.datetime.strptime(date, '%Y-%m-%d').date()
            number_of_people = int(number_of_people)
        except (ValueError, TypeError):
            return Response({
                'status': 'error',
                'message': 'Invalid date or number of people format'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Get available time slots
        available_slots = restaurant.get_available_time_slots(
            date=booking_date,
            number_of_people=number_of_people
        )

        # Filter out past time slots if the date is today
        if booking_date == timezone.now().date():
            current_time = timezone.now().time()
            # Add 30 minutes buffer to current time
            buffer_time = datetime.datetime.combine(datetime.date.today(), current_time) + datetime.timedelta(minutes=30)
            buffer_time = buffer_time.time()
            available_slots = [
                slot for slot in available_slots 
                if datetime.datetime.strptime(slot['time'], '%H:%M').time() > buffer_time
            ]
        
        return Response({
            'status': 'success',
            'data': {
                'restaurant': {
                    'id': restaurant.id,
                    'name': restaurant.name
                },
                'booking_date': date,
                'number_of_people': number_of_people,
                'available_slots': available_slots
            }
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            'status': 'error',
            'message': str(e)
        }, status=status.HTTP_400_BAD_REQUEST)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def cancel_booking(request, booking_id):
    try:
        booking = get_object_or_404(TableBooking, id=booking_id)
        user = request.user
        
        # Check if user is authorized to cancel this booking
        if booking.user != user:
            return Response({
                'status': 'error',
                'message': 'You are not authorized to cancel this booking'
            }, status=status.HTTP_403_FORBIDDEN)
        
        # Check if booking can be cancelled
        if booking.status == 'cancelled':
            return Response({
                'status': 'error',
                'message': 'This booking is already cancelled'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        if booking.status == 'completed':
            return Response({
                'status': 'error',
                'message': 'Cannot cancel a completed booking'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Update booking status to cancelled
        booking.status = 'cancelled'
        booking.save()
        
        return Response({
            'status': 'success',
            'message': 'Booking cancelled successfully',
            'data': {
                'id': booking.id,
                'status': booking.status,
                'cancelled_at': booking.updated_at
            }
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            'status': 'error',
            'message': str(e)
        }, status=status.HTTP_400_BAD_REQUEST) 