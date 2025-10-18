// --- Global State & Configuration ---
let isLoggedIn = false;
let orders = []; // Store order history

// Current filters and search for restaurants page
let currentRestaurantFilters = {
    cuisine: 'all',
    rating: 0,
    time: 'all',
    search: ''
};

let filteredRestaurants = [...restaurantsData]; 

const dealsData = [
    {
        id: 'deal_burger_king_whopper',
        name: 'Whopper Meal Deal',
        image: 'https://i.ibb.co/sdpSyDsn/savory-whopper-delight-at-burger-king-hf23da0mg2mdvuw4.webp', // Example Image URL
        description: 'Classic Whopper, medium fries, and a soft drink.',
        price: 280,
        originalPrice: 380,
        restaurantName: 'Burger King',
        restaurantId: 'bk_001',
        restaurantImage: 'https://i.ibb.co/3s2Y6bC/burger-king-logo.png', // Example Restaurant Logo URL
        restaurantSlug: 'burger-king',
        category: 'burger',
        discount: '26% OFF',
        discountValue: 26,
        isPopular: true,
        validUntil: '2025-07-31T23:59:59' // Example future date
    },
    {
        id: 'deal_pizza_hut_large',
        name: 'Large Pizza Combo',
        image: 'https://i.ibb.co/rfx0407F/Pizza-food-photography-snpvx74fp4l416gb.webp', // Example Image URL
        description: 'Any large pizza with 2 sodas.',
        price: 750,
        originalPrice: 900,
        restaurantName: 'Pizza Hut',
        restaurantId: 'ph_001',
        restaurantImage: 'https://i.ibb.co/p1Yt9fH/pizza-hut-logo.png', // Example Restaurant Logo URL
        restaurantSlug: 'pizza-hut',
        category: 'pizza',
        discount: '17% OFF',
        discountValue: 17,
        isPopular: false,
        validUntil: '2025-07-28T23:59:59'
    },
    {
        id: 'deal_kfc_chicken_bucket',
        name: '8 Pcs Chicken Bucket',
        image: 'https://i.ibb.co/Nd1xFwN1/kfc-background-6nny3sp6fr4opbs0.webp', // Example Image URL
        description: '8 pieces of crispy fried chicken for the whole family.',
        price: 1100,
        originalPrice: 1500,
        restaurantName: 'KFC',
        restaurantId: 'kfc_001',
        restaurantImage: 'https://i.ibb.co/2d1G7vX/kfc-logo.png', // Example Restaurant Logo URL
        restaurantSlug: 'kfc',
        category: 'chicken',
        discount: '27% OFF',
        discountValue: 27,
        isPopular: true,
        validUntil: '2025-08-05T23:59:59'
    },
    {
        id: 'deal_dominos_bbq_chicken',
        name: 'BBQ Chicken Feast',
        image: 'https://i.ibb.co/39MscDpZ/yummy-whole-peri-peri-chicken-dish-16tmqdp7wb4laq5z.webp', // Example Image URL
        description: 'Medium BBQ Chicken Pizza with a side of cheesy bread.',
        price: 650,
        originalPrice: 850,
        restaurantName: "Domino's Pizza",
        restaurantId: 'dp_001',
        restaurantImage: 'https://i.ibb.co/VMy1X00/dominos-logo.png', // Example Restaurant Logo URL
        restaurantSlug: 'dominos-pizza',
        category: 'pizza',
        discount: '23% OFF',
        discountValue: 23,
        isPopular: false,
        validUntil: '2025-07-29T23:59:59'
    },
    {
        id: 'deal_serial_griller_ribs',
        name: 'Smoked Ribs Platter',
        image: 'https://i.ibb.co/MyyjBf6G/Smoked-Chicken-Quarters-Feature-500x500.webp', // Example Image URL
        description: 'Slow-smoked ribs with your choice of two sides.',
        price: 950,
        originalPrice: 1200,
        restaurantName: 'Serial Griller',
        restaurantId: 'sg_001',
        restaurantImage: 'https://i.ibb.co/Jy8H2k3/serial-griller-logo.png', // Example Restaurant Logo URL
        restaurantSlug: 'serial-griller',
        category: 'bbq',
        discount: '21% OFF',
        discountValue: 21,
        isPopular: true,
        validUntil: '2025-08-02T23:59:59'
    }
    // Add more deal objects here following the same structure
];

// Current filters and search for deals page
let currentDealFilters = {
    category: 'all',
    discount: 'all',
    restaurant: 'all',
    search: ''
};


let filteredDeals = [...dealsData];

// Global variable to hold current restaurant info for single restaurant pages
let currentRestaurantInfo = null;

// --- DOMContentLoaded: Main Entry Point ---
document.addEventListener('DOMContentLoaded', async function() {
    console.log("DOMContentLoaded fired."); 
    
    // CRITICAL: Load authentication state FIRST before any page initialization
    isLoggedIn = await loadLoginState(); 
    console.log("Authentication state loaded first, isLoggedIn:", isLoggedIn); 
    
    // Flask templates handle header/footer, so no need to load components
    setupHeader(); // Setup header functionality
    setupFooter(); // Setup footer functionality 

    // Page-specific initializations (now run after auth state is loaded)
    if (document.getElementById('home')) { 
        initLocationDropdown(); 
    }
    // Initialize restaurant page specific logic only if on restaurants.html
    if (document.getElementById('restaurants-grid')) { 
        initRestaurantsPage(); 
    }
    // Initialize deals page specific logic only if on deals.html
    if (document.getElementById('deals-grid')) { 
        initDealsPage(); 
    }
    // Note: Cities page initialization is handled in cities.js

    // Check if on a specific restaurant page
    const restaurantSection = document.querySelector('section.restaurant-header');
    if (restaurantSection) {
        const restaurantSlug = restaurantSection.getAttribute('data-restaurant-slug');
        if (restaurantSlug) {
            initRestaurantPageSpecifics(restaurantSlug);
        }
    }

    // Check URL parameters on page load to auto-open modals
    const urlParams = new URLSearchParams(window.location.search);
    const modalParam = urlParams.get('modal');
    
    if (modalParam === 'login' || modalParam === 'register') {
        // Small delay to ensure everything is loaded
        setTimeout(() => {
            showAuthModal(modalParam);
            // Clean up URL without page reload
            window.history.replaceState({}, document.title, window.location.pathname);
        }, 100);
    }
});

/**
 * Dynamically loads an HTML component into a placeholder element.
 * @param {string} placeholderId - The ID of the element to load the component into.
 * @param {string} filePath - The path to the HTML component file.
 * @param {function} callback - A function to run after the component is loaded.
 */
function loadComponent(placeholderId, filePath, callback) {
    const placeholder = document.getElementById(placeholderId); 
    if (placeholder) { 
        fetch(filePath)
            .then(response => response.text())
            .then(data => {
                placeholder.innerHTML = data; 
                if (callback && typeof callback === 'function') { 
                    callback(); 
                }
            })
            .catch(error => console.error(`Error loading ${filePath}:`, error)); 
    } else {
        console.warn(`Placeholder with ID '${placeholderId}' not found. Cannot load ${filePath}.`); 
    }
}

// --- Component Setup Functions ---

/**
 * Sets up event listeners and state for the header component.
 */
