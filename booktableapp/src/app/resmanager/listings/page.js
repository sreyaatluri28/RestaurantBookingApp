'use client';

import { useEffect, useState } from 'react';
import styles from './Listings.module.css';
import Image from 'next/image';
import { 
  Card, 
  CardContent, 
  Typography, 
  Grid, 
  Rating, 
  Chip, 
  Box, 
  CircularProgress,
  Button,
  Container,
  Alert,
  IconButton,
  Tooltip
} from '@mui/material';
import { 
  LocationOn, 
  Phone, 
  AccessTime, 
  Edit as EditIcon,
  Delete as DeleteIcon,
  Add as AddIcon,
  Restaurant as RestaurantIcon,
  Image as ImageIcon
} from '@mui/icons-material';
import restaurantManagerService from '@/services/restaurantManagerService';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';

const RestaurantListings = () => {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const router = useRouter();

  useEffect(() => {
    fetchRestaurants();
  }, []);

  const fetchRestaurants = async () => {
    try {
      setLoading(true);
      const response = await restaurantManagerService.getManagerRestaurants();
      if (response.status === 'success') {
        setRestaurants(response.data);
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch restaurants');
      console.error('Error fetching restaurants:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatHours = (hours) => {
    if (!hours) return 'Hours not available';
    return Object.entries(hours)
      .map(([day, time]) => `${day}: ${time}`)
      .join(', ');
  };

  const formatCategories = (categories) => {
    if (!categories) return [];
    if (typeof categories === 'string') {
      return categories.split(',').map(cat => cat.trim());
    }
    if (Array.isArray(categories)) {
      return categories;
    }
    return [];
  };

  const handleEdit = (id) => {
    router.push(`/resmanager/listings/${id}/edit`);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this restaurant?')) {
      try {
        const response = await restaurantManagerService.deleteRestaurantByManager(id);
        if (response.status === 'success') {
          toast.success('Restaurant deleted successfully');
          fetchRestaurants();
        } else {
          toast.error(response.message || 'Failed to delete restaurant');
        }
      } catch (err) {
        toast.error(err.message || 'Failed to delete restaurant');
        setError(err.message || 'Failed to delete restaurant');
      }
    }
  };

  const handleAddNew = () => {
    router.push('/resmanager/new-listing');
  };

  const handleCardClick = (id) => {
    router.push(`/restaurants/${id}`);
  };

  if (loading) {
    return (
      <Container className={styles.loadingContainer}>
        <CircularProgress size={60} />
        <Typography variant="h6" className={styles.loadingText}>
          Loading your restaurants...
        </Typography>
      </Container>
    );
  }

  if (error) {
    return (
      <Container className={styles.errorContainer}>
        <Alert severity="error" className={styles.errorAlert}>
          {error}
        </Alert>
        <Button 
          variant="contained" 
          onClick={fetchRestaurants}
          className={styles.retryButton}
        >
          Retry
        </Button>
      </Container>
    );
  }

  return (
    <Container className={styles.container}>
      <Box className={styles.header}>
        <Box className={styles.titleContainer}>
          <RestaurantIcon className={styles.titleIcon} />
          <Typography variant="h4" className={styles.title}>
            My Restaurants
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleAddNew}
          className={styles.addButton}
        >
          Add New Restaurant
        </Button>
      </Box>

      {restaurants.length === 0 ? (
        <Box className={styles.emptyState}>
          <Typography variant="h6" color="textSecondary">
            You haven&apos;t added any restaurants yet
          </Typography>
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={handleAddNew}
            className={styles.emptyStateButton}
          >
            Add Your First Restaurant
          </Button>
        </Box>
      ) : (
        <Grid container spacing={3}>
          {restaurants.map((restaurant) => (
            <Grid item xs={12} sm={6} md={4} key={restaurant.id}>
              <Card 
                className={styles.card}
                onClick={() => handleCardClick(restaurant.id)}
                sx={{ cursor: 'pointer', height: '100%', display: 'flex', flexDirection: 'column' }}
              >
                <Box className={styles.imageContainer}>
                  {restaurant.primary_photo ? (
                    <Image 
                      src={restaurant.primary_photo} 
                      alt={restaurant.name}
                      className={styles.restaurantImage}
                      width={400}
                      height={250}
                      style={{ objectFit: 'cover' }}
                    />
                  ) : (
                    <Box className={styles.placeholderImage}>
                      <ImageIcon />
                      <Typography>No image available</Typography>
                    </Box>
                  )}
                  <Chip
                    label={restaurant.approval_status}
                    color={
                      restaurant.approval_status === 'approved' 
                        ? 'success' 
                        : restaurant.approval_status === 'pending'
                        ? 'warning'
                        : 'error'
                    }
                    className={styles.statusChip}
                  />
                </Box>

                <CardContent className={styles.cardContent}>
                  <Box className={styles.cardHeader}>
                    <Typography variant="h6" component="div" className={styles.restaurantName}>
                      {restaurant.name}
                    </Typography>
                    <Box className={styles.actionButtons} onClick={(e) => e.stopPropagation()}>
                      <Tooltip title="Edit Restaurant">
                        <IconButton 
                          size="small" 
                          onClick={() => handleEdit(restaurant.id)}
                          className={styles.editButton}
                        >
                          <EditIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete Restaurant">
                        <IconButton 
                          size="small" 
                          onClick={() => handleDelete(restaurant.id)}
                          className={styles.deleteButton}
                        >
                          <DeleteIcon />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </Box>
                  
                  <Box className={styles.ratingContainer}>
                    <Rating value={restaurant.rating} precision={0.5} readOnly />
                    <Typography variant="body2" color="text.secondary">
                      ({restaurant.review_count} reviews)
                    </Typography>
                  </Box>

                  <Box className={styles.categoriesContainer}>
                    {formatCategories(restaurant.categories).map((category, index) => (
                      <Chip
                        key={index}
                        label={category}
                        size="small"
                        className={styles.categoryChip}
                      />
                    ))}
                  </Box>

                  <Box className={styles.infoContainer}>
                    <Box className={styles.infoItem}>
                      <LocationOn className={styles.icon} />
                      <Typography variant="body2" className={styles.address}>
                        {restaurant.address}, {restaurant.city}
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Container>
  );
};

export default RestaurantListings;