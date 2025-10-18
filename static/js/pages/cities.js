// --- Cities Page Specific Logic ---

// Cities data - moved to separate file: static/js/data/cities.js
// The citiesData object is now loaded from the external file

// Current filters for cities page

// static/js/data/cities.js
// This file is responsible for holding the raw data for cities

const citiesData = {
    popularCities: [
        {
            name: "Dhaka",
            slug: "dhaka",
            restaurants: 150,
            isActive: true,
            image: "https://i.ibb.co/dv1s9Jf/fa251d53-829a-46ed-828a-306ac47da4d9-png.webp", // Example: Dhaka image
            division: "Dhaka"
        },
        {
            name: "Chittagong",
            slug: "chittagong",
            restaurants: 80,
            isActive: true,
            image: "https://i.ibb.co/0y70Vv0M/Sunset-at-Patenga-beach.jpg", // Example: Chittagong image
            division: "Chittagong"
        },
        {
            name: "Sylhet",
            slug: "sylhet",
            restaurants: 40,
            isActive: true,
            image: "https://i.ibb.co/gbqSpN5N/Tanguar-Haor-6-1024x683.jpg", // Example: Sylhet image
            division: "Sylhet"
        },
        {
            name: "Khulna",
            slug: "khulna",
            restaurants: 60,
            isActive: false, // Example: Coming soon
            image: "https://i.ibb.co/jvvtpz2C/1200px-Rupsha-bridge.jpg", // Example: Khulna image
            division: "Khulna"
        },
        {
            name: "Rajshahi", // New popular city
            slug: "rajshahi",
            restaurants: 70,
            isActive: true,
            image: "https://i.ibb.co/TxhYzvHn/Rajshahi-Development-5-f6819dd6ea94084fd01a011dac7ca45d.webp", // Example: Rajshahi image
            division: "Rajshahi"
        },
        {
            name: "Barishal", // New popular city
            slug: "barishal",
            restaurants: 30,
            isActive: false,
            image: "https://i.ibb.co/kgwGGkbw/Floating-Markets-in-Barisal.jpg", // Example: Barishal image
            division: "Barishal"
        },
        {
            name: "Mymensingh", // New popular city
            slug: "mymensingh",
            restaurants: 25,
            isActive: true,
            image: "https://i.ibb.co/8DF6XB3d/image.jpg", // Example: Mymensingh image
            division: "Mymensingh"
        },
        {
            name: "Rangpur", // New popular city
            slug: "rangpur",
            restaurants: 35,
            isActive: false,
            image: "https://i.ibb.co/rDdnzS7/Web-12-1.png", // Example: Rangpur image
            division: "Rangpur"
        }
        // Add more popular cities here if needed
    ],
    divisions: {
        "dhaka": {
            name: "Dhaka Division",
            icon: "fas fa-building",
            cities: [
                {
                    name: "Dhaka",
                    restaurants: 150,
                    isActive: true,
                    slug: "dhaka"
                },
                {
                    name: "Gazipur",
                    restaurants: 20,
                    isActive: false,
                    slug: "gazipur"
                },
                {
                    name: "Narayanganj",
                    restaurants: 35,
                    isActive: true,
                    slug: "narayanganj"
                },
                {
                    name: "Tangail",
                    restaurants: 10,
                    isActive: false,
                    slug: "tangail"
                },
                // Add more cities for Dhaka division
            ]
        },
        "chittagong": {
            name: "Chittagong Division",
            icon: "fas fa-mountain",
            cities: [
                {
                    name: "Chittagong",
                    restaurants: 80,
                    isActive: true,
                    slug: "chittagong"
                },
                {
                    name: "Cox's Bazar",
                    restaurants: 15,
                    isActive: false,
                    slug: "coxs-bazar"
                },
                {
                    name: "Comilla",
                    restaurants: 25,
                    isActive: true,
                    slug: "comilla"
                },
                // Add more cities for Chittagong division
            ]
        },
        "sylhet": {
            name: "Sylhet Division",
            icon: "fas fa-leaf",
            cities: [
                {
                    name: "Sylhet",
                    restaurants: 40,
                    isActive: true,
                    slug: "sylhet"
                },
                {
                    name: "Moulvibazar",
                    restaurants: 8,
                    isActive: false,
                    slug: "moulvibazar"
                },
                // Add more cities for Sylhet division
            ]
        },
        "khulna": {
            name: "Khulna Division",
            icon: "fas fa-water",
            cities: [
                {
                    name: "Khulna",
                    restaurants: 60,
                    isActive: false,
                    slug: "khulna"
                },
                {
                    name: "Jessore",
                    restaurants: 18,
                    isActive: true,
                    slug: "jessore"
                },
                // Add more cities for Khulna division
            ]
        },
        "rajshahi": { // New Division
            name: "Rajshahi Division",
            icon: "fas fa-tractor", // Example icon
            cities: [
                {
                    name: "Rajshahi",
                    restaurants: 70,
                    isActive: true,
                    slug: "rajshahi"
                },
                {
                    name: "Bogra",
                    restaurants: 12,
                    isActive: false,
                    slug: "bogra"
                },
                // Add more cities for Rajshahi division
            ]
        },
        "barishal": { // New Division
            name: "Barishal Division",
            icon: "fas fa-ship", // Example icon
            cities: [
                {
                    name: "Barishal",
                    restaurants: 30,
                    isActive: false,
                    slug: "barishal"
                },
                {
                    name: "Patuakhali",
                    restaurants: 5,
                    isActive: false,
                    slug: "patuakhali"
                },
                // Add more cities for Barishal division
            ]
        },
        "rangpur": { // New Division
            name: "Rangpur Division",
            icon: "fas fa-cloud-sun", // Example icon
            cities: [
                {
                    name: "Rangpur",
                    restaurants: 35,
                    isActive: false,
                    slug: "rangpur"
                },
                {
                    name: "Dinajpur",
                    restaurants: 7,
                    isActive: false,
                    slug: "dinajpur"
                },
                // Add more cities for Rangpur division
            ]
        },
        "mymensingh": { // New Division
            name: "Mymensingh Division",
            icon: "fas fa-tree", // Example icon
            cities: [
                {
                    name: "Mymensingh",
                    restaurants: 25,
                    isActive: true,
                    slug: "mymensingh"
                },
                {
                    name: "Jamalpur",
                    restaurants: 4,
                    isActive: false,
                    slug: "jamalpur"
                },
                // Add more cities for Mymensingh division
            ]
        }
        // Add more divisions as needed
    }
};



