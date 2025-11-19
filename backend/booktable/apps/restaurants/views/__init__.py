# This file makes the views directory a Python package 

from .analytics_views import get_user_analytics, get_restaurant_analytics
from .customer_views import (
    get_all_restaurants,
    get_featured_restaurants,
    get_restaurant_detail,
    create_review
)
from .manager_views import (
    create_restaurant,
    get_manager_restaurants,
    delete_restaurant_by_manager,
    update_restaurant_approval,
    delete_restaurant,
    get_admin_restaurants,
    update_restaurant
)
from .booking_views import (
    create_booking,
    get_available_slots,
    get_user_bookings,
    update_booking_status,
    cancel_booking,
    get_restaurant_bookings
)
from .photo_views import upload_photo

__all__ = [
    'get_user_analytics',
    'get_restaurant_analytics',
    'get_all_restaurants',
    'get_featured_restaurants',
    'get_restaurant_detail',
    'get_admin_restaurants',
    'update_restaurant_approval',
    'delete_restaurant',
    'get_manager_restaurants',
    'create_restaurant',
    'delete_restaurant_by_manager',
    'get_restaurant_bookings',
    'create_booking',
    'get_available_slots',
    'get_user_bookings',
    'update_booking_status',
    'cancel_booking',
    'create_review',
    'upload_photo',
    'update_restaurant'
] 