function setupHeader() {
    console.log("setupHeader called."); 
    // Mobile Menu Toggle
    const mobileMenuBtn = document.getElementById('mobile-menu-btn'); 
    const mobileMenu = document.getElementById('mobile-menu'); 
    if (mobileMenuBtn && mobileMenu) { 
        mobileMenuBtn.addEventListener('click', () => { 
            mobileMenu.classList.toggle('active'); 
        });
    }

    // Active Nav Link Highlighting
    const currentPage = window.location.pathname.split('/').pop().split('.').shift(); 
    const pageToMatch = currentPage === '' ? 'index' : currentPage; 
    document.querySelectorAll('.nav-link').forEach(link => { 
        // Ensure to remove existing active classes before adding new ones
        link.classList.remove('text-blue-500', 'border-b-2', 'border-blue-500'); 
        link.classList.add('text-gray-700'); 

        if (link.getAttribute('data-page') === pageToMatch) { 
            link.classList.add('text-blue-500', 'border-b-2', 'border-blue-500'); 
            link.classList.remove('text-gray-700'); 
        }
    });

    // Initialize account dropdown after header is loaded
    initializeAccountDropdown(); 
    updateLoginStatus(); 

    console.log("Header setup complete."); 
}

/**
 * Sets up event listeners and state for the footer component and modals.
 */
function setupFooter() {
    console.log("setupFooter called."); 
    // Login state already loaded in DOMContentLoaded, so don't reload it
    console.log("Using already loaded login state:", isLoggedIn); 
    
    initializeAuth(); 
    initializeCart(); 
    checkForAuthCode(); 
    
    // Back to Top Button 
    const backToTopButton = document.getElementById('back-to-top'); 
    if (backToTopButton) { 
        window.addEventListener('scroll', () => { 
            if (window.pageYOffset > 300) { 
                backToTopButton.style.display = 'block'; 
            } else {
                backToTopButton.style.display = 'none'; 
            }
        });
        backToTopButton.addEventListener('click', () => { 
            window.scrollTo({ top: 0, behavior: 'smooth' }); 
        });
    }

    // Initialize Order Tracking and add button if logged in
    initializeOrderTracking(); 
    // The order history button visibility is managed by updateLoginStatus
    
    // Initialize Saved Carts
    initializeSavedCarts(); 

    console.log("Footer setup complete."); 
}

/**
 * Gets restaurant details by slug.
 * @param {string} slug - The slug of the restaurant.
 * @returns {Object|null} The restaurant object or null if not found.
 */
function getRestaurantDetails(slug) {
    return DataUtils.findRestaurantBySlug(slug);
}

/**
 * Initializes specific elements and behaviors for individual restaurant pages.
 * @param {string} restaurantSlug - The slug of the current restaurant page.
 */
function initRestaurantPageSpecifics(restaurantSlug) {
    console.log(`Initializing specific features for restaurant: ${restaurantSlug}`);
    currentRestaurantInfo = getRestaurantDetails(restaurantSlug);

    if (!currentRestaurantInfo) {
        console.error(`Restaurant details not found for slug: ${restaurantSlug}`);
        return;
    }

    // Set up category navigation for the current restaurant page
    setupCategoryNavigation();
    
    // Set up add to cart buttons for the current restaurant
    setupAddToCartButtons();
}


// Setup category navigation for single restaurant pages
function setupCategoryNavigation() {
    const categoryBtns = document.querySelectorAll('.category-nav-btn');
    const categorySections = document.querySelectorAll('.category-section');

    categoryBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const category = btn.getAttribute('data-category');
            
            // Update active button styling
            categoryBtns.forEach(b => {
                b.classList.remove('active', 'bg-blue-500');
                b.classList.add('bg-white', 'bg-opacity-10');
            });
            btn.classList.add('active', 'bg-blue-500');
            btn.classList.remove('bg-white', 'bg-opacity-10');
            
            // Show/hide sections
            if (category === 'all') {
                categorySections.forEach(section => section.style.display = 'block');
            } else {
                categorySections.forEach(section => {
                    if (section.getAttribute('data-category') === category) {
                        section.style.display = 'block';
                    } else {
                        section.style.display = 'none';
                    }
                });
            }
            
            // Scroll to first visible section (if not "All Items")
            const firstVisibleSection = document.querySelector('.category-section[style="display: block;"], .category-section:not([style])');
            if (firstVisibleSection && category !== 'all') {
                firstVisibleSection.scrollIntoView({ behavior: 'smooth', block: 'start', inline: 'nearest' });
            }
        });
    });
}

// --- Authentication & Social Login ---

function initializeAuth() {
    const authModal = document.getElementById('auth-modal'); 
    if (!authModal) return; 

    const closeAuthModalBtn = document.getElementById('close-auth-modal'); 
    const myAccountBtns = [document.getElementById('my-account-btn'), document.getElementById('mobile-account-btn')]; 
    const tabButtons = document.querySelectorAll('.tab-btn'); 
    const loginForm = document.getElementById('login-form'); 
    const registerForm = document.getElementById('register-form'); 
    const switchToRegisterBtns = document.querySelectorAll('.switch-to-register');
    const switchToLoginBtns = document.querySelectorAll('.switch-to-login');

    const showAuthModal = (tab = 'login') => { 
        authModal.classList.add('active'); 
        setActiveTab(tab); 
        clearMessages();
    };
    window.showAuthModal = showAuthModal; 

    const closeAuthModalFunc = () => { 
        authModal.classList.remove('active'); 
        clearMessages();
        clearForms();
    };
    window.closeAuthModalFunc = closeAuthModalFunc; 

    const setActiveTab = (tabId) => { 
        tabButtons.forEach(btn => btn.classList.remove('active')); 
        document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active')); 
        const targetTabBtn = document.querySelector(`.tab-btn[data-tab="${tabId}"]`);
        if (targetTabBtn) targetTabBtn.classList.add('active'); 
        const targetTabContent = document.getElementById(tabId);
        if (targetTabContent) targetTabContent.classList.add('active'); 
        clearMessages();
    };

    const clearMessages = () => {
        document.getElementById('login-flash-messages').innerHTML = '';
        document.getElementById('register-flash-messages').innerHTML = '';
    };

    const clearForms = () => {
        if (loginForm) loginForm.reset();
        if (registerForm) registerForm.reset();
    };

    const showMessage = (containerId, message, type = 'error') => {
        const container = document.getElementById(containerId);
        const className = type === 'error' ? 'bg-red-500/20 text-red-200' : 'bg-green-500/20 text-green-200';
        container.innerHTML = `<div class="p-3 rounded-lg ${className}">${message}</div>`;
    };

    myAccountBtns.forEach(btn => { 
        if (btn) { 
            btn.addEventListener('click', () => { 
                if (!isLoggedIn) showAuthModal('login'); 
            });
        }
    });

    if (closeAuthModalBtn) closeAuthModalBtn.addEventListener('click', closeAuthModalFunc); 
    authModal.addEventListener('click', (e) => { 
        if (e.target === authModal) closeAuthModalFunc(); 
    });

    tabButtons.forEach(btn => { 
        btn.addEventListener('click', () => setActiveTab(btn.dataset.tab)); 
    });

    // Handle tab switching buttons
    switchToRegisterBtns.forEach(btn => {
        btn.addEventListener('click', () => setActiveTab('register'));
    });

    switchToLoginBtns.forEach(btn => {
        btn.addEventListener('click', () => setActiveTab('login'));
    });

    // Handle login form submission
    if (loginForm) { 
        loginForm.addEventListener('submit', async (e) => { 
            e.preventDefault(); 
            
            const email = document.getElementById('login-email').value;
            const password = document.getElementById('login-password').value;
            
            try {
                const response = await fetch('/api/auth/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ email, password })
                });
                
                const data = await response.json();
                
                if (data.success) {
                    isLoggedIn = true; 
                    await saveLoginState(true); 
                    showMiniToast('Login successful!'); 
                    closeAuthModalFunc(); 
                    updateLoginStatus();
                    // Refresh cart data from database
                    refreshCartAfterLogin();
                    // Reload page to update the header with user info
                    window.location.reload();
                } else {
                    showMessage('login-flash-messages', data.message, 'error');
                }
            } catch (error) {
                showMessage('login-flash-messages', 'An error occurred. Please try again.', 'error');
                console.error('Login error:', error);
            }
        });
    }

    // Handle register form submission
    if (registerForm) { 
        registerForm.addEventListener('submit', async (e) => { 
            e.preventDefault(); 
            
            const username = document.getElementById('register-username').value;
            const email = document.getElementById('register-email').value;
            const phone = document.getElementById('register-phone').value;
            const city = document.getElementById('register-city').value;
            const address = document.getElementById('register-address').value;
            const password = document.getElementById('register-password').value;
            const password2 = document.getElementById('register-password2').value;
            
            try {
                const response = await fetch('/api/register', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ 
                        username, email, phone, city, address, password, password2 
                    })
                });
                
                const data = await response.json();
                
                if (data.success) {
                    isLoggedIn = true; 
                    await saveLoginState(true); 
                    showMiniToast('Registration successful!'); 
                    closeAuthModalFunc(); 
                    updateLoginStatus();
                    // Refresh cart data from database
                    refreshCartAfterLogin();
                    // Reload page to update the header with user info
                    window.location.reload();
                } else {
                    showMessage('register-flash-messages', data.message, 'error');
                }
            } catch (error) {
                showMessage('register-flash-messages', 'An error occurred. Please try again.', 'error');
                console.error('Registration error:', error);
            }
        });
    }

    // Add input event listeners to clear errors when user starts typing
    document.querySelectorAll('.input-field').forEach(input => { 
        input.addEventListener('input', function() { 
            this.classList.remove('border-red-500'); 
            const errorElement = this.parentElement.querySelector('.error-message'); 
            if (errorElement) { 
                errorElement.textContent = ''; 
            }
        });
    });
}

