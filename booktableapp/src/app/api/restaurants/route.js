// In-memory storage for restaurants
let restaurants = [];

export async function GET() {
  try {
    return Response.json(restaurants);
  } catch (error) {
    return Response.json({ error: 'Failed to fetch restaurants' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { 
      name, 
      address, 
      city, 
      state, 
      zipCode, 
      phone, 
      email, 
      description, 
      openingHours, 
      tableSizes,
      longitude,
      latitude 
    } = body;

    // Validate required fields
    if (!name || !address || !city || !state || !zipCode || !phone || !email || !longitude || !latitude) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Create new restaurant
    const newRestaurant = {
      id: Date.now().toString(), // Simple ID generation
      name,
      address,
      city,
      state,
      zipCode,
      phone,
      email,
      description: description || '',
      openingHours: openingHours || {},
      tableSizes: tableSizes || [],
      longitude: parseFloat(longitude),
      latitude: parseFloat(latitude),
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // Add to in-memory storage
    restaurants.push(newRestaurant);

    return Response.json({ 
      message: 'Restaurant created successfully',
      restaurant: newRestaurant
    }, { status: 201 });
  } catch (error) {
    return Response.json({ error: 'Failed to create restaurant' }, { status: 500 });
  }
} 