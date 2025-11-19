'use client';

import { useState, useEffect } from 'react';
import { adminService } from '@/services/adminService';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import styles from './AdminDashboard.module.css';

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

// Chart.js default options
ChartJS.defaults.color = '#4a5568';
ChartJS.defaults.font.family = 'system-ui, -apple-system, sans-serif';

export default function AnalyticsSection() {
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const response = await adminService.getRestaurantAnalytics();
      if (response.success) {
        setAnalyticsData(response.data);
      } else {
        setError(response.error || 'Failed to fetch analytics data');
      }
    } catch (error) {
      setError('An error occurred while fetching analytics data');
    } finally {
      setLoading(false);
    }
  };

  // Prepare empty data for loading state
  const emptyChartData = {
    labels: ['Loading...'],
    datasets: [{
      data: [0],
      backgroundColor: 'rgba(226, 232, 240, 0.6)',
      borderColor: 'rgba(226, 232, 240, 1)',
      borderWidth: 1,
    }]
  };

  const renderOverviewCards = () => {
    const cards = [
      { title: 'Total Registered Restaurants', value: analyticsData?.overview?.total_restaurants || 0 },
      { title: 'Currently Active Restaurants', value: analyticsData?.overview?.active_restaurants || 0 },
      { title: 'Customer Reviews Submitted', value: analyticsData?.overview?.total_reviews || 0 },
      { title: 'Overall Customer Rating', value: analyticsData?.overview?.average_rating?.toFixed(2) || '0.00' }
    ];

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {cards.map((card, index) => (
          <div key={index} className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <h3 className="text-xs font-medium text-gray-500">{card.title}</h3>
            {loading ? (
              <div className="animate-pulse h-6 bg-gray-200 rounded w-20 mt-1"></div>
            ) : (
              <p className="text-xl font-semibold text-gray-900 mt-1">{card.value}</p>
            )}
          </div>
        ))}
      </div>
    );
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          font: { size: 12, weight: '500' },
          padding: 20,
          color: '#4a5568'
        }
      },
      title: { display: false },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        titleFont: { size: 13, weight: '600' },
        bodyFont: { size: 12 },
        padding: 12,
        cornerRadius: 6
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: 'rgba(0, 0, 0, 0.05)' },
        ticks: {
          font: { size: 11 },
          color: '#4a5568'
        }
      },
      x: {
        grid: { display: false },
        ticks: {
          font: { size: 11 },
          color: '#4a5568',
          maxRotation: 45,
          minRotation: 45
        }
      }
    }
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          font: { size: 12, weight: '500' },
          padding: 20,
          color: '#4a5568'
        }
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        titleFont: { size: 13, weight: '600' },
        bodyFont: { size: 12 },
        padding: 12,
        cornerRadius: 6
      }
    }
  };

  // Prepare chart data
  const topRatedData = loading ? emptyChartData : {
    labels: analyticsData?.restaurant_performance?.top_rated?.map(r => r.name) || [],
    datasets: [{
      label: 'Average Rating',
      data: analyticsData?.restaurant_performance?.top_rated?.map(r => r.avg_rating) || [],
      backgroundColor: 'rgba(56, 178, 172, 0.6)',
      borderColor: 'rgba(56, 178, 172, 1)',
      borderWidth: 1,
    }]
  };

  const topBookedData = loading ? emptyChartData : {
    labels: analyticsData?.restaurant_performance?.top_booked?.map(r => r.name) || [],
    datasets: [{
      label: 'Total Bookings',
      data: analyticsData?.restaurant_performance?.top_booked?.map(r => r.total_bookings) || [],
      backgroundColor: 'rgba(129, 140, 248, 0.6)',
      borderColor: 'rgba(129, 140, 248, 1)',
      borderWidth: 1,
    }]
  };

  const overviewData = loading ? emptyChartData : {
    labels: ['Registered Restaurants', 'Active Establishments', 'Customer Reviews'],
    datasets: [{
      data: [
        analyticsData?.overview?.total_restaurants || 0,
        analyticsData?.overview?.active_restaurants || 0,
        analyticsData?.overview?.total_reviews || 0,
      ],
      backgroundColor: [
        'rgba(245, 101, 101, 0.6)',
        'rgba(56, 178, 172, 0.6)',
        'rgba(246, 173, 85, 0.6)',
      ],
      borderColor: [
        'rgba(245, 101, 101, 1)',
        'rgba(56, 178, 172, 1)',
        'rgba(246, 173, 85, 1)',
      ],
      borderWidth: 1,
    }]
  };

  if (error) {
    return (
      <div className="p-8 text-center">
        <div className="text-red-500 font-medium">{error}</div>
      </div>
    );
  }

  return (
    <div className="p-4">
      {/* Overview Cards */}
      {renderOverviewCards()}

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        {/* Top Rated Restaurants */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Highest Rated Establishments</h3>
          <div className="h-[300px] relative">
            {loading && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-50 bg-opacity-50">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
              </div>
            )}
            <Bar data={topRatedData} options={chartOptions} />
          </div>
        </div>

        {/* Most Booked Restaurants */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Most Popular Restaurants by Bookings</h3>
          <div className="h-[300px] relative">
            {loading && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-50 bg-opacity-50">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
              </div>
            )}
            <Bar data={topBookedData} options={chartOptions} />
          </div>
        </div>

        {/* Overview Distribution */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Platform Statistics Distribution</h3>
          <div className="h-[300px] relative">
            {loading && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-50 bg-opacity-50">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
              </div>
            )}
            <Doughnut data={overviewData} options={doughnutOptions} />
          </div>
        </div>
      </div>
    </div>
  );
} 