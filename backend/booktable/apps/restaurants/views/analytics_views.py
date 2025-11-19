from django.db.models import Count, Sum, Avg, Q
from django.db.models.functions import TruncDate, TruncMonth
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from ..models import Restaurant, TableBooking, Review, Table
from apps.users.models import User
from datetime import datetime, timedelta

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_user_analytics(request):
    """Get user-related analytics for the admin dashboard"""
    if request.user.role != User.Role.ADMIN:
        return Response(
            {"error": "Only admin users can access analytics"},
            status=status.HTTP_403_FORBIDDEN
        )

    try:
        # Get date range from query params (default to last 30 days)
        days = int(request.query_params.get('days', 30))
        end_date = timezone.now()
        start_date = end_date - timedelta(days=days)

        # User statistics
        user_stats = {
            'total_customers': User.objects.filter(role=User.Role.CUSTOMER).count(),
            'total_managers': User.objects.filter(role=User.Role.MANAGER).count(),
            'new_users_today': User.objects.filter(
                date_joined__date=timezone.now().date()
            ).count(),
            'active_users': User.objects.filter(
                bookings__created_at__gte=start_date
            ).distinct().count()
        }

        # Booking statistics
        booking_stats = TableBooking.objects.filter(
            created_at__gte=start_date
        ).aggregate(
            total_bookings=Count('id'),
            total_revenue=Sum('number_of_people'),
            avg_party_size=Avg('number_of_people'),
            completed_bookings=Count('id', filter=Q(status='completed'))
        )

        # Calculate completion rate safely
        total_bookings_count = booking_stats['total_bookings'] or 0
        completed_bookings_count = booking_stats['completed_bookings'] or 0
        completion_rate = (completed_bookings_count * 100.0 / total_bookings_count) if total_bookings_count > 0 else 0

        # Daily booking trends
        daily_bookings = TableBooking.objects.filter(
            created_at__gte=start_date
        ).annotate(
            date=TruncDate('created_at')
        ).values('date').annotate(
            count=Count('id'),
            revenue=Sum('number_of_people')
        ).order_by('date')

        # Monthly booking trends
        monthly_bookings = TableBooking.objects.filter(
            created_at__gte=start_date
        ).annotate(
            month=TruncMonth('created_at')
        ).values('month').annotate(
            count=Count('id'),
            revenue=Sum('number_of_people')
        ).order_by('month')

        # Booking status distribution
        booking_status = TableBooking.objects.values('status').annotate(
            count=Count('id')
        )

        # Peak hours analysis
        peak_hours = TableBooking.objects.filter(
            created_at__gte=start_date
        ).values('booking_time').annotate(
            count=Count('id')
        ).order_by('-count')[:5]

        return Response({
            'status': 'success',
            'data': {
                'user_statistics': user_stats,
                'booking_analytics': {
                    'total_bookings': booking_stats['total_bookings'],
                    'total_revenue': booking_stats['total_revenue'] or 0,
                    'avg_party_size': round(booking_stats['avg_party_size'], 2) if booking_stats['avg_party_size'] else 0,
                    'completion_rate': round(completion_rate, 2),
                    'daily_trends': list(daily_bookings),
                    'monthly_trends': list(monthly_bookings),
                    'status_distribution': list(booking_status)
                },
                'peak_hours': list(peak_hours)
            }
        }, status=status.HTTP_200_OK)

    except Exception as e:
        return Response({
            'status': 'error',
            'message': str(e)
        }, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_restaurant_analytics(request):
    """Get restaurant-related analytics for the admin dashboard"""
    if request.user.role != User.Role.ADMIN:
        return Response(
            {"error": "Only admin users can access analytics"},
            status=status.HTTP_403_FORBIDDEN
        )

    try:
        # Overall statistics
        total_restaurants = Restaurant.objects.count()
        total_reviews = Review.objects.count()

        # Active restaurants (with bookings in the last 30 days)
        active_restaurants = Restaurant.objects.filter(
            bookings__booking_date__gte=timezone.now() - timedelta(days=30)
        ).distinct().count()

        # Top 5 restaurants by rating (with at least one review)
        top_rated_restaurants = list(
            Restaurant.objects.annotate(
                total_bookings=Count('bookings'),
                avg_rating=Avg('reviews__rating'),
                num_reviews=Count('reviews')
            ).filter(
                num_reviews__gt=0
            ).values(
                'id', 'name', 'total_bookings', 'avg_rating', 'num_reviews'
            ).order_by('-avg_rating')[:5]
        )

        # Format ratings for top rated restaurants
        for restaurant in top_rated_restaurants:
            restaurant['avg_rating'] = round(restaurant['avg_rating'], 2) if restaurant['avg_rating'] else 0

        # Top 5 restaurants by bookings
        top_booked_restaurants = list(
            Restaurant.objects.annotate(
                total_bookings=Count('bookings'),
                avg_rating=Avg('reviews__rating')
            ).values(
                'id', 'name', 'total_bookings', 'avg_rating'
            ).order_by('-total_bookings')[:5]
        )

        # Format ratings for top booked restaurants
        for restaurant in top_booked_restaurants:
            restaurant['avg_rating'] = round(restaurant['avg_rating'], 2) if restaurant['avg_rating'] else 0

        # Review statistics
        review_stats = Review.objects.aggregate(
            total_reviews=Count('id'),
            avg_rating=Avg('rating'),
            rating_distribution=Count('rating')
        )

        return Response({
            'status': 'success',
            'data': {
                'overview': {
                    'total_restaurants': total_restaurants,
                    'active_restaurants': active_restaurants,
                    'total_reviews': total_reviews
                },
                'restaurant_performance': {
                    'top_rated': top_rated_restaurants,
                    'top_booked': top_booked_restaurants
                },
                'review_statistics': {
                    'total_reviews': review_stats['total_reviews'],
                    'avg_rating': round(review_stats['avg_rating'], 2) if review_stats['avg_rating'] else 0,
                    'rating_distribution': review_stats['rating_distribution']
                }
            }
        }, status=status.HTTP_200_OK)

    except Exception as e:
        return Response({
            'status': 'error',
            'message': str(e)
        }, status=status.HTTP_400_BAD_REQUEST) 