function handleGoogleLogin() {
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${OAuthConfig.GOOGLE_CLIENT_ID}&redirect_uri=${OAuthConfig.REDIRECT_URI}&response_type=code&scope=profile email&prompt=select_account`; 
    window.location.href = authUrl; 
}

function handleFacebookLogin() {
    const authUrl = `https://www.facebook.com/v15.0/dialog/oauth?client_id=${OAuthConfig.FACEBOOK_CLIENT_ID}&redirect_uri=${OAuthConfig.REDIRECT_URI}&scope=email,public_profile&response_type=code`; 
    window.location.href = authUrl; 
}

async function checkForAuthCode() {
    const urlParams = new URLSearchParams(window.location.search); 
    const code = urlParams.get('code'); 
    if (code) { 
        showMiniToast('Authentication successful!'); 
        isLoggedIn = true; 
        await saveLoginState(true); 
        updateLoginStatus(); 
        closeAuthModalFunc(); 
        // Refresh cart data from database
        refreshCartAfterLogin();
        const cleanUrl = window.location.protocol + "//" + window.location.host + window.location.pathname; 
        window.history.replaceState({}, document.title, cleanUrl); 
    }
}

function initializeAccountDropdown() {
    console.log("initializeAccountDropdown called."); 
    const myAccountBtn = document.getElementById('my-account-btn'); 
    const accountDropdown = document.getElementById('account-dropdown'); 
    const mobileAccountBtn = document.getElementById('mobile-account-btn'); 
    const mobileAccountDropdown = document.getElementById('mobile-account-dropdown'); 
    const logoutBtns = [document.getElementById('logout-btn'), document.getElementById('mobile-logout-btn')]; 

    console.log("myAccountBtn (in dropdown init):", myAccountBtn); 
    console.log("accountDropdown (in dropdown init):", accountDropdown); 
    console.log("mobileAccountBtn (in dropdown init):", mobileAccountBtn); 
    console.log("mobileAccountDropdown (in dropdown init):", mobileAccountDropdown); 

    if (myAccountBtn) { 
        myAccountBtn.addEventListener('click', () => { 
            console.log("Desktop My Account button clicked. Logged in:", isLoggedIn); 
            if(isLoggedIn) accountDropdown.classList.toggle('hidden'); 
            else showAuthModal('login'); 
        });
    }
    if (mobileAccountBtn) { 
        mobileAccountBtn.addEventListener('click', () => { 
            console.log("Mobile My Account button clicked. Logged in:", isLoggedIn); 
            if(isLoggedIn) mobileAccountDropdown.classList.toggle('hidden'); 
            else showAuthModal('login'); 
        });
    }
    document.addEventListener('click', (e) => { 
        if (isLoggedIn) { 
            // Close desktop dropdown
            if (myAccountBtn && accountDropdown && !myAccountBtn.contains(e.target) && !accountDropdown.contains(e.target)) { 
                accountDropdown.classList.add('hidden'); 
            }
            // Close mobile dropdown
             if (mobileAccountBtn && mobileAccountDropdown && !mobileAccountBtn.contains(e.target) && !mobileAccountDropdown.contains(e.target)) { 
                mobileAccountDropdown.classList.add('hidden'); 
            }
        }
    });
    logoutBtns.forEach(btn => { 
        if (btn) btn.addEventListener('click', logout); 
    });
}

async function logout() {
    try {
        // Call logout API
        const response = await fetch('/api/auth/logout', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            isLoggedIn = false; 
            await saveLoginState(false); 
            updateLoginStatus(); 
            showMiniToast('Successfully logged out'); 
            
            // Close dropdowns on logout
            const accountDropdown = document.getElementById('account-dropdown'); 
            const mobileAccountDropdown = document.getElementById('mobile-account-dropdown'); 
            if (accountDropdown) accountDropdown.classList.add('hidden'); 
            if (mobileAccountDropdown) mobileAccountDropdown.classList.add('hidden'); 
            
            // Clear cart and orders
            clearCartOnLogout();
            
            // Reload page to update the header
            window.location.href = '/';
        } else {
            console.error('Logout failed:', data.message);
            showMiniToast('Logout failed');
        }
    } catch (error) {
        console.error('Error during logout:', error);
        // Fallback: still clear local state
        isLoggedIn = false; 
        await saveLoginState(false); 
        updateLoginStatus(); 
        clearCartOnLogout();
        showMiniToast('Logged out locally');
    }
}

