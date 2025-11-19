'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { 
  Container, 
  Typography, 
  Box, 
  Grid,
  CircularProgress,
  Alert,
  Button,
  Paper,
  Chip,
  Divider
} from '@mui/material';
import { 
  ArrowBack as ArrowBackIcon,
  Edit as EditIcon,
  LocationOn,
  Phone,
  Email,
  AccessTime,
  Restaurant as RestaurantIcon
} from '@mui/icons-material';
import restaurantManagerService from '@/services/restaurantManagerService';
import styles from './RestaurantDetail.module.css';

export default function RestaurantDetail() {
  const router = useRouter();
  const params = useParams();
  const [restaurant, setRestaurant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!params?.id) {
      setError('Restaurant ID is missing');
      setLoading(false);
      return;
    }

    fetchRestaurant();
  }, [params?.id]);

  const fetchRestaurant = async () => {
    try {
      const response = await restaurantManagerService.getRestaurantById(params.id);
      if (response.status === 'success') {
        setRestaurant(response.data);
      } else {
        setError(response.message || 'Failed to fetch restaurant details');
      }
    } catch (error) {
      setError('Error fetching restaurant details');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatHours = (hours) => {
    if (!hours) return 'Hours not available';
    return Object.entries(hours)
      .map(([day, time]) => `${day.charAt(0).toUpperCase() + day.slice(1)}: ${time}`)
      .join(', ');
  };

  if (loading) {
    return (
      <Container className={styles.loadingContainer}>
        <CircularProgress size={60} />
        <Typography variant="h6" className={styles.loadingText}>
          Loading restaurant details...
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
          onClick={fetchRestaurant}
          className={styles.retryButton}
        >
          Retry
        </Button>
      </Container>
    );
  }

  if (!restaurant) {
    return (
      <Container className={styles.errorContainer}>
        <Alert severity="error" className={styles.errorAlert}>
          Restaurant not found
        </Alert>
        <Button 
          variant="contained" 
          onClick={() => router.push('/resmanager/listings')}
          className={styles.backButton}
        >
          Back to Listings
        </Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" className={styles.container}>
      <Box className={styles.header}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => router.push('/resmanager/listings')}
          className={styles.backButton}
        >
          Back to Listings
        </Button>
        <Typography variant="h4" className={styles.title}>
          Restaurant Details
        </Typography>
      </Box>

      <Paper className={styles.detailWrapper}>
        <Box className={styles.imageContainer}>
          {restaurant.primary_photo ? (
            <img 
              src={restaurant.primary_photo} 
              alt={restaurant.name}
              className={styles.restaurantImage}
            />
          ) : (
            <Box className={styles.placeholderImage}>
              <RestaurantIcon />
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

        <Box className={styles.contentContainer}>
          <Box className={styles.headerSection}>
            <Typography variant="h4" className={styles.restaurantName}>
              {restaurant.name}
            </Typography>
            <Button
              variant="contained"
              startIcon={<EditIcon />}
              onClick={() => router.push(`/resmanager/listings/${params.id}/edit`)}
              className={styles.editButton}
            >
              Edit Restaurant
            </Button>
          </Box>

          <Divider className={styles.divider} />

          <Grid container spacing={3}>
            {/* Basic Information */}
            <Grid item xs={12}>
              <Typography variant="h6" className={styles.sectionTitle}>
                Basic Information
              </Typography>
            </Grid>

            <Grid item xs={12} md={6}>
              <Box className={styles.infoItem}>
                <RestaurantIcon className={styles.icon} />
                <Box>
                  <Typography variant="subtitle2" color="textSecondary">
                    Categories
                  </Typography>
                  <Typography variant="body1">
                    {Array.isArray(restaurant.categories) 
                      ? restaurant.categories.join(', ') 
                      : restaurant.categories}
                  </Typography>
                </Box>
              </Box>
            </Grid>

            {/* Contact Information */}
            <Grid item xs={12}>
              <Typography variant="h6" className={styles.sectionTitle}>
                Contact Information
              </Typography>
            </Grid>

            <Grid item xs={12} md={6}>
              <Box className={styles.infoItem}>
                <Phone className={styles.icon} />
                <Box>
                  <Typography variant="subtitle2" color="textSecondary">
                    Phone
                  </Typography>
                  <Typography variant="body1">
                    {restaurant.phone || 'Not available'}
                  </Typography>
                </Box>
              </Box>
            </Grid>

            {/* Address */}
            <Grid item xs={12}>
              <Typography variant="h6" className={styles.sectionTitle}>
                Address
              </Typography>
            </Grid>

            <Grid item xs={12}>
              <Box className={styles.infoItem}>
                <LocationOn className={styles.icon} />
                <Box>
                  <Typography variant="body1">
                    {restaurant.address}
                  </Typography>
                  <Typography variant="body1">
                    {restaurant.city}, {restaurant.state} {restaurant.zip_code}
                  </Typography>
                </Box>
              </Box>
            </Grid>

            {/* Operating Hours */}
            <Grid item xs={12}>
              <Typography variant="h6" className={styles.sectionTitle}>
                Operating Hours
              </Typography>
            </Grid>

            <Grid item xs={12}>
              <Box className={styles.infoItem}>
                <AccessTime className={styles.icon} />
                <Box>
                  <Typography variant="body1">
                    {formatHours(restaurant.hours)}
                  </Typography>
                </Box>
              </Box>
            </Grid>

            {/* Tables */}
            <Grid item xs={12}>
              <Typography variant="h6" className={styles.sectionTitle}>
                Table Configuration
              </Typography>
            </Grid>

            <Grid item xs={12}>
              <Box className={styles.tablesContainer}>
                {restaurant.tables && restaurant.tables.map((table, index) => (
                  <Box key={index} className={styles.tableItem}>
                    <Typography variant="subtitle2" color="textSecondary">
                      {table.capacity}-Seater Tables
                    </Typography>
                    <Typography variant="body1">
                      Quantity: {table.quantity}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </Grid>
          </Grid>
        </Box>
      </Paper>
    </Container>
  );
} 