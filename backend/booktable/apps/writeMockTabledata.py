import os
import django
import sys
import random
from django.utils import timezone

# Add the project root directory to Python path
current_dir = os.path.dirname(os.path.abspath(__file__))  # /path/to/booktable/apps
project_root = os.path.dirname(os.path.dirname(current_dir))  # /path/to/backend
booktable_dir = os.path.join(project_root, 'booktable')  # /path/to/backend/booktable
sys.path.append(project_root)
sys.path.append(booktable_dir)

# Set up Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'booktable.settings')
django.setup()


# Import models after Django setup
from apps.restaurants.models import Restaurant, Table

def create_mock_tables():
    # Get all restaurants
    restaurants = Restaurant.objects.all()
    
    for restaurant in restaurants:
        # Generate random number of tables (4-20)
        num_tables = random.randint(4, 20)
        
        # Create tables for this restaurant
        for i in range(1, num_tables + 1):
            # Generate random capacity (2-10 people)
            capacity = random.randint(2, 10)
            
            # Create table
            Table.objects.create(
                restaurant=restaurant,
                table_number=i,
                capacity=capacity
            )
        
        print(f"Created {num_tables} tables for {restaurant.name}")

if __name__ == "__main__":
    print("Starting to create mock table data...")
    create_mock_tables()
    print("Finished creating mock table data!") 