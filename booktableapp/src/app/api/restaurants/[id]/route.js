// In-memory storage for restaurants
let restaurants = [];

export async function GET(request, { params }) {
  try {
    const { id } = params;
    const restaurant = restaurants.find(r => r.id === id);
    
    if (!restaurant) {
      return Response.json({ error: 'Restaurant not found' }, { status: 404 });
    }
    
    return Response.json(restaurant);
  } catch (error) {
    return Response.json({ error: 'Failed to fetch restaurant' }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  try {
    const { id } = params;
    const body = await request.json();
    
    const index = restaurants.findIndex(r => r.id === id);
    if (index === -1) {
      return Response.json({ error: 'Restaurant not found' }, { status: 404 });
    }
    
    // Update restaurant
    restaurants[index] = {
      ...restaurants[index],
      ...body,
      updatedAt: new Date().toISOString()
    };
    
    return Response.json({ 
      message: 'Restaurant updated successfully',
      restaurant: restaurants[index]
    });
  } catch (error) {
    return Response.json({ error: 'Failed to update restaurant' }, { status: 500 });
  }
} 