function updateLoginStatus() {
    const myAccountBtn = document.getElementById('my-account-btn');
    const mobileAccountBtn = document.getElementById('mobile-account-btn');
    const accountDropdown = document.getElementById('account-dropdown');
    const mobileAccountDropdown = document.getElementById('mobile-account-dropdown');
    const orderHistoryBtn = document.getElementById('order-history-btn'); 

    if (!myAccountBtn || !mobileAccountBtn) {
        console.log("Account buttons not yet available for updateLoginStatus.");
        return;
    }

    console.log("Updating login status. isLoggedIn:", isLoggedIn);

    if (isLoggedIn) {
        myAccountBtn.innerHTML = '<i class="fas fa-user-check mr-2"></i>My Account';
        myAccountBtn.classList.add('bg-green-500', 'hover:bg-green-600');
        myAccountBtn.classList.remove('bg-blue-500', 'hover:bg-blue-600');

        mobileAccountBtn.innerHTML = '<i class="fas fa-user-check mr-2"></i>My Account';
        mobileAccountBtn.classList.add('bg-green-500', 'hover:bg-green-600');
        mobileAccountBtn.classList.remove('bg-orange-500', 'hover:bg-orange-600');

        if (orderHistoryBtn) {
            orderHistoryBtn.classList.remove('hidden');
            orderHistoryBtn.classList.add('block'); 
            if (!orderHistoryBtn.hasAttribute('data-listener-added')) {
                 orderHistoryBtn.addEventListener('click', showOrderHistoryModal);
                 orderHistoryBtn.setAttribute('data-listener-added', 'true');
            }
        }

        if (accountDropdown) accountDropdown.classList.add('hidden');
        if (mobileAccountDropdown) mobileAccountDropdown.classList.add('hidden');
    } else {
        myAccountBtn.innerHTML = '<i class="fas fa-user mr-2"></i>My Account';
        myAccountBtn.classList.add('bg-blue-500', 'hover:bg-blue-600');
        myAccountBtn.classList.remove('bg-green-500', 'hover:bg-green-600');

        mobileAccountBtn.innerHTML = '<i class="fas fa-user mr-2"></i>My Account';
        mobileAccountBtn.classList.add('bg-orange-500', 'hover:bg-orange-600');
        mobileAccountBtn.classList.remove('bg-green-500', 'hover:bg-green-600');

        if (orderHistoryBtn) {
            orderHistoryBtn.classList.add('hidden');
            orderHistoryBtn.classList.remove('block');
             orderHistoryBtn.removeEventListener('click', showOrderHistoryModal);
             orderHistoryBtn.removeAttribute('data-listener-added');
        }

        if (accountDropdown) accountDropdown.classList.add('hidden');
        if (mobileAccountDropdown) mobileAccountDropdown.classList.add('hidden');
    }
}

// --- Authentication Management ---
async function saveLoginState(status) {
    // No longer using localStorage - authentication is handled server-side
    console.log('Login state changed:', status);
}

async function loadLoginState() {
    try {
        const response = await fetch('/api/auth/status');
        const data = await response.json();
        return data.authenticated;
    } catch (error) {
        console.error('Error checking auth status:', error);
        return false;
    }
}

/**
 * Generates a unique order ID.
 * @returns {string} A unique order ID.
 */
function generateOrderId() { 
    return Date.now().toString().slice(-APP_CONFIG.ORDER_ID_LENGTH) + Math.floor(Math.random() * 1000); 
}

/**
 * Saves an order to the database (only if user is logged in).
 * @param {Object} order - The order object to save.
 */
async function saveOrder(order) { 
    console.log('saveOrder called, isLoggedIn:', isLoggedIn);
    
    // Only save orders if user is authenticated
    if (!isLoggedIn || isLoggedIn === false || isLoggedIn === 'false') {
        console.log('Blocking order save - user not authenticated');
        return;
    }
    
    try {
        const response = await fetch('/api/orders', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                restaurant_id: order.restaurant.id,
                items: order.items,
                total_amount: order.pricing.total,
                delivery_fee: order.pricing.deliveryFee,
                delivery_address: order.delivery.address,
                phone: order.delivery.phone,
                notes: order.delivery.instructions
            })
        });
        
        const data = await response.json();
        if (data.success) {
            // Update the order object with server response
            order.id = data.order.id;
            order.orderNumber = data.order.order_number;
            orders.push(order);
            console.log('Order saved to database');
        } else {
            console.error('Failed to save order:', data.message);
        }
    } catch (error) {
        console.error('Error saving order:', error);
    }
}

/**
 * Loads orders from the database (only if user is logged in).
 */
async function loadOrders() { 
    console.log('loadOrders called, isLoggedIn:', isLoggedIn);
    
    // Only load orders if user is authenticated
    if (!isLoggedIn || isLoggedIn === false || isLoggedIn === 'false') {
        console.log('Blocking order load - user not authenticated');
        orders = []; // Clear orders array
        return;
    }
    
    try {
        const response = await fetch('/api/orders/status-history');
        console.log('Orders API response:', response.status, response.ok);
        
        if (!response.ok) {
            console.error('Orders API returned error:', response.status, response.statusText);
            orders = [];
            return;
        }
        
        const data = await response.json();
        console.log('Orders API data:', data);
        
        if (data.success) {
            orders = data.orders;
            console.log('Orders loaded from database:', orders.length);
        } else {
            console.error('Failed to load orders:', data.message);
            orders = [];
        }
    } catch (error) {
        console.error('Error loading orders:', error);
        orders = [];
    }
}

/**
 * Shows the order confirmation modal.
 * @param {Object} order - The confirmed order object.
 */
function showOrderConfirmation(order) { 
    const modalHtml = `
        <div id="order-confirmation-modal" class="modal-overlay active">
            <div class="modal-container">
                <div class="p-6 text-center">
                    <div class="mb-6">
                        <i class="fas fa-check-circle text-6xl text-green-500 mb-4"></i>
                        <h2 class="text-3xl font-bold text-white mb-2">Order Placed!</h2>
                        <p class="text-blue-200">Your order has been confirmed</p>
                    </div>
                    
                    <div class="bg-white bg-opacity-5 rounded-lg p-4 mb-6">
                        <div class="text-left space-y-2">
                            <div class="flex justify-between">
                                <span class="text-blue-200">Order Number:</span>
                                <span class="font-bold text-white">${order.orderNumber}</span>
                            </div>
                            <div class="flex justify-between">
                                <span class="text-blue-200">Restaurant:</span>
                                <span class="text-white">${order.restaurant.name}</span>
                            </div>
                            <div class="flex justify-between">
                                <span class="text-blue-200">Total Amount:</span>
                                <span class="font-bold text-white">৳${order.pricing.total}</span>
                            </div>
                            <div class="flex justify-between">
                                <span class="text-blue-200">Estimated Delivery:</span>
                                <span class="text-white">${new Date(order.estimatedDelivery).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                        </div>
                    </div>
                    
                    <div class="space-y-3">
                        <button id="track-order-btn" class="w-full bg-blue-500 hover:bg-blue-600 text-white py-3 px-4 rounded-lg transition" data-order-id="${order.id}">
                            <i class="fas fa-map-marker-alt mr-2"></i>Track Your Order
                        </button>
                        <button id="view-orders-btn" class="w-full bg-purple-500 hover:bg-purple-600 text-white py-3 px-4 rounded-lg transition">
                            <i class="fas fa-history mr-2"></i>View All Orders
                        </button>
                        <button id="continue-shopping-btn" class="w-full bg-gray-600 hover:bg-gray-700 text-white py-3 px-4 rounded-lg transition">
                            Continue Shopping
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `; 
    
    document.body.insertAdjacentHTML('beforeend', modalHtml); 
    
    // Setup confirmation modal events
    setupOrderConfirmationModal(order.id); 
}

/**
 * Sets up event listeners for the order confirmation modal.
 * @param {string} orderId - The ID of the confirmed order.
 */