let currentCityFilters = {
    search: ''
};

// Mini toast function (simplified version for cities page)
function showMiniToast(message) {
    // Try to use the global showMiniToast if available, otherwise create a simple fallback
    if (typeof window.showMiniToast === 'function') {
        window.showMiniToast(message);
        return;
    }
    
    // Simple fallback toast
    const toast = document.createElement('div');
    toast.className = 'fixed top-4 right-4 bg-blue-500 text-white px-4 py-2 rounded-lg shadow-lg z-50 transition-all duration-300';
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 300);
    }, 3000);
}

/**
 * Initializes the Cities page functionality.
 */
async function initCitiesPage() {
    console.log("Initializing Cities Page.");
    
    // Wait for data to be loaded
    await waitForData();
    
    displayPopularCities();
    displayDivisions();
    setupCitySearch();
    setupRequestService();
    updateTotalCitiesCount(); // Call this to update the stats card
    console.log("Cities page setup complete.");
}

/**
 * Displays popular cities on the cities page.
 */
function displayPopularCities() {
    const container = document.getElementById('popular-cities');
    if (!container) return;

    container.innerHTML = ''; // Clear previous content
    citiesData.popularCities.forEach(city => {
        const card = createCityCard(city);
        container.appendChild(card);
    });
}

/**
 * Creates an HTML card for a city.
 * @param {object} city - The city data object.
 * @returns {HTMLElement} The city card element.
 */
function createCityCard(city) {
    const card = document.createElement('div');
    card.className = 'city-card';
    card.innerHTML = `
        <div class="city-image-container">
            <img src="${city.image}" alt="${city.name}" class="w-full h-full object-cover">
            ${city.isActive 
                ? '<div class="active-badge">ACTIVE</div>' 
                : '<div class="coming-soon">COMING SOON</div>'}
            <div class="absolute bottom-0 left-0 w-full p-4 text-white">
                <h4 class="font-bold text-lg mb-1">${city.name}</h4>
                <p class="text-sm opacity-90">${city.restaurants} restaurants</p>
            </div>
        </div>
    `;
    card.addEventListener('click', () => {
        if (city.isActive) {
            window.location.href = `restaurants.html?location=${encodeURIComponent(city.name)}`;
        } else {
            showMiniToast(`We're coming to ${city.name} soon! Request service to get notified.`);
        }
    });
    return card;
}

/**
 * Displays cities categorized by divisions.
 */
