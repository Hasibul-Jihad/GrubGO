// --- Restaurant Page Specific Logic ---

/**
 * Initializes the Restaurants page functionality.
 */
async function initRestaurantsPage() {
    console.log("Initializing Restaurants Page."); 
    
    // Wait for data to be loaded
    await waitForData();
    
    // Check for location parameter
    const urlParams = new URLSearchParams(window.location.search); 
    const location = urlParams.get('location'); 
    if (location) { 
        const currentLocationEl = document.getElementById('current-location'); 
        if (currentLocationEl) { 
            currentLocationEl.textContent = `Showing restaurants in ${location}`; 
        }
    }
    
    // Load all restaurants initially
    displayRestaurants(restaurantsData); 
    updateRestaurantResultsCount(restaurantsData.length); 
    
    // Set up functionality
    setupRestaurantFilters(); 
    setupRestaurantSearch(); 
    
    console.log("Restaurants page setup complete."); 
}

/**
 * Displays restaurants with an optional loading animation.
 * @param {Array} restaurants - The array of restaurant objects to display.
 * @param {boolean} [showLoading=false] - Whether to show a loading animation.
 */
function displayRestaurants(restaurants, showLoading = false) { 
    const grid = document.getElementById('restaurants-grid'); 
    const loading = document.getElementById('loading'); 
    const noResults = document.getElementById('no-results'); 
    
    if (showLoading) { 
        loading.classList.add('show'); 
        if (grid) grid.style.display = 'none'; 
        if (noResults) noResults.classList.remove('show'); 
        
        setTimeout(() => { 
            if (loading) loading.classList.remove('show'); 
            if (grid) grid.style.display = 'grid'; 
            actuallyDisplayRestaurants(restaurants); 
        }, 500); 
    } else {
        actuallyDisplayRestaurants(restaurants); 
    }
}

/**
 * Actually renders the restaurant cards to the DOM.
 * @param {Array} restaurants - The array of restaurant objects to display.
 */
function actuallyDisplayRestaurants(restaurants) { 
    const grid = document.getElementById('restaurants-grid'); 
    const noResults = document.getElementById('no-results'); 
    
    if (!grid) return; 

    grid.innerHTML = ''; 
    
    if (restaurants.length === 0) { 
        grid.style.display = 'none'; 
        if (noResults) noResults.classList.add('show'); 
        return; 
    }
    
    grid.style.display = 'grid'; 
    if (noResults) noResults.classList.remove('show'); 
    
    restaurants.forEach(restaurant => { 
        const card = createRestaurantCard(restaurant); 
        grid.appendChild(card); 
    });
}

/**
 * Creates an HTML element for a restaurant card.
 * @param {Object} restaurant - The restaurant data.
 * @returns {HTMLElement} The created restaurant card element.
 */
