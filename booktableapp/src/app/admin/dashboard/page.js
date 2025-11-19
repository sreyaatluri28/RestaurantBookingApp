'use client';

import { useState } from 'react';
import { FiBarChart2, FiCoffee } from 'react-icons/fi';
import AnalyticsSection from './AnalyticsSection';
import RestaurantList from './RestaurantList';

const TABS = {
  ANALYTICS: 'analytics',
  RESTAURANTS: 'restaurants'
};

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState(TABS.ANALYTICS);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Tabs */}
      <div className="border-b border-gray-200 bg-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto">
          <nav className="flex justify-center">
            <button
              onClick={() => setActiveTab(TABS.ANALYTICS)}
              className={`
                flex-1 inline-flex justify-center items-center gap-2 py-4 px-6 border-b-2 font-medium text-sm
                ${activeTab === TABS.ANALYTICS
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }
              `}
            >
              <FiBarChart2 className="text-lg" />
              Analytics
            </button>
            <button
              onClick={() => setActiveTab(TABS.RESTAURANTS)}
              className={`
                flex-1 inline-flex justify-center items-center gap-2 py-4 px-6 border-b-2 font-medium text-sm
                ${activeTab === TABS.RESTAURANTS
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }
              `}
            >
              <FiCoffee className="text-lg" />
              Restaurants
            </button>
          </nav>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow">
          {activeTab === TABS.ANALYTICS && <AnalyticsSection />}
          {activeTab === TABS.RESTAURANTS && <RestaurantList />}
        </div>
      </div>
    </div>
  );
} 