function displayDivisions() {
    const container = document.getElementById('divisions-container');
    if (!container) return;

    container.innerHTML = ''; // Clear previous content
    Object.values(citiesData.divisions).forEach(division => {
        const divisionElement = createDivisionElement(division);
        container.appendChild(divisionElement);
    });
}

/**
 * Creates an HTML element for a division.
 * @param {object} division - The division data object.
 * @returns {HTMLElement} The division element.
 */
function createDivisionElement(division) {
    const element = document.createElement('div');
    element.className = 'division-section';
    element.innerHTML = `
        <div class="division-header">
            <div class="division-icon">
                <i class="${division.icon}"></i>
            </div>
            <div>
                <h3 class="text-2xl font-bold text-white">${division.name}</h3>
                <p class="text-blue-200">Serving ${division.cities.filter(c => c.isActive).length} active cities in this division</p>
            </div>
        </div>
        <div class="city-list">
            ${division.cities.map(city => `
                <div class="city-item ${city.isActive ? 'active-city' : 'inactive-city'}" data-city="${city.name}">
                    <i class="fas fa-map-marker-alt"></i>
                    <div>
                        <div class="font-semibold text-white">${city.name}</div>
                        <div class="text-xs text-blue-200">${city.restaurants} restaurants ${city.isActive ? '• Active' : '• Coming Soon'}</div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
    element.querySelectorAll('.city-item').forEach(cityElement => {
        cityElement.addEventListener('click', () => {
            const cityName = cityElement.getAttribute('data-city');
            const divisionKey = Object.keys(citiesData.divisions).find(key => 
                citiesData.divisions[key].cities.some(c => c.name === cityName)
            );
            const cityData = citiesData.divisions[divisionKey].cities.find(c => c.name === cityName);

            if (cityData.isActive) {
                window.location.href = `restaurants.html?location=${encodeURIComponent(cityName)}`;
            } else {
                showMiniToast(`We're coming to ${cityName} soon! Request service to get notified.`);
            }
        });
    });
    return element;
}

/**
 * Sets up search functionality for cities.
 */
function setupCitySearch() {
    console.log("setupCitySearch called");
    const searchInput = document.getElementById('search-input');
    const searchResultsContainer = document.getElementById('search-results');
    const searchResultsGrid = document.getElementById('search-results-grid');
    const divisionsContainer = document.getElementById('divisions-container');
    const popularCitiesSection = document.querySelector('section:has(#popular-cities)') || 
                                 document.getElementById('popular-cities')?.closest('section');

    console.log("Search input element:", searchInput);
    console.log("Search input found:", !!searchInput);
    console.log("Popular cities section:", popularCitiesSection);

    let searchTimeout;

    if (searchInput) {
        console.log("Adding event listener to search input");
        
        // Handle focus - hide popular cities when user focuses on search
        searchInput.addEventListener('focus', () => {
            console.log("Search input focused - hiding popular cities");
            if (popularCitiesSection) {
                popularCitiesSection.style.display = 'none';
            }
        });

        // Handle blur - show popular cities when user leaves search (only if search is empty)
        searchInput.addEventListener('blur', () => {
            console.log("Search input blurred");
            // Small delay to allow for any pending searches to complete
            setTimeout(() => {
                if (searchInput.value.trim() === '') {
                    console.log("Search is empty - showing popular cities");
                    if (popularCitiesSection) {
                        popularCitiesSection.style.display = 'block';
                    }
                }
            }, 100);
        });

        searchInput.addEventListener('input', (e) => {
            console.log("Search input event triggered:", e.target.value);
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                const query = e.target.value.toLowerCase().trim();
                currentCityFilters.search = query;

                if (query === '') {
                    // Show divisions, hide search results, but keep popular cities hidden if focused
                    if (searchResultsContainer) searchResultsContainer.classList.add('hidden');
                    if (divisionsContainer) divisionsContainer.style.display = 'block';
                    // Only show popular cities if search input is not focused
                    if (popularCitiesSection && document.activeElement !== searchInput) {
                        popularCitiesSection.style.display = 'block';
                    }
                    return;
                }

                // Search through all cities
                const results = [];
                
                // Search popular cities
                citiesData.popularCities.forEach(city => {
                    if (city.name.toLowerCase().includes(query)) {
                        results.push({
                            ...city,
                            division: city.division
                        });
                    }
                });

                // Search division cities
                Object.entries(citiesData.divisions).forEach(([divisionKey, division]) => {
                    division.cities.forEach(city => {
                        if (city.name.toLowerCase().includes(query) && 
                            !results.some(r => r.name === city.name)) {
                            results.push({
                                ...city,
                                division: division.name,
                                image: citiesData.popularCities.find(pc => pc.name === city.name)?.image || 'https://via.placeholder.com/300x200?text=' + encodeURIComponent(city.name)
                            });
                        }
                    });
                });

                // Hide popular cities when showing search results
                if (popularCitiesSection) {
                    popularCitiesSection.style.display = 'none';
                }

                displayCitySearchResults(results);
            }, 300);
        });
    } else {
        console.error("Search input element not found!");
    }

    // Reset search functionality
    const resetSearchBtn = document.getElementById('reset-search');
    if (resetSearchBtn) {
        resetSearchBtn.addEventListener('click', () => {
            if (searchInput) searchInput.value = '';
            currentCityFilters.search = '';
            if (searchResultsContainer) searchResultsContainer.classList.add('hidden');
            if (divisionsContainer) divisionsContainer.style.display = 'block';
            if (popularCitiesSection) popularCitiesSection.style.display = 'block';
        });
    }
}