function createRestaurantCard(restaurant) { 
    const card = document.createElement('div'); 
    card.className = 'restaurant-card cursor-pointer'; 
    card.setAttribute('data-restaurant-id', restaurant.id); 
    
    card.innerHTML = `
        <div class="relative">
            <img src="${restaurant.image}" alt="${restaurant.name}" class="w-full h-48 object-cover">
            <div class="absolute top-3 right-3 bg-white px-3 py-1.5 rounded-full text-xs font-semibold flex items-center shadow-sm">
                <i class="fas fa-star text-yellow-500 mr-1.5"></i>
                <span class="text-gray-800">${restaurant.rating}</span>
            </div>
        </div>
        <div class="p-5">
            <h3 class="font-bold text-lg mb-2 text-white">${restaurant.name}</h3>
            <div class="flex items-center text-blue-200 text-sm mb-2">
                <i class="fas fa-utensils mr-2"></i>
                <span>${restaurant.cuisine.join(' • ')}</span>
            </div>
            <div class="flex items-center text-blue-200 text-sm mb-3">
                <i class="fas fa-map-marker-alt mr-2"></i>
                <span>${restaurant.address}</span>
            </div>
            <div class="flex items-center text-blue-200 text-sm mb-4">
                <i class="fas fa-clock mr-2"></i>
                <span>${restaurant.deliveryTime} • ${restaurant.delivery}</span>
            </div>
            
            <div class="space-y-2">
                <button class="demo-add-btn w-full bg-green-500 hover:bg-green-600 text-white py-2 px-4 rounded-lg transition text-sm" 
                        data-item-id="demo-item-${restaurant.id}" data-item-name="Demo Item ${restaurant.name}" data-item-price="450" data-item-image="https://placehold.co/50x50/121a28/a5f3eb?text=Item" data-restaurant-id="${restaurant.id}" data-restaurant-name="${restaurant.name}">
                    <i class="fas fa-shopping-cart mr-2"></i>Quick Add Demo Item (৳450)
                </button>
            </div>
        </div>
    `; 
    
    // Add click handler for demo add button
    const demoBtn = card.querySelector('.demo-add-btn'); 
    if (demoBtn) { 
        demoBtn.addEventListener('click', (e) => { 
            e.stopPropagation(); 
            
            console.log('Restaurant demo button clicked, isLoggedIn:', isLoggedIn);
            
            // Strong authentication check
            if (!isLoggedIn || isLoggedIn === false || isLoggedIn === 'false') { 
                console.log('Blocking add to cart - user not authenticated');
                showMiniToast('Please login to add items to cart'); 
                showAuthModal('login'); 
                return; 
            }
            
            console.log('User authenticated, proceeding with add to cart');
            
            const itemId = e.target.getAttribute('data-item-id'); 
            const itemName = e.target.getAttribute('data-item-name');
            const itemPrice = parseInt(e.target.getAttribute('data-item-price'));
            const itemImage = e.target.getAttribute('data-item-image');

            const item = {
                id: itemId,
                name: itemName,
                price: itemPrice,
                image: itemImage
            };

            const restaurantId = parseInt(e.target.getAttribute('data-restaurant-id')); 
            const restaurantName = e.target.getAttribute('data-restaurant-name'); 
            
            addItemToCart(item, restaurantId, restaurantName); 
        });
    }

    // Add click handler to navigate to restaurant page (main card click)
    card.addEventListener('click', (e) => { 
        // Don't navigate if clicking on the demo button or any child of it
        if (e.target.closest('.demo-add-btn')) { 
            return; 
        }
        // Navigate to restaurant page
        window.location.href = `/restaurants/${restaurant.slug}`; 
    });
    
    return card; 
}

/**
 * Sets up search functionality for restaurants.
 */
function setupRestaurantSearch() { 
    const searchInput = document.getElementById('search-input'); 
    let searchTimeout; 

    if (searchInput) { 
        searchInput.addEventListener('input', (e) => { 
            clearTimeout(searchTimeout); 
            searchTimeout = setTimeout(() => { 
                currentRestaurantFilters.search = e.target.value.toLowerCase().trim(); 
                applyRestaurantFilters(true); 
            }, 300); 
        });
    }

    // Reset search functionality
    const resetSearchBtn = document.getElementById('reset-search'); 
    if (resetSearchBtn) { 
        resetSearchBtn.addEventListener('click', () => { 
            if (searchInput) searchInput.value = ''; 
            currentRestaurantFilters.search = ''; 
            resetAllRestaurantFilters(); 
        });
    }
}

/**
 * Sets up filter functionality for restaurants.
 */