function setupOrderConfirmationModal(orderId) { 
    const modal = document.getElementById('order-confirmation-modal'); 
    const trackOrderBtn = document.getElementById('track-order-btn'); 
    const viewOrdersBtn = document.getElementById('view-orders-btn'); 
    const continueShoppingBtn = document.getElementById('continue-shopping-btn'); 
    
    if (trackOrderBtn) { 
        trackOrderBtn.addEventListener('click', async () => { 
            if (modal) modal.remove();
            
            // Ensure orders are loaded before tracking
            await loadOrders();
            showOrderTrackingModal(orderId); 
        });
    }
    
    if (viewOrdersBtn) { 
        viewOrdersBtn.addEventListener('click', () => { 
            if (modal) modal.remove(); 
            showOrderHistoryModal(); 
        });
    }
    
    if (continueShoppingBtn) { 
        continueShoppingBtn.addEventListener('click', () => { 
            if (modal) modal.remove(); 
        });
    }
}

/**
 * Shows the order tracking modal for a specific order.
 * @param {string} orderId - The ID of the order to track.
 */
async function showOrderTrackingModal(orderId) { 
    // First try to find the order in the local orders array
    let order = orders.find(o => o.id === orderId || o.id === parseInt(orderId));
    
    // If not found locally, try to fetch from API
    if (!order) {
        try {
            console.log('Order not found locally, fetching from API...');
            
            // Try to fetch the specific order first
            const orderResponse = await fetch(`/api/orders/${orderId}`);
            if (orderResponse.ok) {
                const orderData = await orderResponse.json();
                if (orderData.success) {
                    order = orderData.order;
                    // Add to local orders array
                    const existingIndex = orders.findIndex(o => o.id === order.id);
                    if (existingIndex >= 0) {
                        orders[existingIndex] = order;
                    } else {
                        orders.push(order);
                    }
                }
            }
            
            // If still not found, try to reload all orders
            if (!order) {
                console.log('Specific order not found, reloading all orders...');
                await loadOrders();
                order = orders.find(o => o.id === orderId || o.id === parseInt(orderId));
            }
        } catch (error) {
            console.error('Error fetching order data:', error);
        }
    }
    
    if (!order) { 
        showMiniToast('Order not found. Please check your orders page.'); 
        return; 
    }
    
    const statusInfo = ORDER_STATUSES[order.status] || {
        emoji: '❓',
        label: 'Unknown',
        color: 'gray',
        description: 'Status unknown'
    };
    const progress = getOrderProgress(order.status); 
    
    const modalHtml = `
        <div id="order-tracking-modal" class="modal-overlay active">
            <div class="modal-container max-w-2xl">
                <div class="p-6">
                    <div class="flex justify-between items-center mb-6">
                        <h2 class="text-2xl font-bold text-white">Track Order</h2>
                        <button id="close-tracking-modal" class="close-btn text-2xl">&times;</button>
                    </div>
                    
                    <div class="bg-white bg-opacity-5 rounded-lg p-4 mb-6">
                        <div class="flex justify-between items-start">
                            <div>
                                <h3 class="text-xl font-bold text-white mb-1">${order.orderNumber}</h3>
                                <p class="text-blue-200">${order.restaurant.name}</p>
                                <p class="text-sm text-gray-400">Placed on ${new Date(order.createdAt).toLocaleString()}</p>
                            </div>
                            <div class="text-right">
                                <div class="text-2xl mb-1">${statusInfo.emoji}</div>
                                <div class="text-sm font-semibold text-${statusInfo.color}-400">${statusInfo.label}</div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="mb-6">
                        <div class="flex justify-between text-xs text-blue-200 mb-2">
                            <span>Order Placed</span>
                            <span>Preparing</span>
                            <span>Out for Delivery</span>
                            <span>Delivered</span>
                        </div>
                        <div class="w-full bg-gray-700 rounded-full h-2">
                            <div class="bg-blue-500 h-2 rounded-full transition-all duration-500" style="width: ${progress}%"></div>
                        </div>
                        <div class="text-center mt-2">
                            <span class="text-sm text-blue-200">${statusInfo.description}</span>
                        </div>
                    </div>
                    
                    ${order.status !== 'delivered' && order.status !== 'cancelled' ? `
                        <div class="bg-blue-500 bg-opacity-10 border border-blue-500 rounded-lg p-4 mb-6">
                            <div class="flex items-center">
                                <i class="fas fa-clock text-blue-400 mr-3"></i>
                                <div>
                                    <p class="font-semibold text-white">Estimated Delivery</p>
                                    <p class="text-blue-200">${new Date(order.estimatedDelivery).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                                </div>
                            </div>
                        </div>
                    ` : ''}
                    
                    <div class="mb-6">
                        <h4 class="font-semibold text-white mb-3">Order Items</h4>
                        <div class="space-y-2">
                            ${order.items.map(item => `
                                <div class="flex justify-between items-center bg-white bg-opacity-5 rounded-lg p-3">
                                    <div class="flex items-center">
                                        <img src="${item.image || 'https://placehold.co/50x50/121a28/a5f3eb?text=Item'}" alt="${item.name}" class="w-12 h-12 object-cover rounded-lg mr-3">
                                        <div>
                                            <p class="font-semibold text-white">${item.name}</p>
                                            <p class="text-sm text-blue-200">Qty: ${item.quantity}</p>
                                        </div>
                                    </div>
                                    <div class="text-white font-semibold">৳${item.price * item.quantity}</div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                    
                    <div class="bg-white bg-opacity-5 rounded-lg p-4 mb-6">
                        <div class="space-y-2">
                            <div class="flex justify-between">
                                <span class="text-blue-200">Subtotal:</span>
                                <span class="text-white">৳${order.pricing.subtotal}</span>
                            </div>
                            <div class="flex justify-between">
                                <span class="text-blue-200">Delivery Fee:</span>
                                <span class="text-white">৳${order.pricing.deliveryFee}</span>
                            </div>
                            <div class="border-t border-gray-600 pt-2">
                                <div class="flex justify-between font-bold">
                                    <span class="text-white">Total:</span>
                                    <span class="text-white">৳${order.pricing.total}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="mb-6">
                        <h4 class="font-semibold text-white mb-3">Order Status History</h4>
                        <div class="space-y-3">
                            ${order.tracking.statusHistory.slice().reverse().map(status => {
                                const statusInfo = ORDER_STATUSES[status.status] || {
                                    emoji: '❓',
                                    label: 'Unknown',
                                    color: 'gray',
                                    description: 'Status unknown'
                                };
                                return `
                                    <div class="flex items-center bg-white bg-opacity-5 rounded-lg p-3">
                                        <div class="text-2xl mr-3">${statusInfo.emoji}</div>
                                        <div class="flex-grow">
                                            <p class="font-semibold text-white">${statusInfo.label}</p>
                                            <p class="text-sm text-blue-200">${status.message}</p>
                                        </div>
                                        <div class="text-sm text-gray-400">
                                            ${new Date(status.timestamp).toLocaleTimeString()}
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                    
                    <div class="flex space-x-3">
                        ${order.status === 'pending' || order.status === 'confirmed' || order.status === 'preparing' ? `
                            <button id="cancel-order-btn" class="flex-1 bg-red-500 hover:bg-red-600 text-white py-2 px-4 rounded-lg transition" data-order-id="${order.id}">
                                <i class="fas fa-times mr-2"></i>Cancel Order
                            </button>
                        ` : ''}
                        <button id="refresh-tracking-btn" class="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded-lg transition" data-order-id="${order.id}">
                            <i class="fas fa-sync-alt mr-2"></i>Refresh Status
                        </button>
                        ${order.status === 'delivered' || order.status === 'cancelled' ? `
                            <button id="reorder-btn" class="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 px-4 rounded-lg transition" data-order-id="${order.id}">
                                <i class="fas fa-redo mr-2"></i>Reorder
                            </button>
                        ` : ''}
                    </div>
                </div>
            </div>
        </div>
    `; 
    
    document.body.insertAdjacentHTML('beforeend', modalHtml); 
    setupOrderTrackingModal(orderId); 
}

/**
 * Sets up event listeners for the order tracking modal.
 * @param {string} orderId - The ID of the order being tracked.
 */
function setupOrderTrackingModal(orderId) { 
    const modal = document.getElementById('order-tracking-modal'); 
    const closeBtn = document.getElementById('close-tracking-modal'); 
    const cancelBtn = document.getElementById('cancel-order-btn'); 
    const refreshBtn = document.getElementById('refresh-tracking-btn'); 
    const reorderBtn = document.getElementById('reorder-btn'); 
    
    if (closeBtn) closeBtn.addEventListener('click', () => { if (modal) modal.remove(); }); 
    if (modal) modal.addEventListener('click', (e) => { 
        if (e.target === modal) { if (modal) modal.remove(); } 
    });
    
    if (cancelBtn) { 
        cancelBtn.addEventListener('click', () => { 
            // Replace confirm with a custom modal if needed
            if (window.confirm('Are you sure you want to cancel this order?')) { 
                cancelOrder(orderId); 
                if (modal) modal.remove(); 
            }
        });
    }
    
    if (refreshBtn) { 
        refreshBtn.addEventListener('click', async () => { 
            // Show loading state
            refreshBtn.disabled = true;
            refreshBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Refreshing...';
            
            try {
                // Force reload orders from API before showing updated modal
                await loadOrders();
                
                // Update the modal content instead of recreating it
                updateOrderTrackingModal(orderId);
                showMiniToast('Order status refreshed'); 
            } catch (error) {
                console.error('Error refreshing order:', error);
                showMiniToast('Failed to refresh order status');
            } finally {
                // Restore button state
                refreshBtn.disabled = false;
                refreshBtn.innerHTML = '<i class="fas fa-sync-alt mr-2"></i>Refresh Status';
            }
        });
    }
    
    if (reorderBtn) { 
        reorderBtn.addEventListener('click', async () => { 
            await reorderItems(orderId); 
            if (modal) modal.remove(); 
        });
    }
}

/**
 * Shows the order history modal.
 */
function showOrderHistoryModal() { 
    console.log('showOrderHistoryModal called, isLoggedIn:', isLoggedIn);
    
    // Strong authentication check
    if (!isLoggedIn || isLoggedIn === false || isLoggedIn === 'false') {
        console.log('Blocking order history - user not authenticated');
        showMiniToast('Please login to view your orders');
        showAuthModal('login');
        return;
    }
    
    loadOrders(); // Ensure the latest orders are loaded
    if (orders.length === 0) { 
        showMiniToast('No orders found'); 
        return; 
    }
    
    const modalHtml = `
        <div id="order-history-modal" class="modal-overlay active">
            <div class="modal-container max-w-4xl">
                <div class="p-6">
                    <div class="flex justify-between items-center mb-6">
                        <h2 class="text-2xl font-bold text-white">Order History</h2>
                        <button id="close-history-modal" class="close-btn text-2xl">&times;</button>
                    </div>
                    
                    <div class="space-y-4 max-h-96 overflow-y-auto">
                        ${orders.map(order => {
                            const statusInfo = ORDER_STATUSES[order.status] || {
                                emoji: '❓',
                                label: 'Unknown',
                                color: 'gray',
                                description: 'Status unknown'
                            };
                            return `
                                <div class="order-history-item bg-white bg-opacity-5 rounded-lg p-4 border border-white border-opacity-10 hover:bg-opacity-10 transition cursor-pointer" data-order-id="${order.id}">
                                    <div class="flex justify-between items-start mb-3">
                                        <div>
                                            <h3 class="font-bold text-white">${order.orderNumber}</h3>
                                            <p class="text-blue-200">${order.restaurant.name}</p>
                                            <p class="text-sm text-gray-400">${new Date(order.createdAt).toLocaleDateString()} ${new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                                        </div>
                                        <div class="text-right">
                                            <div class="flex items-center mb-1">
                                                <span class="text-lg mr-2">${statusInfo.emoji}</span>
                                                <span class="text-sm font-semibold text-${statusInfo.color}-400">${statusInfo.label}</span>
                                            </div>
                                            <div class="text-white font-bold">৳${order.pricing.total}</div>
                                        </div>
                                    </div>
                                    
                                    <div class="flex items-center justify-between">
                                        <div class="text-sm text-blue-200">
                                            ${order.items.length} item${order.items.length > 1 ? 's' : ''}
                                        </div>
                                        <div class="space-x-2">
                                            <button class="track-order-btn bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm transition" data-order-id="${order.id}">
                                                Track
                                            </button>
                                            ${order.status === 'delivered' || order.status === 'cancelled' ? `
                                                <button class="reorder-btn bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded text-sm transition" data-order-id="${order.id}">
                                                    Reorder
                                                </button>
                                            ` : ''}
                                        </div>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            </div>
        </div>
    `; 
    
    document.body.insertAdjacentHTML('beforeend', modalHtml); 
    setupOrderHistoryModal(); 
}

/**
 * Sets up event listeners for the order history modal.
 */
function setupOrderHistoryModal() { 
    const modal = document.getElementById('order-history-modal'); 
    const closeBtn = document.getElementById('close-history-modal'); 
    
    if (closeBtn) closeBtn.addEventListener('click', () => { if (modal) modal.remove(); }); 
    if (modal) modal.addEventListener('click', (e) => { 
        if (e.target === modal) { if (modal) modal.remove(); } 
    });
    
    // Track order buttons
    document.querySelectorAll('.track-order-btn').forEach(btn => { 
        btn.addEventListener('click', (e) => { 
            e.stopPropagation(); 
            const orderId = e.target.getAttribute('data-order-id'); 
            if (modal) modal.remove(); 
            showOrderTrackingModal(orderId); 
        });
    });
    
    // Reorder buttons
    document.querySelectorAll('.reorder-btn').forEach(btn => { 
        btn.addEventListener('click', async (e) => { 
            e.stopPropagation(); 
            const orderId = e.target.getAttribute('data-order-id'); 
            await reorderItems(orderId); 
            if (modal) modal.remove(); 
        });
    });
    
    // Order item click to track
    document.querySelectorAll('.order-history-item').forEach(item => { 
        item.addEventListener('click', (e) => { 
            if (!e.target.closest('button')) { 
                const orderId = item.getAttribute('data-order-id'); 
                if (modal) modal.remove(); 
                showOrderTrackingModal(orderId); 
            }
        });
    });
}

/**
 * Gets the progress percentage for an order status.
 * @param {string} status - The current status of the order.
 * @returns {number} The progress percentage (0-100).
 */
function getOrderProgress(status) { 
    const progressMap = { 
        'pending': 10, 
        'confirmed': 25, 
        'preparing': 50, 
        'ready': 65, 
        'out_for_delivery': 85, 
        'delivered': 100, 
        'cancelled': 0 
    };
    return progressMap[status] || 0; 
}

/**
 * Cancels an order.
 * @param {string} orderId - The ID of the order to cancel.
 */
async function cancelOrder(orderId) { 
    try {
        const response = await fetch(`/api/orders/${orderId}/status`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                status: 'cancelled',
                message: 'Order cancelled by customer'
            })
        });
        
        const data = await response.json();
        if (data.success) {
            // Update local order object
            const orderIndex = orders.findIndex(o => o.id === orderId); 
            if (orderIndex !== -1) {
                orders[orderIndex].status = 'cancelled'; 
                orders[orderIndex].tracking.statusHistory.push({ 
                    status: 'cancelled', 
                    timestamp: new Date().toISOString(), 
                    message: 'Order cancelled by customer' 
                });
            }
            
            // If we're on the orders page, update the dashboard statistics
            if (window.location.pathname === '/orders') {
                // Reload the page to update the statistics
                window.location.reload();
            }
            
            showMiniToast('Order cancelled successfully'); 
        } else {
            showMiniToast('Failed to cancel order: ' + data.message); 
        }
    } catch (error) {
        console.error('Error cancelling order:', error);
        showMiniToast('Error cancelling order');
    }
}

/**
 * Reorders items from a past order by adding them to the current cart.
 * @param {string} orderId - The ID of the order to reorder from.
 */
/**
 * Simulates the progression of an order status.
 * @param {string} orderId - The ID of the order to simulate.
 */
async function startOrderStatusSimulation(orderId) { 
    console.log('startOrderStatusSimulation called, isLoggedIn:', isLoggedIn);
    
    // Only simulate order status for authenticated users
    if (!isLoggedIn || isLoggedIn === false || isLoggedIn === 'false') {
        console.log('Blocking order status simulation - user not authenticated');
        return;
    }
    
    const statusSequence = ['confirmed', 'preparing', 'ready', 'picked_up', 'delivered']; 
    let currentIndex = 0; 
    
    const updateStatus = async () => { 
        // Re-check authentication on each update
        if (!isLoggedIn || isLoggedIn === false || isLoggedIn === 'false') {
            console.log('Stopping order status simulation - user logged out');
            return;
        }
        
        if (currentIndex >= statusSequence.length) return; 
        
        const orderIndex = orders.findIndex(o => o.id === orderId); 
        if (orderIndex === -1 || orders[orderIndex].status === 'cancelled') return; // Stop simulation if order cancelled
        
        const newStatus = statusSequence[currentIndex]; 
        const message = ORDER_STATUSES[newStatus].description;
        
        try {
            // Update status in database
            const response = await fetch(`/api/orders/${orderId}/status`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    status: newStatus,
                    message: message
                })
            });
            
            const data = await response.json();
            if (data.success) {
                // Update local order object
                orders[orderIndex].status = newStatus;
                orders[orderIndex].tracking.statusHistory.push({
                    status: newStatus,
                    timestamp: new Date().toISOString(),
                    message: message
                });
                
                console.log(`Order ${orderId} status updated to ${newStatus}`);
            } else {
                console.error('Failed to update order status:', data.message);
            }
        } catch (error) {
            console.error('Error updating order status:', error);
        }
        
        currentIndex++; 
        
        // Schedule next status update (for demo purposes)
        if (currentIndex < statusSequence.length) { 
            setTimeout(updateStatus, Math.random() * 60000 + 30000); // 30-90 seconds
        }
    };
    
    // Start first status update after 10 seconds
    setTimeout(updateStatus, 10000); 
}

/**
 * Initializes order tracking and adds the order history button to the header.
 */
async function initializeOrderTracking() { 
    await loadOrders(); 
    // The event listener for orderHistoryBtn is now added in updateLoginStatus to ensure it's there only when logged in
}

/**
 * Initializes saved carts functionality.
 */
// --- Form Validation ---
function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); 
}

function validateLoginForm() {
    const emailInput = document.getElementById('login-email'); 
    const passwordInput = document.getElementById('login-password'); 
    const emailValue = emailInput.value.trim(); 
    const passwordValue = passwordInput.value.trim(); 
    
    clearErrorMessages(); 
    
    if (!emailValue) { 
        showError(emailInput, 'Email is required'); 
        return false; 
    } else if (!validateEmail(emailValue)) { 
        showError(emailInput, 'Please enter a valid email address'); 
        return false; 
    }
    
    if (!passwordValue) { 
        showError(passwordInput, 'Password is required'); 
        return false; 
    }
    
    return true; 
}

function validateSignupForm() {
    const nameInput = document.getElementById('signup-name'); 
    const emailInput = document.getElementById('signup-email'); 
    const passwordInput = document.getElementById('signup-password'); 
    const confirmPasswordInput = document.getElementById('signup-confirm-password'); 
    
    const nameValue = nameInput.value.trim(); 
    const emailValue = emailInput.value.trim(); 
    const passwordValue = passwordInput.value.trim(); 
    const confirmPasswordValue = confirmPasswordInput.value.trim(); 
    
    clearErrorMessages(); 
    
    if (!nameValue) { 
        showError(nameInput, 'Full name is required'); 
        return false; 
    }
    
    if (!emailValue) { 
        showError(emailInput, 'Email is required'); 
        return false; 
    } else if (!validateEmail(emailValue)) { 
        showError(emailInput, 'Please enter a valid email address'); 
        return false; 
    }
    
    if (!passwordValue) { 
        showError(passwordInput, 'Password is required'); 
        return false; 
    } else if (passwordValue.length < 6) { 
        showError(passwordInput, 'Password must be at least 6 characters'); 
        return false; 
    }
    
    if (!confirmPasswordValue) { 
        showError(confirmPasswordInput, 'Please confirm your password'); 
        return false; 
    } else if (passwordValue !== confirmPasswordValue) { 
        showError(confirmPasswordInput, 'Passwords do not match'); 
        return false; 
    }
    
    return true; 
}

/**
 * Displays an error message below an input field.
 * @param {HTMLElement} input - The input element to show the error for.
 * @param {string} message - The error message to display.
 */
function showError(input, message) { 
    const formGroup = input.parentElement; 
    
    let errorElement = formGroup.querySelector('.error-message'); 
    if (!errorElement) { 
        errorElement = document.createElement('div'); 
        errorElement.className = 'error-message text-red-500 text-xs mt-1'; 
        formGroup.appendChild(errorElement); 
    }
    
    errorElement.textContent = message; 
    input.classList.add('border-red-500'); 
}

/**
 * Clears all error messages from input fields.
 */
function clearErrorMessages() { 
    const errorMessages = document.querySelectorAll('.error-message'); 
    errorMessages.forEach(element => { 
        element.textContent = ''; 
    });
    
    const inputs = document.querySelectorAll('.input-field'); 
    inputs.forEach(input => { 
        input.classList.remove('border-red-500'); 
    });
}

// --- UI & Utility Functions ---

function showMiniToast(message) {
    const toast = document.createElement('div'); 
    toast.className = 'mini-toast'; 
    toast.textContent = message; 
    document.body.appendChild(toast); 
    setTimeout(() => { 
        toast.classList.add('active'); 
        setTimeout(() => { 
            if(document.body.contains(toast)) { 
                toast.classList.remove('active'); 
                setTimeout(() => { 
                    if(document.body.contains(toast)) document.body.removeChild(toast); 
                }, APP_CONFIG.ANIMATION_DURATION);
            }
        }, APP_CONFIG.TOAST_DURATION);
    }, 10);
}

// Make showMiniToast globally available
window.showMiniToast = showMiniToast;

function initLocationDropdown() {
    const deliveryAddressInput = document.getElementById('delivery-address'); 
    const locationDropdown = document.getElementById('location-dropdown'); 
    const areaSearchToggle = document.getElementById('area-search-toggle'); 
    const findFoodBtn = document.getElementById('find-food-btn');

    if (!deliveryAddressInput) return; 

    areaSearchToggle.addEventListener('click', (e) => { 
        e.stopPropagation(); 
        locationDropdown.classList.toggle('active'); 
    });

    document.querySelectorAll('.location-option').forEach(option => { 
        option.addEventListener('click', () => { 
            deliveryAddressInput.value = option.dataset.location; 
            locationDropdown.classList.remove('active'); 
        });
    });

    document.addEventListener('click', (e) => { 
        if (!e.target.closest('.relative') && locationDropdown.classList.contains('active')) { 
            locationDropdown.classList.remove('active'); 
        }
    });

    if (findFoodBtn) {
        findFoodBtn.addEventListener('click', () => {
            const location = deliveryAddressInput.value.trim();
            if (location) {
                window.location.href = `restaurants.html?location=${encodeURIComponent(location)}`;
            } else {
                showMiniToast('Please enter a delivery address.');
            }
        });
    }
}

/**
 * Creates an order object based on the current cart.
 * @returns {Object} The created order object.
 */
function createOrder() { 
    const orderId = generateOrderId(); 
    const now = new Date(); 
    
    const order = { 
        id: orderId, 
        orderNumber: `GG${orderId}`, 
        status: 'pending', 
        createdAt: now.toISOString(), 
        estimatedDelivery: new Date(now.getTime() + APP_CONFIG.ORDER_TIMEOUT * 60000).toISOString(), // minutes from now
        restaurant: { 
            id: cart[0].restaurantId, 
            name: cart[0].restaurantName 
        },
        items: cart.map(item => ({ 
            id: item.id, 
            name: item.name, 
            price: item.price, 
            quantity: item.quantity, 
            image: item.image 
        })),
        pricing: { 
            subtotal: cart.reduce((total, item) => total + (item.price * item.quantity), 0), 
            deliveryFee: APP_CONFIG.DELIVERY_FEE, 
            total: cart.reduce((total, item) => total + (item.price * item.quantity), 0) + APP_CONFIG.DELIVERY_FEE 
        },
        delivery: { 
            address: "Sample Address, Dhaka", // In real app, get from user
            phone: "+880 1XXX-XXXXXX", 
            instructions: "" 
        },
        tracking: { 
            statusHistory: [{ 
                status: 'pending', 
                timestamp: now.toISOString(), 
                message: 'Order placed successfully' 
            }]
        }
    };
    
    return order; 
}

/**
 * Updates the order tracking modal content without recreating it
 * @param {string} orderId - The ID of the order to update
 */
function updateOrderTrackingModal(orderId) {
    const modal = document.getElementById('order-tracking-modal');
    if (!modal) return;
    
    // Find the order in the updated orders array
    const order = orders.find(o => o.id === orderId || o.id === parseInt(orderId));
    if (!order) return;
    
    const statusInfo = ORDER_STATUSES[order.status] || {
        emoji: '❓',
        label: 'Unknown',
        color: 'gray',
        description: 'Status unknown'
    };
    const progress = getOrderProgress(order.status);
    
    // Update status display
    const statusEmoji = modal.querySelector('.text-2xl.mb-1');
    const statusLabel = modal.querySelector('.text-sm.font-semibold');
    if (statusEmoji) statusEmoji.textContent = statusInfo.emoji;
    if (statusLabel) {
        statusLabel.textContent = statusInfo.label;
        statusLabel.className = `text-sm font-semibold text-${statusInfo.color}-400`;
    }
    
    // Update progress bar
    const progressBar = modal.querySelector('.bg-blue-500.h-2.rounded-full');
    if (progressBar) {
        progressBar.style.width = `${progress}%`;
    }
    
    // Update status description
    const statusDescription = modal.querySelector('.text-sm.text-blue-200');
    if (statusDescription) {
        statusDescription.textContent = statusInfo.description;
    }
    
    // Update estimated delivery time section
    const estimatedDeliverySection = modal.querySelector('.bg-blue-500.bg-opacity-10');
    if (order.status === 'delivered' || order.status === 'cancelled') {
        if (estimatedDeliverySection) {
            estimatedDeliverySection.style.display = 'none';
        }
    } else {
        if (estimatedDeliverySection) {
            estimatedDeliverySection.style.display = 'block';
            const timeElement = estimatedDeliverySection.querySelector('.text-blue-200');
            if (timeElement) {
                timeElement.textContent = new Date(order.estimatedDelivery).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            }
        }
    }
    
    // Update status history
    const statusHistoryContainer = modal.querySelector('.space-y-3');
    if (statusHistoryContainer && order.tracking && order.tracking.statusHistory) {
        statusHistoryContainer.innerHTML = order.tracking.statusHistory.slice().reverse().map(status => {
            const statusInfo = ORDER_STATUSES[status.status] || {
                emoji: '❓',
                label: 'Unknown',
                color: 'gray',
                description: 'Status unknown'
            };
            return `
                <div class="flex items-center bg-white bg-opacity-5 rounded-lg p-3">
                    <div class="text-2xl mr-3">${statusInfo.emoji}</div>
                    <div class="flex-grow">
                        <p class="font-semibold text-white">${statusInfo.label}</p>
                        <p class="text-sm text-blue-200">${status.message}</p>
                    </div>
                    <div class="text-sm text-gray-400">
                        ${new Date(status.timestamp).toLocaleTimeString()}
                    </div>
                </div>
            `;
        }).join('');
    }
    
    // Update action buttons
    const actionButtons = modal.querySelector('.flex.space-x-3');
    if (actionButtons) {
        let buttonsHtml = '';
        
        if (order.status === 'pending' || order.status === 'confirmed' || order.status === 'preparing') {
            buttonsHtml += `
                <button id="cancel-order-btn" class="flex-1 bg-red-500 hover:bg-red-600 text-white py-2 px-4 rounded-lg transition" data-order-id="${order.id}">
                    <i class="fas fa-times mr-2"></i>Cancel Order
                </button>
            `;
        }
        
        buttonsHtml += `
            <button id="refresh-tracking-btn" class="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded-lg transition" data-order-id="${order.id}">
                <i class="fas fa-sync-alt mr-2"></i>Refresh Status
            </button>
        `;
        
        if (order.status === 'delivered' || order.status === 'cancelled') {
            buttonsHtml += `
                <button id="reorder-btn" class="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 px-4 rounded-lg transition" data-order-id="${order.id}">
                    <i class="fas fa-redo mr-2"></i>Reorder
                </button>
            `;
        }
        
        actionButtons.innerHTML = buttonsHtml;
        
        // Re-setup event listeners for updated buttons
        setupOrderTrackingModal(orderId);
    }
}
