from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes, parser_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.pagination import PageNumberPagination
from rest_framework.parsers import MultiPartParser
from ..models import Restaurant, Review, Table, RestaurantPhoto
from django.db import models
import json
from django.utils import timezone
from django.conf import settings
import boto3

# Maximum file size (5MB)
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5MB in bytes

# Initialize S3 client
s3_client = boto3.client(
    's3',
    aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
    aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
    region_name=settings.AWS_S3_REGION_NAME
)

class RestaurantPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 100

@api_view(['POST'])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser])
def create_restaurant(request):
    try:
        data = request.data
        user = request.user

        # Check if user is a manager
        if user.role != 'manager':
            return Response({
                'status': 'error',
                'message': 'Only restaurant managers can create restaurants'
            }, status=status.HTTP_403_FORBIDDEN)

        # Validate required fields
        required_fields = ['name', 'address', 'city', 'state', 'zip_code', 'phone', 'tables']
        for field in required_fields:
            if field not in data:
                return Response({
                    'status': 'error',
                    'message': f'{field} is required'
                }, status=status.HTTP_400_BAD_REQUEST)

        # Validate tables data
        tables = data.get('tables', [])
        if not tables:
            return Response({
                'status': 'error',
                'message': 'At least one table is required'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Validate each table has capacity
        for table in tables:
            if 'capacity' not in table or not isinstance(table['capacity'], int) or table['capacity'] <= 0:
                return Response({
                    'status': 'error',
                    'message': 'Each table must have a valid capacity greater than 0'
                }, status=status.HTTP_400_BAD_REQUEST)

        # Calculate total capacity
        total_capacity = sum(table.get('capacity', 0) for table in tables)
        if total_capacity <= 0:
            return Response({
                'status': 'error',
                'message': 'Total table capacity must be greater than 0'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Create new restaurant instance
        restaurant_data = {
            'name': data.get('name'),
            'address': data.get('address'),
            'city': data.get('city'),
            'state': data.get('state'),
            'zip_code': data.get('zip_code'),
            'phone': data.get('phone'),
            'categories': data.get('categories', []),
            'rating': data.get('rating', 0.0),
            'review_count': data.get('review_count', 0),
            'price': data.get('price'),
            'latitude': data.get('latitude', 0.0),
            'longitude': data.get('longitude', 0.0),
            'hours': data.get('hours', {}),
            'managed_by': user,
            'approval_status': 'pending',  # Set initial status as pending
            'total_capacity': total_capacity
        }
        
        # Add yelp_id if provided
        if 'yelp_id' in data:
            restaurant_data['yelp_id'] = data['yelp_id']
            
        # Create restaurant
        restaurant = Restaurant.objects.create(**restaurant_data)
        
        # Create tables with automatic table numbers
        created_tables = []
        for index, table_data in enumerate(tables, 1):
            table = Table.objects.create(
                restaurant=restaurant,
                table_number=str(index),  # Automatic ascending number
                capacity=table_data.get('capacity'),
                description=table_data.get('description', '')  # Optional description
            )
            created_tables.append({
                'id': table.id,
                'table_number': table.table_number,
                'capacity': table.capacity,
                'description': table.description
            })

        # Handle photo uploads if any
        uploaded_photos = []
        photos = request.FILES.getlist('photos', [])
        for index, photo in enumerate(photos):
            # Validate file size
            if photo.size > MAX_FILE_SIZE:
                continue  # Skip this photo if too large

            # Validate file type
            allowed_types = ['image/jpeg', 'image/png', 'image/jpg']
            if photo.content_type not in allowed_types:
                continue  # Skip this photo if invalid type

            # Generate a unique key for the file
            key = f"restaurant_photos/{restaurant.id}/{photo.name}"

            # Upload to S3
            s3_client.upload_fileobj(
                photo.file,
                settings.AWS_STORAGE_BUCKET_NAME,
                key,
                ExtraArgs={"ContentType": photo.content_type}
            )

            # Generate the URL
            url = f"https://{settings.AWS_STORAGE_BUCKET_NAME}.s3.amazonaws.com/{key}"
            
            # Create RestaurantPhoto record
            photo_record = RestaurantPhoto.objects.create(
                restaurant=restaurant,
                photo_url=url,
                uploaded_by=user,
                is_primary=(index == 0)  # First photo is primary
            )
            
            uploaded_photos.append({
                'photo_url': url,
                'photo_id': photo_record.id,
                'is_primary': photo_record.is_primary
            })
        
        return Response({
            'status': 'success',
            'message': 'Restaurant created successfully and pending approval',
            'data': {
                'id': restaurant.id,
                'name': restaurant.name,
                'address': restaurant.address,
                'manager_email': user.email,
                'approval_status': restaurant.approval_status,
                'total_capacity': restaurant.total_capacity,
                'tables': created_tables,
                'photos': uploaded_photos,
                'total_restaurants_managed': Restaurant.objects.filter(managed_by=user).count()
            }
        }, status=status.HTTP_201_CREATED)
        
    except Exception as e:
        return Response({
            'status': 'error',
            'message': str(e)
        }, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_manager_restaurants(request):
    try:
        user = request.user
        
        # Check if user is a manager
        if user.role != 'manager':
            return Response({
                'status': 'error',
                'message': 'Only restaurant managers can view their restaurants'
            }, status=status.HTTP_403_FORBIDDEN)
            
        # Get all restaurants managed by this user (both as primary manager and through many-to-many)
        restaurants = Restaurant.objects.filter(
            models.Q(managed_by=user) | models.Q(managers=user)
        ).distinct()
        
        # Get query parameters
        approval_status = request.query_params.get('approval_status')
        
        # Apply filters based on query parameters
        if approval_status:
            restaurants = restaurants.filter(approval_status=approval_status)
            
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
                'approval_status': restaurant.approval_status,
                'approval_date': restaurant.approval_date.isoformat() if restaurant.approval_date else None,
                'rejection_reason': restaurant.rejection_reason,
                'is_primary_manager': restaurant.managed_by == user
            }
            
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
        
        return Response({
            'status': 'success',
            'pagination': pagination_data,
            'data': restaurants_data
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            'status': 'error',
            'message': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_restaurant_by_manager(request, restaurant_id):
    try:
        # Get the restaurant or return 404 if not found
        restaurant = get_object_or_404(Restaurant, id=restaurant_id)
        
        # Check if user is a manager
        if request.user.role != 'manager':
            return Response({
                'status': 'error',
                'message': 'Only restaurant managers can delete restaurants'
            }, status=status.HTTP_403_FORBIDDEN)
            
        # Check if the user is either the primary manager or a manager through many-to-many
        is_primary_manager = restaurant.managed_by == request.user
        is_secondary_manager = request.user in restaurant.managers.all()
        
        if not (is_primary_manager or is_secondary_manager):
            return Response({
                'status': 'error',
                'message': 'You can only delete restaurants that you manage'
            }, status=status.HTTP_403_FORBIDDEN)
        
        # Store restaurant details before deletion for response
        restaurant_details = {
            'id': restaurant.id,
            'name': restaurant.name,
            'address': restaurant.address,
            'deleted_by': request.user.email,
            'was_primary_manager': is_primary_manager
        }
        
        # Delete the restaurant
        restaurant.delete()
        
        return Response({
            'status': 'success',
            'message': f'Restaurant "{restaurant_details["name"]}" has been deleted successfully',
            'data': restaurant_details
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            'status': 'error',
            'message': str(e)
        }, status=status.HTTP_400_BAD_REQUEST)

@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def update_restaurant_approval(request, restaurant_id):
    """
    Update restaurant approval status. Only accessible by users with admin role.
    """
    try:
        # Check if user has admin role
        if request.user.role != 'admin':
            return Response({
                'status': 'error',
                'message': 'Only administrators can update restaurant approval status'
            }, status=status.HTTP_403_FORBIDDEN)

        # Get the restaurant or return 404 if not found
        restaurant = get_object_or_404(Restaurant, id=restaurant_id)
        
        # Get data from request
        new_status = request.data.get('approval_status')
        rejection_reason = request.data.get('rejection_reason')
        
        # Validate the status
        valid_statuses = ['pending', 'approved', 'rejected']
        if not new_status or new_status not in valid_statuses:
            return Response({
                'status': 'error',
                'message': f'Invalid approval status. Must be one of: {", ".join(valid_statuses)}'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Validate rejection reason is provided when status is rejected
        if new_status == 'rejected' and not rejection_reason:
            return Response({
                'status': 'error',
                'message': 'Rejection reason is required when rejecting a restaurant'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Update restaurant status
        restaurant.approval_status = new_status
        
        if new_status == 'approved':
            restaurant.approval_date = timezone.now()
            restaurant.rejection_reason = None  # Clear any previous rejection reason
        elif new_status == 'rejected':
            restaurant.approval_date = None  # Clear any previous approval date
            restaurant.rejection_reason = rejection_reason
        else:  # pending
            restaurant.approval_date = None
            restaurant.rejection_reason = None
            
        restaurant.save()
        
        # Prepare response data
        response_data = {
            'id': restaurant.id,
            'name': restaurant.name,
            'approval_status': restaurant.approval_status,
            'updated_at': timezone.now().isoformat(),
            'updated_by': request.user.email,
            'approval_date': restaurant.approval_date.isoformat() if restaurant.approval_date else None,
            'rejection_reason': restaurant.rejection_reason
        }
        
        return Response({
            'status': 'success',
            'message': f'Restaurant "{restaurant.name}" status updated to {new_status}',
            'data': response_data
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            'status': 'error',
            'message': str(e)
        }, status=status.HTTP_400_BAD_REQUEST)

@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_restaurant(request, restaurant_id):
    """
    Delete a restaurant. Only accessible by users with admin role.
    """
    try:
        # Check if user has admin role
        if request.user.role != 'admin':
            return Response({
                'status': 'error',
                'message': 'Only administrators can delete restaurants'
            }, status=status.HTTP_403_FORBIDDEN)

        # Get the restaurant or return 404 if not found
        restaurant = get_object_or_404(Restaurant, id=restaurant_id)
        
        # Store restaurant details before deletion for response
        restaurant_details = {
            'id': restaurant.id,
            'name': restaurant.name,
            'address': restaurant.address,
            'deleted_by': request.user.email
        }
        
        # Delete the restaurant
        restaurant.delete()
        
        return Response({
            'status': 'success',
            'message': f'Restaurant "{restaurant_details["name"]}" has been deleted successfully',
            'data': restaurant_details
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            'status': 'error',
            'message': str(e)
        }, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_admin_restaurants(request):
    try:
        user = request.user
        
        # Check if user is an admin
        if user.role != 'admin':
            return Response({
                'status': 'error',
                'message': 'Only administrators can access this endpoint'
            }, status=status.HTTP_403_FORBIDDEN)
            
        # Get all restaurants
        restaurants = Restaurant.objects.all()
        
        # Get query parameters
        approval_status = request.query_params.get('approval_status')
        search = request.query_params.get('search')
        
        # Apply filters
        if approval_status:
            valid_statuses = ['pending', 'approved', 'rejected']
            if approval_status not in valid_statuses:
                return Response({
                    'status': 'error',
                    'message': f'Invalid approval status. Must be one of: {", ".join(valid_statuses)}'
                }, status=status.HTTP_400_BAD_REQUEST)
            restaurants = restaurants.filter(approval_status=approval_status)
            
        if search:
            restaurants = restaurants.filter(
                models.Q(name__icontains=search) |
                models.Q(categories__icontains=search) |
                models.Q(city__icontains=search) |
                models.Q(state__icontains=search)
            )
            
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

            # Handle managed_by data safely
            managed_by_data = None
            if restaurant.managed_by:
                managed_by_data = {
                    'id': restaurant.managed_by.id,
                    'name': f"{restaurant.managed_by.first_name} {restaurant.managed_by.last_name}".strip() or restaurant.managed_by.email,
                    'email': restaurant.managed_by.email
                }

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
                'approval_status': restaurant.approval_status,
                'approval_date': restaurant.approval_date.isoformat() if restaurant.approval_date else None,
                'rejection_reason': restaurant.rejection_reason,
                'managed_by': managed_by_data,
                'total_capacity': restaurant.total_capacity
            }
            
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
        
        return Response({
            'status': 'success',
            'pagination': pagination_data,
            'data': restaurants_data
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            'status': 'error',
            'message': str(e)
        }, status=status.HTTP_400_BAD_REQUEST)

@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def update_restaurant(request, restaurant_id):
    try:
        # Get the restaurant or return 404 if not found
        restaurant = get_object_or_404(Restaurant, id=restaurant_id)
        
        # Check if user is a manager
        if request.user.role != 'manager':
            return Response({
                'status': 'error',
                'message': 'Only restaurant managers can update restaurants'
            }, status=status.HTTP_403_FORBIDDEN)
            
        # Check if the user is either the primary manager or a manager through many-to-many
        is_primary_manager = restaurant.managed_by == request.user
        is_secondary_manager = request.user in restaurant.managers.all()
        
        if not (is_primary_manager or is_secondary_manager):
            return Response({
                'status': 'error',
                'message': 'You can only update restaurants that you manage'
            }, status=status.HTTP_403_FORBIDDEN)

        data = request.data
        
        # Update basic restaurant information
        updateable_fields = [
            'name', 'address', 'city', 'state', 'zip_code', 'phone',
            'categories', 'price', 'latitude', 'longitude', 'hours'
        ]
        
        for field in updateable_fields:
            if field in data:
                if field in ['categories', 'hours']:
                    # Handle JSON fields
                    try:
                        value = json.loads(data[field]) if isinstance(data[field], str) else data[field]
                        setattr(restaurant, field, value)
                    except json.JSONDecodeError:
                        return Response({
                            'status': 'error',
                            'message': f'Invalid JSON format for {field}'
                        }, status=status.HTTP_400_BAD_REQUEST)
                else:
                    setattr(restaurant, field, data[field])

        # Handle table updates if provided
        if 'tables' in data:
            try:
                tables_data = json.loads(data['tables']) if isinstance(data['tables'], str) else data['tables']
                
                # Validate tables data
                if not isinstance(tables_data, list):
                    return Response({
                        'status': 'error',
                        'message': 'Tables must be a list'
                    }, status=status.HTTP_400_BAD_REQUEST)

                # Calculate new total capacity
                total_capacity = sum(table.get('capacity', 0) for table in tables_data)
                if total_capacity <= 0:
                    return Response({
                        'status': 'error',
                        'message': 'Total table capacity must be greater than 0'
                    }, status=status.HTTP_400_BAD_REQUEST)

                # Delete existing tables
                restaurant.tables.all().delete()
                
                # Create new tables
                created_tables = []
                for index, table_data in enumerate(tables_data, 1):
                    if 'capacity' not in table_data or not isinstance(table_data['capacity'], int) or table_data['capacity'] <= 0:
                        return Response({
                            'status': 'error',
                            'message': 'Each table must have a valid capacity greater than 0'
                        }, status=status.HTTP_400_BAD_REQUEST)
                        
                    table = Table.objects.create(
                        restaurant=restaurant,
                        table_number=str(index),
                        capacity=table_data.get('capacity'),
                        description=table_data.get('description', '')
                    )
                    created_tables.append({
                        'id': table.id,
                        'table_number': table.table_number,
                        'capacity': table.capacity,
                        'description': table.description
                    })
                
                restaurant.total_capacity = total_capacity
            except json.JSONDecodeError:
                return Response({
                    'status': 'error',
                    'message': 'Invalid JSON format for tables'
                }, status=status.HTTP_400_BAD_REQUEST)

        restaurant.save()
        
        # Get updated restaurant data
        restaurant_data = {
            'id': restaurant.id,
            'name': restaurant.name,
            'address': restaurant.address,
            'city': restaurant.city,
            'state': restaurant.state,
            'zip_code': restaurant.zip_code,
            'phone': restaurant.phone,
            'categories': restaurant.categories,
            'price': restaurant.price,
            'latitude': restaurant.latitude,
            'longitude': restaurant.longitude,
            'hours': restaurant.hours,
            'approval_status': restaurant.approval_status,
            'total_capacity': restaurant.total_capacity,
            'tables': created_tables if 'tables' in data else None
        }
        
        return Response({
            'status': 'success',
            'message': 'Restaurant updated successfully',
            'data': restaurant_data
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({
            'status': 'error',
            'message': str(e)
        }, status=status.HTTP_400_BAD_REQUEST) 