/**
 * Displays city search results.
 * @param {Array} results - Array of city objects matching the search.
 */
function displayCitySearchResults(results) {
    const searchResultsContainer = document.getElementById('search-results');
    const searchResultsGrid = document.getElementById('search-results-grid');
    const divisionsContainer = document.getElementById('divisions-container');

    searchResultsGrid.innerHTML = ''; // Clear previous results

    if (results.length === 0) {
        searchResultsGrid.innerHTML = `
            <div class="col-span-full text-center py-8">
                <i class="fas fa-search text-4xl text-blue-400 mb-4"></i>
                <h3 class="text-xl font-bold mb-2">No cities found</h3>
                <p class="text-blue-200">Try a different search term or request service for your city</p>
            </div>
        `;
    } else {
        results.forEach(city => {
            const card = createCitySearchResultCard(city);
            searchResultsGrid.appendChild(card);
        });
    }

    searchResultsContainer.classList.remove('hidden');
    divisionsContainer.style.display = 'none'; // Hide divisions when showing search results
}

/**
 * Creates a card for a city search result.
 * @param {object} city - The city data.
 * @returns {HTMLElement} The search result card element.
 */
function createCitySearchResultCard(city) {
    const card = document.createElement('div');
    card.className = 'city-item p-4 rounded-lg border'; // Reuse city-item class for styling
    card.innerHTML = `
        <div class="flex items-center justify-between">
            <div class="flex items-center">
                <i class="fas fa-map-marker-alt mr-3 text-blue-500"></i>
                <div>
                    <div class="font-semibold text-white">${city.name}</div>
                    <div class="text-sm text-blue-200">
                        ${city.restaurants} restaurants
                        ${city.division ? ` • ${city.division}` : ''}
                    </div>
                </div>
            </div>
            <div class="text-right">
                ${city.isActive 
                    ? '<span class="text-green-400 text-sm font-semibold">Active</span>' 
                    : '<span class="text-yellow-400 text-sm font-semibold">Coming Soon</span>'}
            </div>
        </div>
    `;
    card.addEventListener('click', () => {
        if (city.isActive) {
            window.location.href = `restaurants.html?location=${encodeURIComponent(city.name)}`;
        } else {
            showMiniToast(`We're coming to ${city.name} soon! Request service to get notified.`);
        }
    });
    return card;
}

/**
 * Updates the total number of cities displayed in the header stats card.
 */
function updateTotalCitiesCount() {
    const totalCitiesElement = document.getElementById('total-cities');
    if (totalCitiesElement) {
        const totalActiveCities = DataUtils.getTotalActiveCitiesCount();
        totalCitiesElement.textContent = `${totalActiveCities}+`;
    }
}

/**
 * Sets up the request service button functionality.
 */
function setupRequestService() {
    const requestServiceBtn = document.getElementById('request-service-btn');
    if (requestServiceBtn) {
        requestServiceBtn.addEventListener('click', () => {
            // Show contact modal or redirect to contact page
            showMiniToast('Thank you for your interest! We\'ll notify you when we expand to your city.');
            // Could also open a modal for collecting email/phone for notifications
        });
    }
}

// Initialize cities page when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Only initialize if we're on the cities page
    if (document.getElementById('cities-page-content')) {
        console.log("Cities page detected - initializing cities functionality");
        initCitiesPage();
    }
});
