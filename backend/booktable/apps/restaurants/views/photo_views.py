import boto3
from django.conf import settings
from rest_framework.decorators import api_view, parser_classes, permission_classes
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from rest_framework import status
from ..models import Restaurant, RestaurantPhoto
from apps.users.models import User
from rest_framework.permissions import IsAuthenticated

# Maximum file size (5MB)
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5MB in bytes

s3_client = boto3.client(
    's3',
    aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
    aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
    region_name=settings.AWS_S3_REGION_NAME
)

@api_view(['POST'])
@parser_classes([MultiPartParser])
def upload_photo(request):
    try:
        # Check if user is authenticated
        if not request.user.is_authenticated:
            return Response(
                {"error": "Authentication required"},
                status=status.HTTP_401_UNAUTHORIZED
            )

        # Check if user is a manager or admin
        if request.user.role not in [User.Role.MANAGER, User.Role.ADMIN]:
            return Response(
                {"error": "Only restaurant managers and admins can upload photos"},
                status=status.HTTP_403_FORBIDDEN
            )

        if 'photos' not in request.FILES:
            return Response({"error": "No photos uploaded"}, status=status.HTTP_400_BAD_REQUEST)
        
        if 'restaurant_id' not in request.data:
            return Response({"error": "Restaurant ID is required"}, status=status.HTTP_400_BAD_REQUEST)
        
        restaurant_id = request.data['restaurant_id']
        is_primary = request.data.get('is_primary', False)
        
        # Check if restaurant exists
        try:
            restaurant = Restaurant.objects.get(id=restaurant_id)
        except Restaurant.DoesNotExist:
            return Response(
                {"error": "Restaurant not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        # Check if user is authorized to manage this restaurant
        if request.user.role == User.Role.MANAGER and restaurant not in request.user.managed_restaurants.all():
            return Response(
                {"error": "You are not authorized to upload photos for this restaurant"},
                status=status.HTTP_403_FORBIDDEN
            )
        
        uploaded_photos = []
        photos = request.FILES.getlist('photos')
        
        for index, photo in enumerate(photos):
            # Validate file size
            if photo.size > MAX_FILE_SIZE:
                continue  # Skip this photo if too large

            # Validate file type
            allowed_types = ['image/jpeg', 'image/png', 'image/jpg']
            if photo.content_type not in allowed_types:
                continue  # Skip this photo if invalid type

            # Generate a unique key for the file
            key = f"restaurant_photos/{restaurant_id}/{photo.name}"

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
                uploaded_by=request.user,
                is_primary=(is_primary and index == 0)  # Only first photo is primary if is_primary is True
            )
            
            uploaded_photos.append({
                'photo_url': url,
                'photo_id': photo_record.id,
                'is_primary': photo_record.is_primary
            })
        
        if not uploaded_photos:
            return Response({
                "error": "No valid photos were uploaded. Please check file size and type."
            }, status=status.HTTP_400_BAD_REQUEST)
        
        return Response({
            "message": f"Successfully uploaded {len(uploaded_photos)} photos",
            "photos": uploaded_photos
        }, status=status.HTTP_201_CREATED)
        
    except Exception as e:
        return Response(
            {"error": f"Failed to upload photos: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        ) 

@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_photo(request, photo_id):
    try:
        # Check if user is a manager or admin
        if request.user.role not in [User.Role.MANAGER, User.Role.ADMIN]:
            return Response(
                {"error": "Only restaurant managers and admins can delete photos"},
                status=status.HTTP_403_FORBIDDEN
            )

        # Get the photo or return 404 if not found
        try:
            photo = RestaurantPhoto.objects.get(id=photo_id)
        except RestaurantPhoto.DoesNotExist:
            return Response(
                {"error": "Photo not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        # Check if user is authorized to manage this restaurant
        if request.user.role == User.Role.MANAGER and photo.restaurant not in request.user.managed_restaurants.all():
            return Response(
                {"error": "You are not authorized to delete photos for this restaurant"},
                status=status.HTTP_403_FORBIDDEN
            )

        # Store photo details before deletion
        photo_details = {
            'photo_id': photo.id,
            'photo_url': photo.photo_url,
            'restaurant_id': photo.restaurant.id,
            'restaurant_name': photo.restaurant.name,
            'was_primary': photo.is_primary
        }

        # Delete the photo from S3
        try:
            # Extract the key from the URL
            key = photo.photo_url.split(f"{settings.AWS_STORAGE_BUCKET_NAME}.s3.amazonaws.com/")[1]
            s3_client.delete_object(
                Bucket=settings.AWS_STORAGE_BUCKET_NAME,
                Key=key
            )
        except Exception as e:
            return Response(
                {"error": f"Failed to delete photo from storage: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        # Delete the photo record from database
        photo.delete()

        return Response({
            "status": "success",
            "message": "Photo deleted successfully",
            "data": photo_details
        }, status=status.HTTP_200_OK)

    except Exception as e:
        return Response(
            {"error": f"Failed to delete photo: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        ) 