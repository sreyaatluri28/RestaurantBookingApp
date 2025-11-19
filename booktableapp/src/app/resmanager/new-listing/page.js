'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './NewListing.module.css';
import LocationPicker from '@/components/LocationPicker';
import { fetchWithAuth } from '@/lib/auth';
import { toast } from 'react-toastify';
import { Info as InfoIcon } from '@mui/icons-material';

const initialFormData = {
  name: '',
  address: '',
  city: '',
  state: '',
  zip_code: '',
  phone: '',
  categories: '',
  price: '$$',
  latitude: '37.7749',
  longitude: '-122.4194',
  tables: [
    { id: 1, capacity: 2, quantity: 0, description: '2-seater table' },
    { id: 2, capacity: 4, quantity: 0, description: '4-seater table' },
    { id: 3, capacity: 6, quantity: 0, description: '6-seater table' },
    { id: 4, capacity: 8, quantity: 0, description: '8-seater table' }
  ],
  openingHours: {
    monday: { open: '09:00', close: '22:00' },
    tuesday: { open: '09:00', close: '22:00' },
    wednesday: { open: '09:00', close: '22:00' },
    thursday: { open: '09:00', close: '22:00' },
    friday: { open: '09:00', close: '23:00' },
    saturday: { open: '10:00', close: '23:00' },
    sunday: { open: '10:00', close: '22:00' }
  }
};

