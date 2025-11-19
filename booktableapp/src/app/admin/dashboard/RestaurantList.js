'use client';

import { useState, useEffect } from 'react';
import { adminService } from '@/services/adminService';
import styles from './AdminDashboard.module.css';
import { toast } from 'react-toastify';
import RejectionModal from '@/components/RejectionModal';

const STATUS = {
  ALL: 'all',
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected'
};

const STATUS_OPTIONS = [
  { value: STATUS.ALL, label: 'All Restaurants' },
  { value: STATUS.PENDING, label: 'Pending Approval' },
  { value: STATUS.APPROVED, label: 'Approved' },
  { value: STATUS.REJECTED, label: 'Rejected' }
];

export default function RestaurantList() {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedStatus, setSelectedStatus] = useState(STATUS.ALL);
  const [pagination, setPagination] = useState({
    current_page: 1,
    total_pages: 0,
    page_size: 30,
    count: 0
  });
  const [showRejectionModal, setShowRejectionModal] = useState(false);
  const [restaurantToReject, setRestaurantToReject] = useState(null);

  useEffect(() => {
    fetchRestaurants(pagination.current_page);
  }, [selectedStatus]);

  const fetchRestaurants = async (page) => {
    setLoading(true);
    try {
      const response = await adminService.getRestaurants({ 
        page,
        pageSize: pagination.page_size,
        approval_status: selectedStatus === STATUS.ALL ? undefined : selectedStatus
      });

      if (response.success) {
        setRestaurants(response.data);
        setPagination(response.pagination);
      } else {
        setError(response.error || 'Failed to fetch restaurants');
      }
    } catch (error) {
      setError('An error occurred while fetching restaurants');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = (event) => {
    setSelectedStatus(event.target.value);
    setPagination(prev => ({ ...prev, current_page: 1, page_size:30 }));
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.total_pages) {
      fetchRestaurants(newPage);
    }
  };

  const handleApprove = async (restaurantId) => {
    try {
      const response = await adminService.approveRestaurant(restaurantId);
      if (response.success) {
        toast.success('Restaurant approved successfully');
        fetchRestaurants(pagination.current_page);
      } else {
        toast.error(response.error || 'Failed to approve restaurant');
      }
    } catch (error) {
      toast.error('An error occurred while approving the restaurant');
      console.error('Approval error:', error);
    }
  };

  const handleDelete = async (restaurantId) => {
    if (!restaurantId) {
      toast.error('Restaurant ID is missing');
      return;
    }

    if (!window.confirm('Are you sure you want to delete this restaurant?')) {
      return;
    }

    try {
      const response = await adminService.deleteRestaurant(restaurantId);
      if (response.success) {
        toast.success('Restaurant deleted successfully');
        fetchRestaurants(pagination.current_page);
      } else {
        toast.error(response.error || 'Failed to delete restaurant');
      }
    } catch (error) {
      toast.error('An error occurred while deleting the restaurant');
      console.error('Deletion error:', error);
    }
  };

  const handleReject = async (restaurant) => {
    setRestaurantToReject(restaurant);
    setShowRejectionModal(true);
  };

  const handleRejectConfirm = async (rejectionNote) => {
    if (!rejectionNote.trim()) {
      setError('Please provide a rejection reason');
      return;
    }

    try {
      const response = await adminService.rejectRestaurant(restaurantToReject.id, rejectionNote);
      if (response.success) {
        toast.success('Restaurant rejected successfully');
        fetchRestaurants(pagination.current_page);
        setShowRejectionModal(false);
        setRestaurantToReject(null);
      } else {
        toast.error(response.error || 'Failed to reject restaurant');
      }
    } catch (error) {
      toast.error('An error occurred while rejecting the restaurant');
      console.error('Rejection error:', error);
    }
  };

  const formatCategories = (categories) => {
    if (!categories) return [];
    if (Array.isArray(categories)) return categories.map(cat => cat.trim());
    return categories.split(',').map(cat => cat.trim());
  };

  const getGoogleMapsUrl = (latitude, longitude) => {
    return `https://www.google.com/maps?q=${latitude},${longitude}`;
  };

  const getStatusBadgeClass = (status) => {
    switch (status?.toLowerCase()) {
      case STATUS.APPROVED:
        return styles.approved;
      case STATUS.REJECTED:
        return styles.rejected;
      case STATUS.PENDING:
      default:
        return styles.pending;
    }
  };

  const getStatusDisplay = (status) => {
    switch (status?.toLowerCase()) {
      case STATUS.APPROVED:
        return 'Approved';
      case STATUS.REJECTED:
        return 'Rejected';
      case STATUS.PENDING:
      default:
        return 'Pending';
    }
  };

  return (
    <div className={styles.restaurantsList}>
      <div className={styles.header}>
        <h2>Restaurant Management</h2>
        <div className={styles.filters}>
          <div className={styles.filterGroup}>
            <label htmlFor="status-filter">Filter by Status:</label>
            <select
              id="status-filter"
              className={styles.filterSelect}
              value={selectedStatus}
              onChange={handleStatusChange}
            >
              {STATUS_OPTIONS.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className={styles.tableContainer}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.nameColumn}>Name</th>
              <th className={styles.ratingColumn}>Rating</th>
              <th className={styles.reviewsColumn}>Reviews</th>
              <th className={styles.categoriesColumn}>Categories</th>
              <th className={styles.locationColumn}>Location</th>
              <th className={styles.statusColumn}>Status</th>
              <th className={styles.actionsColumn}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: pagination.page_size }).map((_, index) => (
                <tr key={`skeleton-${index}`} className={styles.skeletonRow}>
                  <td className={styles.nameColumn}><div className={styles.skeleton}></div></td>
                  <td className={styles.ratingColumn}><div className={styles.skeleton}></div></td>
                  <td className={styles.reviewsColumn}><div className={styles.skeleton}></div></td>
                  <td className={styles.categoriesColumn}><div className={styles.skeleton}></div></td>
                  <td className={styles.locationColumn}><div className={styles.skeleton}></div></td>
                  <td className={styles.statusColumn}><div className={styles.skeleton}></div></td>
                  <td className={styles.actionsColumn}>
                    <div className={styles.actions}>
                      <div className={`${styles.skeleton} ${styles.skeletonButton}`}></div>
                      <div className={`${styles.skeleton} ${styles.skeletonButton}`}></div>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              restaurants.map((restaurant) => (
                <tr key={restaurant._id}>
                  <td className={styles.nameColumn}>{restaurant.name}</td>
                  <td className={styles.ratingColumn}>
                    <div className={styles.ratingContainer}>
                      <span className={styles.rating}>{restaurant.rating?.toFixed(1) || 'N/A'}</span>
                      <div className={styles.stars}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <span
                            key={star}
                            className={`${styles.star} ${
                              star <= Math.round(restaurant.rating || 0) ? styles.filled : ''
                            }`}
                          >
                            ★
                          </span>
                        ))}
                      </div>
                    </div>
                  </td>
                  <td className={styles.reviewsColumn}>
                    <span className={styles.reviewCount}>{restaurant.review_count || 0}</span>
                  </td>
                  <td className={styles.categoriesColumn}>
                    <div className={styles.categories}>
                      {formatCategories(restaurant.categories).map((category, index) => (
                        <span key={index} className={styles.category}>
                          {category}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className={styles.locationColumn}>
                    <div className={styles.locationInfo}>
                      <div className={styles.address}>{restaurant.address}</div>
                      {restaurant.latitude && restaurant.longitude && (
                        <a
                          href={getGoogleMapsUrl(restaurant.latitude, restaurant.longitude)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.mapLink}
                        >
                          View on Map
                        </a>
                      )}
                    </div>
                  </td>
                  <td className={styles.statusColumn}>
                    <div className={styles.statusContainer}>
                      <span className={`${styles.status} ${getStatusBadgeClass(restaurant.approval_status)}`}>
                        {getStatusDisplay(restaurant.approval_status)}
                      </span>
                      {restaurant.approval_status?.toLowerCase() === STATUS.PENDING && (
                        <div className={styles.statusActions}>
                          <button
                            onClick={() => handleApprove(restaurant.id)}
                            className={styles.approveButton}
                            data-tooltip="Approve Restaurant"
                            aria-label="Approve Restaurant"
                          >
                            ✓
                          </button>
                          <button
                            onClick={() => handleReject(restaurant)}
                            className={styles.rejectButton}
                            data-tooltip="Reject Restaurant"
                            aria-label="Reject Restaurant"
                          >
                            ✕
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                  <td className={styles.actionsColumn}>
                    <div className={styles.actions}>
                      <button
                        onClick={() => handleDelete(restaurant.id)}
                        className={styles.deleteButton}
                        data-tooltip="Delete Restaurant"
                        aria-label="Delete Restaurant"
                      >
                        <svg 
                          width="20" 
                          height="20" 
                          viewBox="0 0 24 24" 
                          fill="none" 
                          stroke="currentColor" 
                          strokeWidth="2" 
                          strokeLinecap="round" 
                          strokeLinejoin="round"
                        >
                          <path d="M3 6h18"></path>
                          <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                          <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className={styles.pagination}>
        <button
          className={styles.pageButton}
          onClick={() => handlePageChange(pagination.current_page - 1)}
          disabled={pagination.current_page === 1 || loading}
        >
          Previous
        </button>
        
        <span className={styles.pageInfo}>
          Page {pagination.current_page} of {pagination.total_pages}
        </span>
        
        <button
          className={styles.pageButton}
          onClick={() => handlePageChange(pagination.current_page + 1)}
          disabled={pagination.current_page === pagination.total_pages || loading}
        >
          Next
        </button>
      </div>

      <RejectionModal
        isOpen={showRejectionModal}
        onClose={() => {
          setShowRejectionModal(false);
          setRestaurantToReject(null);
        }}
        restaurantName={restaurantToReject?.name}
        onConfirm={handleRejectConfirm}
        error={error}
      />
    </div>
  );
} 