function setupRestaurantFilters() { 
    // Cuisine filters
    document.querySelectorAll('[data-filter]').forEach(button => { 
        button.addEventListener('click', () => { 
            // Update active state
            button.parentElement.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active')); 
            button.classList.add('active'); 
            
            // Update filter
            currentRestaurantFilters.cuisine = button.getAttribute('data-filter'); 
            applyRestaurantFilters(true); 
        });
    });
    
    // Rating filters
    document.querySelectorAll('[data-rating]').forEach(button => { 
        button.addEventListener('click', () => { 
            // Update active state
            button.parentElement.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active')); 
            button.classList.add('active'); 
            
            // Update filter
            currentRestaurantFilters.rating = parseFloat(button.getAttribute('data-rating')); 
            applyRestaurantFilters(true); 
        });
    });
    
    // Time filters
    document.querySelectorAll('[data-time]').forEach(button => { 
        button.addEventListener('click', () => { 
            // Update active state
            button.parentElement.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active')); 
            button.classList.add('active'); 
            
            // Update filter
            currentRestaurantFilters.time = button.getAttribute('data-time'); 
            applyRestaurantFilters(true); 
        });
    });

    // Clear filters button
    const clearFiltersBtn = document.getElementById('clear-filters'); 
    if (clearFiltersBtn) { 
        clearFiltersBtn.addEventListener('click', () => { 
            resetAllRestaurantFilters(); 
        });
    }
}

/**
 * Resets all filters and updates the UI for restaurants.
 */
function resetAllRestaurantFilters() { 
    currentRestaurantFilters = { 
        cuisine: 'all', 
        rating: 0, 
        time: 'all', 
        search: '' 
    };

    // Reset UI
    const searchInput = document.getElementById('search-input'); 
    if (searchInput) searchInput.value = ''; 
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active')); 
    document.querySelectorAll('[data-filter="all"], [data-rating="0"], [data-time="all"]').forEach(btn => { 
        btn.classList.add('active'); 
    });

    applyRestaurantFilters(true); 
}

/**
 * Applies the current filters to the restaurant data and displays the results.
 * @param {boolean} [showLoading=false] - Whether to show a loading animation.
 */
function applyRestaurantFilters(showLoading = false) { 
    filteredRestaurants = restaurantsData.filter(restaurant => { 
        // Search filter
        if (currentRestaurantFilters.search) { 
            const searchMatch = 
                restaurant.name.toLowerCase().includes(currentRestaurantFilters.search) || 
                restaurant.cuisine.some(c => c.toLowerCase().includes(currentRestaurantFilters.search)) || 
                restaurant.address.toLowerCase().includes(currentRestaurantFilters.search); 
            if (!searchMatch) return false; 
        }

        // Cuisine filter
        if (currentRestaurantFilters.cuisine !== 'all') { 
            const hasCuisine = restaurant.cuisine.some(c => 
                c.toLowerCase().includes(currentRestaurantFilters.cuisine.toLowerCase()) 
            );
            if (!hasCuisine) return false; 
        }
        
        // Rating filter
        if (currentRestaurantFilters.rating > 0) { 
            if (restaurant.rating < currentRestaurantFilters.rating) return false; 
        }
        
        // Time filter
        if (currentRestaurantFilters.time !== 'all') { 
            // Extract the numerical part of deliveryTime (e.g., "30-40 min" -> 30)
            const deliveryMinutes = parseInt(restaurant.deliveryTime.split('-')[0]); 
            if (currentRestaurantFilters.time === 'fast' && deliveryMinutes >= 30) return false; 
            if (currentRestaurantFilters.time === 'medium' && (deliveryMinutes < 30 || deliveryMinutes > 45)) return false; 
        }
        
        return true; 
    });
    
    displayRestaurants(filteredRestaurants, showLoading); 
    updateRestaurantResultsCount(filteredRestaurants.length); 
}

/**
 * Updates the displayed count of restaurants.
 * @param {number} count - The number of currently displayed restaurants.
 */
function updateRestaurantResultsCount(count) { 
    const resultsCount = document.getElementById('results-count'); 
    if (resultsCount) { 
        if (count === restaurantsData.length) { 
            resultsCount.textContent = `Showing all ${count} restaurants`; 
        } else {
            resultsCount.textContent = `Showing ${count} of ${restaurantsData.length} restaurants`; 
        }
    }
}
