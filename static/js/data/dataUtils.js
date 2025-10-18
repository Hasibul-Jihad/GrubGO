// Data utilities for fetching data from API endpoints

// Global data variables (will be populated from API)
window.citiesData = null;
window.restaurantsData = [];
window.dealsData = [];

// API base URL
const API_BASE = '/api';

// Fetch cities data from API
async function fetchCitiesData() {
    try {
        const response = await fetch(`${API_BASE}/cities`);
        if (!response.ok) throw new Error('Failed to fetch cities data');
        window.citiesData = await response.json();
        return window.citiesData;
    } catch (error) {
        console.error('Error fetching cities data:', error);
        // Fallback to empty data structure
        window.citiesData = { popularCities: [], divisions: {} };
        return window.citiesData;
    }
}

// Fetch restaurants data from API
async function fetchRestaurantsData() {
    try {
        const response = await fetch(`${API_BASE}/restaurants`);
        if (!response.ok) throw new Error('Failed to fetch restaurants data');
        window.restaurantsData = await response.json();
        return window.restaurantsData;
    } catch (error) {
        console.error('Error fetching restaurants data:', error);
        window.restaurantsData = [];
        return window.restaurantsData;
    }
}

// Fetch deals data from API
async function fetchDealsData() {
    try {
        const response = await fetch(`${API_BASE}/deals`);
        if (!response.ok) throw new Error('Failed to fetch deals data');
        window.dealsData = await response.json();
        return window.dealsData;
    } catch (error) {
        console.error('Error fetching deals data:', error);
        window.dealsData = [];
        return window.dealsData;
    }
}

// Initialize all data (call this on page load)
async function initializeData() {
    try {
        await Promise.all([
            fetchCitiesData(),
            fetchRestaurantsData(),
            fetchDealsData()
        ]);
        console.log('✅ All data loaded successfully');
        
        // Dispatch custom event to notify other scripts that data is ready
        window.dispatchEvent(new CustomEvent('dataLoaded'));
    } catch (error) {
        console.error('Error initializing data:', error);
    }
}

// Helper function to wait for data to be loaded
function waitForData() {
    return new Promise((resolve) => {
        if (window.citiesData && window.restaurantsData && window.dealsData) {
            resolve();
        } else {
            window.addEventListener('dataLoaded', resolve, { once: true });
        }
    });
}

// Check if OAuthConfig is available (from config.js)
if (typeof OAuthConfig === 'undefined') {
    console.error('OAuth config not loaded! Make sure config.js is included.');
    window.OAuthConfig = {
        GOOGLE_CLIENT_ID: '',
        FACEBOOK_CLIENT_ID: '',
        REDIRECT_URI: window.location.origin + window.location.pathname
    };
}

// Check if ORDER_STATUSES is available (from config.js)
if (typeof ORDER_STATUSES === 'undefined') {
    console.error('Order statuses not loaded! Make sure config.js is included.');
    window.ORDER_STATUSES = {};
}

// Check if APP_CONFIG is available (from config.js)
if (typeof APP_CONFIG === 'undefined') {
    console.error('App config not loaded! Make sure config.js is included.');
    window.APP_CONFIG = {
        DELIVERY_FEE: 60,
        ORDER_TIMEOUT: 45,
        TOAST_DURATION: 3000,
        ANIMATION_DURATION: 300,
        ORDER_ID_LENGTH: 6
    };
}

// Data validation functions
function validateRestaurantData() {
    if (!Array.isArray(restaurantsData) || restaurantsData.length === 0) {
        console.warn('Restaurant data appears to be empty or invalid');
        return false;
    }
    return true;
}

function validateDealsData() {
    if (!Array.isArray(dealsData) || dealsData.length === 0) {
        console.warn('Deals data appears to be empty or invalid');
        return false;
    }
    return true;
}

function validateCitiesData() {
    if (!citiesData || !Array.isArray(citiesData.popularCities) || !citiesData.divisions) {
        console.warn('Cities data appears to be empty or invalid');
        return false;
    }
    return true;
}

// Data utility functions for backwards compatibility
const DataUtils = {
    getTotalActiveCitiesCount: function() {
        if (!citiesData || typeof citiesData.totalActiveCities === 'undefined') {
            console.warn('Total active cities count not available');
            return 0;
        }
        return citiesData.totalActiveCities;
    }
};

// Make DataUtils available globally
window.DataUtils = DataUtils;

// Export functions for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        fetchCitiesData,
        fetchRestaurantsData,
        fetchDealsData,
        initializeData,
        waitForData,
        validateRestaurantData,
        validateDealsData,
        validateCitiesData
    };
}