export default function NewListing() {
  const router = useRouter();
  const [formData, setFormData] = useState({...initialFormData});
  const [loading, setLoading] = useState(false);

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
      openingHours: {
        ...prev.openingHours,
        [day]: {
          ...prev.openingHours[day],
          [field]: value
        }
      }
    }));
  };

  const handleLocationSelect = ({ lat, lng, city, state, zipCode }) => {
    setFormData(prev => ({
      ...prev,
      latitude: lat.toString(),
      longitude: lng.toString(),
      city: city || '',
      state: state || '',
      zip_code: zipCode || ''
    }));
  };

  const handleTableChange = (index, value) => {
    setFormData(prev => {
      const newTables = [...prev.tables];
      newTables[index] = { ...newTables[index], quantity: parseInt(value) || 0 };
      return { ...prev, tables: newTables };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Format categories as array
      const categories = formData.categories
        .split(',')
        .map(cat => cat.trim())
        .filter(cat => cat.length > 0);

      // Format hours data
      const formattedHours = {};
      Object.entries(formData.openingHours).forEach(([day, hours]) => {
        if (hours.open && hours.close) {
          formattedHours[day] = `${hours.open}-${hours.close}`;
        }
      });

      // Format tables data
      const formattedTables = formData.tables
        .filter(table => table.quantity > 0)
        .map(table => ({
          capacity: parseInt(table.capacity),
          description: `${table.capacity}-seater table`,
          quantity: table.quantity
        }));

      // Create FormData object
      const formDataToSend = new FormData();

      // Append all text fields
      formDataToSend.append('name', formData.name);
      formDataToSend.append('address', formData.address);
      formDataToSend.append('city', formData.city);
      formDataToSend.append('state', formData.state);
      formDataToSend.append('zip_code', formData.zip_code);
      formDataToSend.append('phone', formData.phone || '');
      formDataToSend.append('price', formData.price);
      formDataToSend.append('latitude', formData.latitude.toString());
      formDataToSend.append('longitude', formData.longitude.toString());

      // Append JSON fields as strings
      formDataToSend.append('categories', JSON.stringify(categories));
      formDataToSend.append('hours', JSON.stringify(formattedHours));
      formDataToSend.append('tables', JSON.stringify(formattedTables));

      const response = await fetchWithAuth(`${process.env.NEXT_PUBLIC_API_URL}/restaurants/create/`, {
        method: 'POST',
        body: formDataToSend
      });

      const data = await response.json();

      if (response.ok) {
        toast.success('Restaurant created successfully');
        router.push('/resmanager/listings');
      } else {
        toast.error(data.message || 'Failed to create restaurant');
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error(error.message || 'Failed to create restaurant');
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.formWrapper}>
        <h1 className={styles.title}>Add New Restaurant</h1>
        <form onSubmit={handleSubmit} className={styles.form}>
          {/* Basic Information Section */}
          <div className={styles.formSection}>
            <div className={styles.sectionHeader}>
              <h3>Basic Information</h3>
              <p>Tell us about your restaurant</p>
            </div>
            <div className={styles.formGrid}>
              <div className={styles.formGroup}>
                <label>Restaurant Name*</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                  placeholder="Enter restaurant name"
                />
              </div>
              <div className={styles.formGroup}>
                <label>Phone Number*</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  required
                  placeholder="Enter phone number"
                />
              </div>
              <div className={styles.formGroup}>
                <label>Price Range*</label>
                <select
                  name="price"
                  value={formData.price}
                  onChange={handleInputChange}
                  required
                >
                  <option value="$">$ (Under $10)</option>
                  <option value="$$">$$ ($11-$30)</option>
                  <option value="$$$">$$$ ($31-$60)</option>
                  <option value="$$$$">$$$$ (Above $60)</option>
                </select>
              </div>
              <div className={styles.formGroup}>
                <label>Categories*</label>
                <input
                  type="text"
                  name="categories"
                  value={formData.categories}
                  onChange={handleInputChange}
                  placeholder="e.g., Italian, Pizza, Pasta, Wine Bar"
                  required
                />
                <p className={styles.inputHint}>Enter categories separated by commas</p>
              </div>
            </div>
          </div>

          {/* Location Section */}
          <div className={styles.formSection}>
            <div className={styles.sectionHeader}>
              <h3>Location</h3>
              <p>Enter your restaurant&apos;s address and select location on map</p>
            </div>
            <div className={styles.mapContainer}>
              <LocationPicker
                lat={parseFloat(formData.latitude)}
                lng={parseFloat(formData.longitude)}
                onLocationSelect={handleLocationSelect}
              />
            </div>
            <div className={styles.formGrid}>
              <div className={styles.formGroup}>
                <label>Street Address*</label>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  required
                  placeholder="Enter street address"
                />
              </div>
              <div className={styles.formGroup}>
                <label>City*</label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  required
                  placeholder="Enter city"
                  readOnly
                />
              </div>
              <div className={styles.formGroup}>
                <label>State*</label>
                <input
                  type="text"
                  name="state"
                  value={formData.state}
                  onChange={handleInputChange}
                  required
                  placeholder="Enter state"
                  readOnly
                />
              </div>
              <div className={styles.formGroup}>
                <label>ZIP Code*</label>
                <input
                  type="text"
                  name="zip_code"
                  value={formData.zip_code}
                  onChange={handleInputChange}
                  required
                  placeholder="Enter ZIP code"
                  readOnly
                />
              </div>
            </div>
          </div>

          {/* Operating Hours Section */}
          <div className={styles.formSection}>
            <div className={styles.sectionHeader}>
              <h3>Operating Hours</h3>
              <p>When is your restaurant open?</p>
            </div>
            <div className={styles.hoursContainer}>
              {Object.entries(formData.openingHours).map(([day, hours]) => (
                <div key={`hours-${day}`} className={styles.hoursGroup}>
                  <label>{day.charAt(0).toUpperCase() + day.slice(1)}</label>
                  <div className={styles.timeInputs}>
                    <input
                      type="time"
                      value={hours.open}
                      onChange={(e) => handleHoursChange(day, 'open', e.target.value)}
                    />
                    <span>to</span>
                    <input
                      type="time"
                      value={hours.close}
                      onChange={(e) => handleHoursChange(day, 'close', e.target.value)}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Table Configuration Section */}
          <div className={styles.formSection}>
            <div className={styles.sectionHeader}>
              <h3>Table Configuration</h3>
              <p>Specify the number of tables by seating capacity</p>
            </div>
            <div className={styles.formGrid}>
              {Array.isArray(formData.tables) && formData.tables.map((table) => (
                <div key={`table-${table.id}`} className={styles.formGroup}>
                  <label>{`${table.capacity}-Seater Table`}</label>
                  <input
                    type="number"
                    value={table.quantity}
                    onChange={(e) => handleTableChange(table.id - 1, e.target.value)}
                    min="0"
                    placeholder="Enter quantity"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Submit Button */}
          <div className={styles.submitContainer}>
            <button 
              type="submit" 
              className={styles.submitButton}
              disabled={loading}
            >
              {loading ? 'Creating...' : 'Create Restaurant'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
} 