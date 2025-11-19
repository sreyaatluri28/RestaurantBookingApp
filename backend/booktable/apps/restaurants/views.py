from django.shortcuts import render, get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.pagination import PageNumberPagination
from .models import Restaurant, Review
from django.views.decorators.csrf import csrf_exempt
import json
from django.utils import timezone
from django.db import models

# Re-export all views from the views package
from .views import (
    get_all_restaurants,
    get_restaurant_detail,
    create_review,
    get_featured_restaurants,
    create_restaurant,
    get_manager_restaurants,
    delete_restaurant_by_manager,
    update_restaurant_approval,
    delete_restaurant,
    update_restaurant
)

# Import booking views
from .views.booking_views import (
    create_booking,
    get_user_bookings,
    update_booking_status,
    get_restaurant_bookings
)

# Make all imported views available when importing from this module
__all__ = [
    'get_all_restaurants',
    'get_restaurant_detail',
    'create_review',
    'get_featured_restaurants',
    'create_restaurant',
    'get_manager_restaurants',
    'delete_restaurant_by_manager',
    'update_restaurant_approval',
    'delete_restaurant',
    'update_restaurant',
    # Add booking views
    'create_booking',
    'get_user_bookings',
    'update_booking_status',
    'get_restaurant_bookings'
] 