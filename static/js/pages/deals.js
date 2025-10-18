// --- Deals Page Specific Logic ---

/**
 * Initializes the Deals page functionality.
 */
async function initDealsPage() {
    console.log("Initializing Deals Page.");
    
    // Wait for data to be loaded
    await waitForData();
    
    // Load all deals initially
    displayDeals(dealsData);
    updateDealResultsCount(dealsData.length);
    updateTotalDeals(dealsData.length);
    
    // Set up functionality
    setupDealFilters();
    setupDealSearch();

    console.log("Deals page setup complete.");
}

/**
 * Displays deals with an optional loading animation.
 * @param {Array} deals - The array of deal objects to display.
 * @param {boolean} [showLoading=false] - Whether to show a loading animation.
 */
function displayDeals(deals, showLoading = false) {
    const grid = document.getElementById('deals-grid');
    const loading = document.getElementById('loading');
    const noResults = document.getElementById('no-results');
    
    if (showLoading) {
        loading.classList.add('show');
        if (grid) grid.style.display = 'none';
        if (noResults) noResults.classList.remove('show');
        
        setTimeout(() => {
            if (loading) loading.classList.remove('show');
            if (grid) grid.style.display = 'grid';
            actuallyDisplayDeals(deals);
        }, 800);
    } else {
        actuallyDisplayDeals(deals);
    }
}

/**
 * Actually renders the deal cards to the DOM.
 * @param {Array} deals - The array of deal objects to display.
 */
function actuallyDisplayDeals(deals) {
    const grid = document.getElementById('deals-grid');
    const noResults = document.getElementById('no-results');
    
    if (!grid) return;

    grid.innerHTML = '';
    
    if (deals.length === 0) {
        grid.style.display = 'none';
        if (noResults) noResults.classList.add('show');
        return;
    }
    
    grid.style.display = 'grid';
    if (noResults) noResults.classList.remove('show');
    
    deals.forEach(deal => {
        const card = createDealCard(deal);
        grid.appendChild(card);
    });
}

/**
 * Creates an HTML element for a deal card.
 * @param {Object} deal - The deal data.
 * @returns {HTMLElement} The created deal card element.
 */
function createDealCard(deal) {
    const card = document.createElement('div');
    card.className = `deal-card cursor-pointer ${deal.isPopular ? 'featured-deal' : ''}`;
    card.setAttribute('data-deal-id', deal.id);
    
    // Calculate time left
    const timeLeft = getTimeLeft(deal.validUntil);
    
    card.innerHTML = `
        <div class="relative">
            <img src="${deal.image}" alt="${deal.name}" class="w-full h-48 object-cover">
            <div class="discount-badge">${deal.discount}</div>
        </div>
        <div class="p-5">
            <h3 class="font-bold text-xl text-white mb-2">${deal.name}</h3>
            <div class="flex items-center text-blue-200 text-sm mb-2">
                <i class="fas fa-store mr-2"></i>
                <span>${deal.restaurantName}</span>
            </div>
            <div class="bg-white bg-opacity-10 p-3 rounded-2xl mb-3">
                <p class="text-white text-sm">${deal.description}</p>
            </div>
            <div class="flex items-center justify-between mb-3">
                <div>
                    <span class="text-2xl font-bold text-white">৳${deal.price}</span>
                    <span class="text-sm text-gray-400 line-through ml-2">৳${deal.originalPrice}</span>
                </div>
                <div class="text-right">
                    <div class="text-green-400 font-bold">Save ৳${deal.originalPrice - deal.price}</div>
                </div>
            </div>
            ${timeLeft ? `
                <div class="deal-timer">
                    <i class="fas fa-clock timer-icon"></i>
                    ${timeLeft}
                </div>
            ` : ''}
            <button class="deal-order-btn mt-4" data-deal-id="${deal.id}" data-restaurant-id="${deal.restaurantId}" data-price="${deal.price}">
                <i class="fas fa-shopping-cart mr-2"></i>Add to Cart
            </button>
        </div>
    `;
    
    // Add click handler to navigate to restaurant page
    card.addEventListener('click', (e) => {
        if (!e.target.closest('.deal-order-btn')) {
            window.location.href = `${deal.restaurantSlug}.html`;
        }
    });

    // Add order button handler
    const orderBtn = card.querySelector('.deal-order-btn');
    if(orderBtn) { // Ensure button exists
        orderBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            addDealToCart(deal);
        });
    }
    
    return card;
}

/**
 * Get time left for a deal.
 * @param {string} validUntil - The date string until which the deal is valid.
 * @returns {string|null} Time left string or null if expired.
 */
function getTimeLeft(validUntil) {
    const now = new Date();
    const deadline = new Date(validUntil);
    const diff = deadline - now;
    
    if (diff <= 0) return null;
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    
    if (days > 0) {
        return `${days} day${days > 1 ? 's' : ''} left`;
    } else if (hours > 0) {
        return `${hours} hour${hours > 1 ? 's' : ''} left`;
    } else {
        return "Expires today!";
    }
}

/**
 * Adds a deal item to the cart.
 * @param {Object} deal - The deal object to add.
 */
