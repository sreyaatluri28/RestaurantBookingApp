from django.urls import path
from . import views
from .views.analytics_views import get_user_analytics, get_restaurant_analytics
from .views.photo_views import upload_photo, delete_photo


urlpatterns = [
     path('', views.get_all_restaurants, name='get-all-restaurants'),
    path('featured/', views.get_featured_restaurants, name='get-featured-restaurants'),
    path('<int:restaurant_id>/', views.get_restaurant_detail, name='get-restaurant-detail'),
    # admin actions urls
    path('admin/', views.get_admin_restaurants, name='get-admin-restaurants'),
    path('<int:restaurant_id>/approval/', views.update_restaurant_approval, name='update-restaurant-approval'),
    path('<int:restaurant_id>/delete/', views.delete_restaurant, name='delete-restaurant'),
    # res manager actions urls
    path('manager/', views.get_manager_restaurants, name='get-manager-restaurants'),
    path('create/', views.create_restaurant, name='create-restaurant'),
    path('<int:restaurant_id>/update/', views.update_restaurant, name='update-restaurant'),
    path('<int:restaurant_id>/delete-by-manager/', views.delete_restaurant_by_manager, name='delete_restaurant_by_manager'),
    path('<int:restaurant_id>/bookings/', views.get_restaurant_bookings, name='get-restaurant-bookings'),
    # Review URLs
    path('<int:restaurant_id>/reviews/create/', views.create_review, name='create-review'),
    # Booking URLs
    path('<int:restaurant_id>/bookings/create/', views.create_booking, name='create-booking'),
    path('<int:restaurant_id>/bookings/available-slots/', views.get_available_slots, name='get-available-slots'),
    path('bookings/my-bookings/', views.get_user_bookings, name='get-user-bookings'),
    path('bookings/<int:booking_id>/status/', views.update_booking_status, name='update-booking-status'),
    path('bookings/<int:booking_id>/cancel/', views.cancel_booking, name='cancel-booking'),
    # Photo URLs
    path('upload-photo/', upload_photo, name='upload-photo'),
    path('photos/<int:photo_id>/delete/', delete_photo, name='delete-photo'),
    # Analytics URLs
    path('analytics/user/', get_user_analytics, name='user-analytics'),
    path('analytics/restaurant/', get_restaurant_analytics, name='restaurant-analytics'),
] 