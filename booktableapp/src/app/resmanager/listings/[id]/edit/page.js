'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { 
  Container, 
  Typography, 
  TextField, 
  Button, 
  Box, 
  Grid,
  CircularProgress,
  Alert,
  IconButton,
  Paper,
  Divider,
  MenuItem,
  Tooltip,
  InputAdornment
} from '@mui/material';
import { 
  ArrowBack as ArrowBackIcon,
  Add as AddIcon,
  Remove as RemoveIcon,
  Info as InfoIcon
} from '@mui/icons-material';
import { restaurantService } from '@/services/restaurantService';
import restaurantManagerService from '@/services/restaurantManagerService';
import { toast } from 'react-toastify';
import styles from './EditRestaurant.module.css';

const defaultFormData = {
  name: '',
  address: '',
  city: '',
  state: '',
  zip_code: '',
  cuisine: '',
  price: '',
  longitude: '',
  latitude: '',
  hours: {
    monday: { open: '', close: '' },
    tuesday: { open: '', close: '' },
    wednesday: { open: '', close: '' },
    thursday: { open: '', close: '' },
    friday: { open: '', close: '' },
    saturday: { open: '', close: '' },
    sunday: { open: '', close: '' }
  },
  table_sizes: [],
  categories: ''
};

function parseApiHours(apiHours) {
  // Map API hours (capitalized keys, string format) to form hours (lowercase, {open, close})
  const days = [
    'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'
  ];
  const result = {};
  days.forEach(day => {
    const apiKey = day.charAt(0).toUpperCase() + day.slice(1);
    const value = apiHours && apiHours[apiKey];
    if (typeof value === 'string' && value.includes('-')) {
      const [open, close] = value.split('-');
      // Pad to HH:MM if needed
      const pad = t => {
        if (!t) return '';
        let [h, m] = t.split(':');
        h = h.padStart(2, '0');
        m = (m || '00').padStart(2, '0');
        return `${h}:${m}`;
      };
      result[day] = { open: pad(open), close: pad(close) };
    } else {
      result[day] = { open: '', close: '' };
    }
  });
  return result;
}