function addDealToCart(deal) {
    console.log('addDealToCart called, isLoggedIn:', isLoggedIn);
    
    // Strong authentication check
    if (!isLoggedIn || isLoggedIn === false || isLoggedIn === 'false') {
        console.log('Blocking add deal to cart - user not authenticated');
        showMiniToast('Please log in to add items to your cart');
        showAuthModal('login');
        return;
    }
    
    console.log('User authenticated, proceeding with add deal to cart');
    
    // Create a new item object from the deal, assuming a quantity of 1 for deals
    const item = {
        id: `deal-${deal.id}`, // Unique ID for deal items in cart
        name: deal.name,
        price: deal.price,
        image: deal.image,
        quantity: 1, // Deals are usually added as a single unit
        restaurantId: deal.restaurantId,
        restaurantName: deal.restaurantName
    };
    
    // Use the generic addItemToCart function
    addItemToCart(item, deal.restaurantId, deal.restaurantName);
    showMiniToast(`${deal.name} added to cart!`);
}

/**
 * Sets up search functionality for deals.
 */
function setupDealSearch() {
    const searchInput = document.getElementById('search-input');
    let searchTimeout;

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                currentDealFilters.search = e.target.value.toLowerCase().trim();
                applyDealFilters(true);
            }, 300);
        });
    }

    // Reset search functionality
    const resetSearchBtn = document.getElementById('reset-search');
    if (resetSearchBtn) {
        resetSearchBtn.addEventListener('click', () => {
            if (searchInput) searchInput.value = '';
            currentDealFilters.search = '';
            resetAllDealFilters();
        });
    }
}

/**
 * Sets up filter functionality for deals.
 */
function setupDealFilters() {
    // Category filters
    document.querySelectorAll('[data-filter]').forEach(button => {
        button.addEventListener('click', () => {
            // Update active state
            button.parentElement.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            
            // Update filter
            currentDealFilters.category = button.getAttribute('data-filter');
            applyDealFilters(true);
        });
    });
    
    // Discount filters
    document.querySelectorAll('[data-discount]').forEach(button => {
        button.addEventListener('click', () => {
            // Update active state
            button.parentElement.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            
            // Update filter
            currentDealFilters.discount = button.getAttribute('data-discount');
            applyDealFilters(true);
        });
    });
    
    // Restaurant filters
    document.querySelectorAll('[data-restaurant]').forEach(button => {
        button.addEventListener('click', () => {
            // Update active state
            button.parentElement.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            
            // Update filter
            currentDealFilters.restaurant = button.getAttribute('data-restaurant');
            applyDealFilters(true);
        });
    });

    // Clear filters button
    const clearFiltersBtn = document.getElementById('clear-filters');
    if (clearFiltersBtn) {
        clearFiltersBtn.addEventListener('click', () => {
            resetAllDealFilters();
        });
    }
}

/**
 * Resets all filters for deals and updates the UI.
 */
function resetAllDealFilters() {
    currentDealFilters = {
        category: 'all',
        discount: 'all',
        restaurant: 'all',
        search: ''
    };

    // Reset UI
    const searchInput = document.getElementById('search-input');
    if (searchInput) searchInput.value = '';
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('[data-filter="all"], [data-discount="all"], [data-restaurant="all"]').forEach(btn => {
        btn.classList.add('active');
    });

    applyDealFilters(true);
}

/**
 * Applies the current filters to the deal data and displays the results.
 * @param {boolean} [showLoading=false] - Whether to show a loading animation.
 */
function applyDealFilters(showLoading = false) {
    filteredDeals = dealsData.filter(deal => {
        // Search filter
        if (currentDealFilters.search) {
            const searchMatch = 
                deal.name.toLowerCase().includes(currentDealFilters.search) ||
                deal.restaurantName.toLowerCase().includes(currentDealFilters.search) ||
                deal.category.toLowerCase().includes(currentDealFilters.search) ||
                deal.description.toLowerCase().includes(currentDealFilters.search);
            if (!searchMatch) return false;
        }

        // Category filter
        if (currentDealFilters.category !== 'all') {
            if (deal.category !== currentDealFilters.category) return false;
        }
        
        // Discount filter
        if (currentDealFilters.discount !== 'all') {
            const minDiscount = parseInt(currentDealFilters.discount);
            if (deal.discountValue < minDiscount) return false;
        }
        
        // Restaurant filter
        if (currentDealFilters.restaurant !== 'all') {
            if (deal.restaurantSlug !== currentDealFilters.restaurant) return false;
        }
        
        return true;
    });
    
    displayDeals(filteredDeals, showLoading);
    updateDealResultsCount(filteredDeals.length);
}

/**
 * Updates the displayed count of deals.
 * @param {number} count - The number of currently displayed deals.
 */
function updateDealResultsCount(count) {
    const resultsCount = document.getElementById('results-count');
    if (resultsCount) {
        if (count === dealsData.length) {
            resultsCount.textContent = `Showing all ${count} deals`;
        } else {
            resultsCount.textContent = `Showing ${count} of ${dealsData.length} deals`;
        }
    }
}

/**
 * Updates the total deals displayed in the header section.
 * @param {number} count - The total number of active deals.
 */
function updateTotalDeals(count) {
    const totalDealsElement = document.getElementById('total-deals');
    if (totalDealsElement) {
        totalDealsElement.textContent = count;
    }
}
