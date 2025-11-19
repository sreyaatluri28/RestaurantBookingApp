from django.shortcuts import get_object_or_404
from django.core.mail import send_mail
from django.conf import settings
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.pagination import PageNumberPagination
from ..models import Restaurant, Review
from django.db import models

from django.db.models.functions import Radians, Sin, Cos, ATan2, Sqrt
import json
import math
from datetime import datetime, date, timedelta

class RestaurantPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 100

@api_view(['GET'])
def get_all_restaurants(request):
    try:
        # Base queryset - only show approved restaurants to customers
        restaurants = Restaurant.objects.filter(approval_status='approved')
        
        # Get query parameters
        search = request.query_params.get('search')
        location = request.query_params.get('location')
        booking_date = request.query_params.get('booking_date', date.today().strftime('%Y-%m-%d'))  # Default to today
        number_of_people = int(request.query_params.get('number_of_people', 2))  # Default to 2 people

        # Apply search filter for both name and category
        if search:
            restaurants = restaurants.filter(
                models.Q(name__icontains=search) |
                models.Q(categories__icontains=search)
            )
            
        # Apply location filter if location object is provided
        if location:
            try:
                location_data = json.loads(location)
                if 'latitude' in location_data and 'longitude' in location_data:
                    # Convert coordinates to float
                    lat = float(location_data['latitude'])
                    lng = float(location_data['longitude'])
                    
                    # Earth's radius in kilometers
                    R = 6371.0
                    
                    # Convert degrees to radians
                    lat_rad = math.radians(lat)
                    lng_rad = math.radians(lng)
                    
                    # Calculate distance using Haversine formula
                    restaurants = restaurants.annotate(
                        distance=models.ExpressionWrapper(
                            R * 2 * ATan2(
                                Sqrt(
                                    Sin((Radians(models.F('latitude')) - lat_rad) / 2) ** 2 +
                                    Cos(lat_rad) * Cos(Radians(models.F('latitude'))) *
                                    Sin((Radians(models.F('longitude')) - lng_rad) / 2) ** 2
                                ),
                                Sqrt(1 - (
                                    Sin((Radians(models.F('latitude')) - lat_rad) / 2) ** 2 +
                                    Cos(lat_rad) * Cos(Radians(models.F('latitude'))) *
                                    Sin((Radians(models.F('longitude')) - lng_rad) / 2) ** 2
                                ))
                            ),
                            output_field=models.FloatField()
                        )
                    ).order_by('distance')
                    
                    # Optional: Add a max distance filter in kilometers
                    max_distance = float(location_data.get('max_distance', 10))  # Default 10 km
                    restaurants = restaurants.filter(distance__lte=max_distance)
                else:
                    return Response({
                        'status': 'error',
                        'message': 'Location data must include latitude and longitude coordinates'
                    }, status=status.HTTP_400_BAD_REQUEST)
            except (json.JSONDecodeError, ValueError) as e:
                return Response({
                    'status': 'error',
                    'message': 'Invalid location format. Please provide valid coordinates'
                }, status=status.HTTP_400_BAD_REQUEST)

        # Initialize paginator
        paginator = RestaurantPagination()
        paginated_restaurants = paginator.paginate_queryset(restaurants, request)
        
        restaurants_data = []
        for restaurant in paginated_restaurants:
            # Get average rating and review count
            reviews = Review.objects.filter(restaurant=restaurant)
            review_stats = reviews.aggregate(
                avg_rating=models.Avg('rating'),
                total_reviews=models.Count('id')
            )

            restaurant_data = {
                'id': restaurant.id,
                'name': restaurant.name,
                'address': restaurant.address,
                'city': restaurant.city,
                'state': restaurant.state,
                'zip_code': restaurant.zip_code,
                'phone': restaurant.phone,
                'categories': restaurant.categories,
                'rating': review_stats['avg_rating'] or 0.0,
                'review_count': review_stats['total_reviews'],
                'price': restaurant.price,
                'latitude': restaurant.latitude,
                'longitude': restaurant.longitude,
                'hours': restaurant.hours,
                'todays_booking_count': restaurant.get_todays_booking_count()
            }
            
            # Add available time slots
            try:
                booking_date_obj = datetime.strptime(booking_date, '%Y-%m-%d').date()
                restaurant_data['available_time_slots'] = restaurant.get_available_time_slots(
                    date=booking_date_obj,
                    number_of_people=number_of_people
                )
            except ValueError:
                return Response({
                    'status': 'error',
                    'message': 'Invalid booking date format. Use YYYY-MM-DD'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            restaurants_data.append(restaurant_data)
        
        # Get pagination data
        current_page = paginator.page.number
        total_pages = paginator.page.paginator.num_pages
        
        pagination_data = {
            'count': paginator.page.paginator.count,
            'next': current_page + 1 if current_page < total_pages else None,
            'previous': current_page - 1 if current_page > 1 else None,
            'current_page': current_page,
            'total_pages': total_pages,
            'page_size': len(restaurants_data)
        }
        
        # Include applied filters in response
        applied_filters = {
            'search': search,
            'location': location,
            'booking_date': booking_date,
            'number_of_people': number_of_people
        }
            
        return Response({
            'status': 'success',
            'pagination': pagination_data,
            'applied_filters': applied_filters,
            'data': restaurants_data
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            'status': 'error',
            'message': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['GET'])
def get_restaurant_detail(request, restaurant_id):
    try:
        restaurant = get_object_or_404(Restaurant, id=restaurant_id, approval_status='approved')
        
        # Get all reviews for this restaurant
        reviews = Review.objects.filter(restaurant=restaurant)
        reviews_data = []
        for review in reviews:
            reviews_data.append({
                'id': review.id,
                'rating': review.rating,
                'comment': review.comment,
                'created_at': review.created_at,
                'updated_at': review.updated_at,
                'user': {
                    'id': review.user.id,
                    'name': review.user.first_name
                }
            })
        
        # Get all tables for this restaurant
        tables = restaurant.tables.all()
        tables_data = []
        for table in tables:
            tables_data.append({
                'id': table.id,
                'table_number': table.table_number,
                'capacity': table.capacity,
                'description': table.description
            })
        
        # Prepare restaurant data
        restaurant_data = {
            'id': restaurant.id,
            'name': restaurant.name,
            'address': restaurant.address,
            'city': restaurant.city,
            'state': restaurant.state,
            'zip_code': restaurant.zip_code,
            'phone': restaurant.phone,
            'categories': restaurant.categories,
            'rating': restaurant.rating,
            'review_count': restaurant.review_count,
            'price': restaurant.price,
            'latitude': restaurant.latitude,
            'longitude': restaurant.longitude,
            'hours': restaurant.hours,
            'reviews': reviews_data,
            'tables': tables_data,
            'total_capacity': restaurant.total_capacity,
            'todays_booking_count': restaurant.get_todays_booking_count()
        }
        
        return Response({
            'status': 'success',
            'data': restaurant_data
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            'status': 'error',
            'message': str(e)
        }, status=status.HTTP_400_BAD_REQUEST)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_review(request, restaurant_id):
    try:
        restaurant = get_object_or_404(Restaurant, id=restaurant_id, approval_status='approved')
        user = request.user
        
        # Get review data
        rating = request.data.get('rating')
        comment = request.data.get('comment', '')
        
        # Validate required fields
        if not rating:
            return Response({
                'status': 'error',
                'message': 'Rating is required'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            rating = int(rating)
            if rating < 1 or rating > 5:
                return Response({
                    'status': 'error',
                    'message': 'Rating must be between 1 and 5'
                }, status=status.HTTP_400_BAD_REQUEST)
        except (ValueError, TypeError):
            return Response({
                'status': 'error',
                'message': 'Rating must be a number between 1 and 5'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Create new review
        review = Review.objects.create(
            restaurant=restaurant,
            user=user,
            rating=rating,
            comment=comment
        )
        
        return Response({
            'status': 'success',
            'message': 'Review created successfully',
            'data': {
                'id': review.id,
                'rating': review.rating,
                'comment': review.comment,
                'created_at': review.created_at,
                'updated_at': review.updated_at,
                'user': {
                    'id': user.id,
                    'name': f"{user.first_name} {user.last_name}".strip() or user.email
                }
            }
        }, status=status.HTTP_201_CREATED)
        
    except Exception as e:
        return Response({
            'status': 'error',
            'message': str(e)
        }, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
def get_featured_restaurants(request):
    """
    Get top 5 restaurants with 5-star ratings that are open today.
    """
    try:
        today = date.today()
        current_time = datetime.now().time()
        
        # Get approved restaurants with their average ratings
        approved_restaurants = Restaurant.objects.filter(
            approval_status='approved'
        ).annotate(
            avg_rating=models.Avg('reviews__rating'),
            total_reviews=models.Count('reviews')
        ).filter(
            avg_rating=5.0,  # Only 5-star restaurants
            total_reviews__gt=0  # Must have at least one review
        ).order_by('-total_reviews')[:5]  # Get top 5 by number of reviews
        
        restaurants_data = []
        for restaurant in approved_restaurants:
            # Get available time slots for today
            available_slots = restaurant.get_available_time_slots(
                date=today,
                number_of_people=2  # Default to 2 people
            )
            
            # Filter out past time slots
            if available_slots:
                buffer_time = (datetime.combine(date.today(), current_time) + timedelta(minutes=30)).time()
                available_slots = [
                    slot for slot in available_slots 
                    if datetime.strptime(slot['time'], '%H:%M').time() > buffer_time
                ]
            
            restaurant_data = {
                'id': restaurant.id,
                'name': restaurant.name,
                'address': restaurant.address,
                'city': restaurant.city,
                'state': restaurant.state,
                'zip_code': restaurant.zip_code,
                'phone': restaurant.phone,
                'categories': restaurant.categories,
                'rating': restaurant.avg_rating,
                'review_count': restaurant.total_reviews,
                'price': restaurant.price,
                'latitude': restaurant.latitude,
                'longitude': restaurant.longitude,
                'hours': restaurant.hours,
                'available_slots': available_slots,
                'todays_booking_count': restaurant.get_todays_booking_count()
            }
            
            # Only include restaurant if it has available slots today
            if available_slots:
                restaurants_data.append(restaurant_data)
            
        return Response({
            'status': 'success',
            'data': restaurants_data
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            'status': 'error',
            'message': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR) 