export default function EditRestaurant() {
  const router = useRouter();
  const params = useParams();
  const [formData, setFormData] = useState(defaultFormData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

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
      const response = await restaurantService.getRestaurantDetails(params.id);
      console.log('API Response:', response);
      if (response && response.data) {
        const apiData = response.data;
        const mergedHours = parseApiHours(apiData.hours);
        const cuisineType = apiData.categories || '';

        setFormData({
          ...defaultFormData,
          name: apiData.name || '',
          address: apiData.address || '',
          city: apiData.city || '',
          state: apiData.state || '',
          zip_code: apiData.zip_code || '',
          cuisine: cuisineType,
          price: apiData.price || '',
          longitude: apiData.longitude?.toString() || '',
          latitude: apiData.latitude?.toString() || '',
          hours: mergedHours,
          table_sizes: Array.isArray(apiData.table_sizes) ? apiData.table_sizes : [],
          categories: apiData.categories || ''
        });
        setLoading(false);
      } else {
        throw new Error('Invalid response format');
      }
    } catch (error) {
      console.error('Error fetching restaurant:', error);
      setError('Failed to fetch restaurant details');
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleHoursChange = (day, field, value) => {
    setFormData(prev => ({
      ...prev,
      hours: {
        ...prev.hours,
        [day]: {
          ...prev.hours[day],
          [field]: value
        }
      }
    }));
  };

  const handleTableSizeChange = (index, field, value) => {
    setFormData(prev => {
      const newTableSizes = [...prev.table_sizes];
      if (field === 'size') {
        newTableSizes[index].size = parseInt(value) || 0;
      } else {
        newTableSizes[index].count = parseInt(value) || 0;
      }
      return {
        ...prev,
        table_sizes: newTableSizes
      };
    });
  };

  const addTableSize = () => {
    setFormData(prev => ({
      ...prev,
      table_sizes: [...prev.table_sizes, { size: 2, count: 0 }]
    }));
  };

  const removeTableSize = (index) => {
    setFormData(prev => ({
      ...prev,
      table_sizes: prev.table_sizes.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const formattedData = {
        name: formData.name,
        address: formData.address,
        city: formData.city,
        state: formData.state,
        zip_code: formData.zip_code,
        categories: formData.cuisine,
        price: parseInt(formData.price) || 0,
        longitude: parseFloat(formData.longitude),
        latitude: parseFloat(formData.latitude),
        hours: Object.entries(formData.hours).reduce((acc, [day, times]) => {
          const dayKey = day.charAt(0).toUpperCase() + day.slice(1);
          acc[dayKey] = times.open && times.close ? `${times.open}-${times.close}` : '';
          return acc;
        }, {}),
        table_sizes: formData.table_sizes
      };

      const response = await restaurantManagerService.updateRestaurant(params.id, formattedData);
      if (response.status === 'success') {
        toast.success('Restaurant updated successfully');
        router.push('/resmanager/listings');
      } else {
        setError('Failed to update restaurant');
        toast.error(response.error || 'Failed to update restaurant');
      }
    } catch (error) {
      console.error('Error updating restaurant:', error);
      setError('Error updating restaurant');
      toast.error('Error updating restaurant');
    } finally {
      setSaving(false);
    }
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

  return (
    <Container maxWidth="md" className={styles.container}>
      <Box className={styles.header}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => router.push('/resmanager/listings')}
          className={styles.backButton}
        >
          Back to Listings
        </Button>
        <Typography variant="h4" className={styles.title}>
          Edit Restaurant
        </Typography>
      </Box>

      <Paper className={styles.formWrapper} elevation={3}>
        <form onSubmit={handleSubmit} className={styles.form}>
          {/* Basic Information */}
          <Box className={styles.section}>
            <Typography variant="h6" className={styles.sectionTitle}>
              Basic Information
            </Typography>
            <Divider className={styles.divider} />
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Restaurant Name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                  placeholder="Enter restaurant name"
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Categories"
                  name="cuisine"
                  value={formData.cuisine}
                  onChange={handleInputChange}
                  required
                  placeholder="e.g., Italian, Pizza, Pasta"
                  helperText="Enter categories separated by commas"
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Price/Amount"
                  name="price"
                  type="number"
                  value={formData.price}
                  onChange={handleInputChange}
                  required
                  placeholder="Enter price"
                  InputProps={{
                    startAdornment: <InputAdornment position="start">$</InputAdornment>,
                    endAdornment: (
                      <InputAdornment position="end">
                        <Tooltip title="Approximate price for 2 people" placement="top">
                          <InfoIcon color="action" />
                        </Tooltip>
                      </InputAdornment>
                    )
                  }}
                  inputProps={{
                    min: 0,
                    step: 1
                  }}
                />
              </Grid>
            </Grid>
          </Box>

          {/* Contact Information & Address */}
          <Box className={styles.section}>
            <Typography variant="h6" className={styles.sectionTitle}>
              Address Information
            </Typography>
            <Divider className={styles.divider} />
            <Grid container spacing={2}>
              <Grid item xs={12} md={12}>
                <TextField
                  fullWidth
                  label="Street Address"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  required
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="City"
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  required
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="State"
                  name="state"
                  value={formData.state}
                  onChange={handleInputChange}
                  required
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="ZIP Code"
                  name="zip_code"
                  value={formData.zip_code}
                  onChange={handleInputChange}
                  required
                />
              </Grid>
            </Grid>
          </Box>

          {/* Location Coordinates */}
          <Box className={styles.section}>
            <Typography variant="h6" className={styles.sectionTitle}>
              Location Coordinates
            </Typography>
            <Divider className={styles.divider} />
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Longitude"
                  name="longitude"
                  type="number"
                  value={formData.longitude}
                  onChange={handleInputChange}
                  required
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Latitude"
                  name="latitude"
                  type="number"
                  value={formData.latitude}
                  onChange={handleInputChange}
                  required
                />
              </Grid>
            </Grid>
          </Box>

          {/* Operating Hours */}
          <Box className={styles.section}>
            <Typography variant="h6" className={styles.sectionTitle}>
              Operating Hours
            </Typography>
            <Divider className={styles.divider} />
            <Grid container spacing={2}>
              {formData.hours && Object.entries(formData.hours).map(([day, hours]) => (
                <Grid item xs={12} sm={6} md={4} key={day}>
                  <Paper className={styles.hoursCard} elevation={1}>
                    <Typography variant="subtitle1" className={styles.dayTitle}>
                      {day.charAt(0).toUpperCase() + day.slice(1)}
                    </Typography>
                    <Box className={styles.hoursInputs}>
                      <TextField
                        label="Open"
                        value={hours?.open || ''}
                        onChange={(e) => handleHoursChange(day, 'open', e.target.value)}
                        type="time"
                        InputLabelProps={{ shrink: true }}
                        inputProps={{ step: 300 }}
                        required
                        size="small"
                      />
                      <TextField
                        label="Close"
                        value={hours?.close || ''}
                        onChange={(e) => handleHoursChange(day, 'close', e.target.value)}
                        type="time"
                        InputLabelProps={{ shrink: true }}
                        inputProps={{ step: 300 }}
                        required
                        size="small"
                      />
                    </Box>
                  </Paper>
                </Grid>
              ))}
            </Grid>
          </Box>

          {/* Table Configuration */}
          <Box className={styles.section}>
            <Typography variant="h6" className={styles.sectionTitle}>
              Table Configuration
            </Typography>
            <Divider className={styles.divider} />
            <Grid container spacing={2}>
              {formData.table_sizes.map((table, index) => (
                <Grid item xs={12} sm={6} md={4} key={index}>
                  <Paper className={styles.tableConfigCard} elevation={1}>
                    <Box className={styles.tableConfigHeader}>
                      <Typography variant="subtitle1">
                        Table Size #{index + 1}
                      </Typography>
                      <IconButton
                        onClick={() => removeTableSize(index)}
                        className={styles.removeButton}
                        size="small"
                      >
                        <RemoveIcon />
                      </IconButton>
                    </Box>
                    <Box className={styles.tableConfigInputs}>
                      <TextField
                        label="Size (people)"
                        type="number"
                        value={table.size}
                        onChange={(e) => handleTableSizeChange(index, 'size', e.target.value)}
                        required
                        size="small"
                      />
                      <TextField
                        label="Quantity"
                        type="number"
                        value={table.count}
                        onChange={(e) => handleTableSizeChange(index, 'count', e.target.value)}
                        required
                        size="small"
                      />
                    </Box>
                  </Paper>
                </Grid>
              ))}
              <Grid item xs={12}>
                <Button
                  startIcon={<AddIcon />}
                  onClick={addTableSize}
                  className={styles.addTableButton}
                  variant="outlined"
                  color="primary"
                  size="medium"
                >
                  Add Table Size
                </Button>
              </Grid>
            </Grid>
          </Box>

          {/* Submit Button */}
          <Box className={styles.submitContainer}>
            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={saving}
              className={styles.saveButton}
              color="error"
              fullWidth
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </Box>
        </form>
      </Paper>
    </Container>
  );
} 