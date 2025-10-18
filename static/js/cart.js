// --- Cart Management Module ---
// This module handles all cart-related functionality including:
// - Cart state management (add, remove, update items)
// - Cart persistence (database via API)
// - Restaurant switching logic
// - Checkout process
// - Cart UI updates
// - Saved carts functionality
// - Add to cart button setup
// - Authentication-required cart access

// Cart state variables
let cart = [];
let savedCarts = {}; // Store multiple restaurant carts

/**
 * Clears any legacy localStorage cart and order data from the old system
 */
function clearLegacyCartData() {
    console.log('Legacy cart data cleanup - no longer using localStorage');
    
    // Clear the in-memory orders array if user is not logged in
    if (!isLoggedIn || isLoggedIn === false || isLoggedIn === 'false') {
        if (typeof orders !== 'undefined') {
            console.log('Clearing in-memory orders for non-authenticated user');
            orders.length = 0; // Clear the array
        }
    }
}

/**
 * Initializes the cart functionality
 */
function initializeCart() {
    // Clear any legacy localStorage cart data first
    clearLegacyCartData();
    
    // Clear cart array to ensure fresh start
    cart = [];
    savedCarts = {};
    
    const cartButton = document.getElementById('cart-button'); 
    const cartModal = document.getElementById('cart-modal'); 
    const cartOverlay = document.getElementById('cart-overlay'); 
    const closeCartBtn = document.getElementById('close-cart'); 
    const checkoutBtn = document.getElementById('checkout-btn'); 

    console.log('Cart elements found:');
    console.log('cartButton:', cartButton);
    console.log('cartModal:', cartModal);
    console.log('cartOverlay:', cartOverlay);
    console.log('closeCartBtn:', closeCartBtn);
    console.log('checkoutBtn:', checkoutBtn);

    if (cartButton) cartButton.addEventListener('click', openCart); 
    if (closeCartBtn) closeCartBtn.addEventListener('click', closeCartFunc); 
    if (cartOverlay) cartOverlay.addEventListener('click', closeCartFunc); 
    if (checkoutBtn) {
        console.log('Checkout button found, attaching event listener');
        checkoutBtn.addEventListener('click', async () => {
            console.log('Checkout button clicked!');
            console.log('Button element:', checkoutBtn);
            console.log('Button disabled state:', checkoutBtn.disabled);
            
            // Disable button and show loading state
            checkoutBtn.disabled = true;
            const originalText = checkoutBtn.textContent;
            checkoutBtn.textContent = 'Processing...';
            
            console.log('Button disabled, starting checkout process...');
            
            try {
                await processCheckout();
                console.log('processCheckout completed successfully');
            } catch (error) {
                console.error('Error in processCheckout:', error);
                showMiniToast('An error occurred during checkout');
            } finally {
                // Re-enable button and restore text
                console.log('Re-enabling button and restoring text');
                checkoutBtn.disabled = false;
                checkoutBtn.textContent = originalText;
            }
        });
    } else {
        console.warn('Checkout button not found!');
    } 

    // Load cart from database if user is logged in
    if (isLoggedIn) {
        console.log('User is logged in, loading cart from database');
        loadCartFromDatabase();
    } else {
        console.log('User not logged in, showing empty cart');
        updateCartUI(); // Show empty cart
    }

    updateCartButtonVisibility();
}

/**
 * Opens the cart modal
 */
function openCart() {
    if (!isLoggedIn) {
        showMiniToast('Please login to view your cart');
        showAuthModal('login');
        return;
    }
    document.getElementById('cart-modal').classList.add('active'); 
    document.getElementById('cart-overlay').classList.add('active'); 
}

/**
 * Closes the cart modal
 */
function closeCartFunc() {
    document.getElementById('cart-modal').classList.remove('active'); 
    document.getElementById('cart-overlay').classList.remove('active'); 
}

/**
 * Adds an item to the current cart, handling restaurant switches.
 * @param {Object} item - The item object to add.
 * @param {number} restaurantId - The ID of the restaurant the item belongs to.
 * @param {string} restaurantName - The name of the restaurant.
 */
function addItemToCart(item, restaurantId, restaurantName) { 
    console.log('addItemToCart called, isLoggedIn:', isLoggedIn);
    
    // Strong authentication check
    if (!isLoggedIn || isLoggedIn === false || isLoggedIn === 'false') {
        console.log('User not authenticated, blocking cart operation');
        showMiniToast('Please login to add items to cart');
        showAuthModal('login');
        return;
    }

    console.log('User authenticated, proceeding with cart operation');

    // Check if cart has items from different restaurant
    if (cart.length > 0 && cart[0].restaurantId !== restaurantId) { 
        showRestaurantSwitchModal(item, restaurantId, restaurantName); 
        return; 
    }
    
    addToCurrentCart(item, restaurantId, restaurantName); 
}

/**
 * Adds an item to the current cart directly (without restaurant switch check).
 * @param {Object} item - The item object to add.
 * @param {number} restaurantId - The ID of the restaurant the item belongs to.
 * @param {string} restaurantName - The name of the restaurant.
 */
async function addToCurrentCart(item, restaurantId, restaurantName) { 
    console.log('addToCurrentCart called, isLoggedIn:', isLoggedIn);
    
    // Strong authentication check before modifying cart
    if (!isLoggedIn || isLoggedIn === false || isLoggedIn === 'false') {
        console.log('Blocking cart modification - user not authenticated');
        showMiniToast('Please login to add items to cart');
        showAuthModal('login');
        return;
    }
    
    // Create the new cart state in memory (but don't commit yet)
    let newCart = [...cart];
    
    // Check if item already in cart
    const existingItemIndex = newCart.findIndex(i => i.id === item.id); 
    
    if (existingItemIndex !== -1) { 
        newCart[existingItemIndex].quantity += 1; 
    } else {
        newCart.push({ 
            id: item.id, 
            name: item.name, 
            price: item.price, 
            quantity: 1, 
            image: item.image, 
            restaurantId: restaurantId, 
            restaurantName: restaurantName 
        });
    }
    
    // Try to save to database first
    const saveSuccess = await saveCartToDatabase(newCart);
    
    if (saveSuccess) {
        // Only update local cart if database save was successful
        cart = newCart;
        updateCartUI(); 
        
        // Show feedback and bounce animation
        const cartButton = document.getElementById('cart-button'); 
        if (cartButton) { 
            cartButton.classList.add('animate-bounce'); 
            setTimeout(() => { 
                cartButton.classList.remove('animate-bounce'); 
            }, 1000); 
        }
        showMiniToast(`${item.name} added to cart!`); 
    } else {
        console.log('Failed to save cart to database, not updating local cart');
    }
}

/**
 * Updates the quantity of an item in the cart.
 * @param {string} itemId - The ID of the item to update.
 * @param {number} change - The amount to change the quantity by (e.g., 1 or -1).
 */
async function updateItemQuantity(itemId, change) { 
    console.log('updateItemQuantity called, isLoggedIn:', isLoggedIn);
    
    // Strong authentication check
    if (!isLoggedIn || isLoggedIn === false || isLoggedIn === 'false') {
        console.log('Blocking cart modification - user not authenticated');
        showMiniToast('Please login to modify cart');
        showAuthModal('login');
        return;
    }
    
    const itemIndex = cart.findIndex(item => item.id === itemId); 
    
    if (itemIndex === -1) return; 
    
    // Create new cart state (but don't commit yet)
    let newCart = [...cart];
    newCart[itemIndex].quantity += change; 
    
    if (newCart[itemIndex].quantity <= 0) { 
        newCart.splice(itemIndex, 1); 
    }
    
    // Try to save to database first
    const saveSuccess = await saveCartToDatabase(newCart);
    
    if (saveSuccess) {
        // Only update local cart if database save was successful
        cart = newCart;
        updateCartUI(); 
    } else {
        console.log('Failed to save cart to database, not updating local cart');
    }
}

/**
 * Updates the cart UI including count, items, and totals
 */
function updateCartUI() {
    const cartCount = document.getElementById('cart-count'); 
    const cartItemsEl = document.getElementById('cart-items'); 
    const cartSubtotalEl = document.getElementById('cart-subtotal'); 
    const cartTotalEl = document.getElementById('cart-total'); 
    
    if (!cartCount || !cartItemsEl || !cartSubtotalEl || !cartTotalEl) { 
        console.error("Missing cart UI elements"); 
        return; 
    }

    cartCount.textContent = cart.reduce((total, item) => total + item.quantity, 0); 
    cartItemsEl.innerHTML = ''; // Clear previous items

    if (cart.length === 0) { 
        cartItemsEl.innerHTML = '<p class="text-center text-blue-200 py-4">Your cart is empty</p>'; 
        cartSubtotalEl.textContent = '৳0'; 
        cartTotalEl.textContent = `৳${APP_CONFIG.DELIVERY_FEE}`; // Delivery fee only 
        return; 
    }

    // Add restaurant header for the current cart
    const restaurantHeader = document.createElement('div'); 
    restaurantHeader.className = 'mb-4 pb-3 border-b border-gray-700'; 
    restaurantHeader.innerHTML = `
        <div class="flex items-center justify-between">
            <div class="flex items-center">
                <i class="fas fa-store text-blue-500 mr-2"></i>
                <span class="font-semibold text-white">${cart[0].restaurantName}</span>
            </div>
            <button id="save-current-cart-btn" class="bg-purple-500 hover:bg-purple-600 text-white px-3 py-1 rounded text-sm transition">
                <i class="fas fa-save mr-1"></i>Save
            </button>
        </div>
    `; 
    cartItemsEl.appendChild(restaurantHeader); 

    // Add save cart functionality
    const saveCurrentCartBtn = document.getElementById('save-current-cart-btn'); 
    if (saveCurrentCartBtn) { 
        saveCurrentCartBtn.addEventListener('click', () => { 
            saveCurrentCartAsDraft(); 
            showMiniToast('Cart saved!'); 
        });
    }

    let subtotal = 0; 
    
    cart.forEach(item => { 
        const itemTotal = item.price * item.quantity; 
        subtotal += itemTotal; 
        const itemElement = document.createElement('div'); 
        itemElement.className = 'cart-item'; 
        itemElement.innerHTML = `
            <img src="${item.image || 'https://placehold.co/50x50/121a28/a5f3eb?text=Item'}" alt="${item.name}">
            <div class="cart-item-details">
                <p class="font-semibold text-white">${item.name}</p>
                <p class="text-blue-200 text-sm">৳${item.price}</p>
            </div>
            <div class="cart-item-controls">
                <button class="quantity-btn decrease-btn" data-item-id="${item.id}">-</button>
                <div class="cart-item-quantity">${item.quantity}</div>
                <button class="quantity-btn increase-btn" data-item-id="${item.id}">+</button>
            </div>
        `; 
        cartItemsEl.appendChild(itemElement); 
    });

    cartSubtotalEl.textContent = `৳${subtotal}`; 
    cartTotalEl.textContent = `৳${subtotal + APP_CONFIG.DELIVERY_FEE}`; 

    cartItemsEl.querySelectorAll('.increase-btn, .decrease-btn').forEach(button => { 
        button.addEventListener('click', async (e) => { 
            await updateItemQuantity(e.target.dataset.itemId, e.target.classList.contains('increase-btn') ? 1 : -1); 
        });
    });
}

/**
 * Shows a modal to prompt the user about switching restaurants when adding items.
 * @param {Object} newItem - The new item attempting to be added.
 * @param {number} newRestaurantId - The ID of the new restaurant.
 * @param {string} newRestaurantName - The name of the new restaurant.
 */
function showRestaurantSwitchModal(newItem, newRestaurantId, newRestaurantName) { 
    const currentRestaurantName = cart[0].restaurantName; 
    const cartValue = cart.reduce((total, item) => total + (item.price * item.quantity), 0); 
    
    // Create modal HTML
    const modalHtml = `
        <div id="restaurant-switch-modal" class="modal-overlay active">
            <div class="modal-container">
                <div class="p-6">
                    <div class="text-center mb-6">
                        <i class="fas fa-store-alt text-4xl text-yellow-400 mb-4"></i>
                        <h2 class="text-2xl font-bold text-white mb-2">Switch Restaurant?</h2>
                        <p class="text-blue-200">You have items from <strong>${currentRestaurantName}</strong> in your cart</p>
                    </div>
                    
                    <div class="bg-red-500 bg-opacity-10 border border-red-500 rounded-lg p-4 mb-6">
                        <h3 class="font-semibold text-red-400 mb-2">Current Cart (${currentRestaurantName})</h3>
                        <div class="space-y-2 mb-3">
                            ${cart.map(item => `
                                <div class="flex justify-between text-sm">
                                    <span>${item.quantity}x ${item.name}</span>
                                    <span>৳${item.price * item.quantity}</span>
                                </div>
                            `).join('')}
                        </div>
                        <div class="border-t border-red-400 pt-2">
                            <div class="flex justify-between font-semibold">
                                <span>Total Value:</span>
                                <span>৳${cartValue}</span>
                            </div>
                        </div>
                    </div>

                    <div class="bg-green-500 bg-opacity-10 border border-green-500 rounded-lg p-4 mb-6">
                        <h3 class="font-semibold text-green-400 mb-2">Adding from ${newRestaurantName}</h3>
                        <div class="flex justify-between text-sm">
                            <span>${newItem.name}</span>
                            <span>৳${newItem.price}</span>
                        </div>
                    </div>
                    
                    <div class="space-y-3">
                        <button id="save-and-switch-btn" class="w-full bg-blue-500 hover:bg-blue-600 text-white py-3 px-4 rounded-lg transition flex items-center justify-center">
                            <i class="fas fa-save mr-2"></i>Save Current Cart & Switch to ${newRestaurantName}
                        </button>
                        
                        <button id="clear-and-switch-btn" class="w-full bg-yellow-500 hover:bg-yellow-600 text-white py-3 px-4 rounded-lg transition flex items-center justify-center">
                            <i class="fas fa-trash-alt mr-2"></i>Clear Cart & Switch to ${newRestaurantName}
                        </button>
                        
                        <button id="cancel-switch-btn" class="w-full bg-gray-600 hover:bg-gray-700 text-white py-3 px-4 rounded-lg transition">
                            Cancel - Stay with ${currentRestaurantName}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `; 
    
    // Add modal to page
    document.body.insertAdjacentHTML('beforeend', modalHtml); 
    
    // Add event listeners
    setupRestaurantSwitchModal(newItem, newRestaurantId, newRestaurantName); 
}

/**
 * Sets up event listeners for the restaurant switch modal.
 * @param {Object} newItem - The new item attempting to be added.
 * @param {number} newRestaurantId - The ID of the new restaurant.
 * @param {string} newRestaurantName - The name of the new restaurant.
 */
function setupRestaurantSwitchModal(newItem, newRestaurantId, newRestaurantName) { 
    const modal = document.getElementById('restaurant-switch-modal'); 
    const saveAndSwitchBtn = document.getElementById('save-and-switch-btn'); 
    const clearAndSwitchBtn = document.getElementById('clear-and-switch-btn'); 
    const cancelSwitchBtn = document.getElementById('cancel-switch-btn'); 
    
    // Save current cart and switch
    if (saveAndSwitchBtn) { 
        saveAndSwitchBtn.addEventListener('click', async () => { 
            await saveCurrentCartAsDraft(); 
            await clearCurrentCart(); 
            await addToCurrentCart(newItem, newRestaurantId, newRestaurantName); 
            closeRestaurantSwitchModal(); 
            showMiniToast(`Saved previous cart! Added ${newItem.name} from ${newRestaurantName}`); 
        });
    }
    
    // Clear current cart and switch
    if (clearAndSwitchBtn) { 
        clearAndSwitchBtn.addEventListener('click', async () => { 
            await clearCurrentCart(); 
            await addToCurrentCart(newItem, newRestaurantId, newRestaurantName); 
            closeRestaurantSwitchModal(); 
            showMiniToast(`Cart cleared! Added ${newItem.name} from ${newRestaurantName}`); 
        });
    }
    
    // Cancel switch
    if (cancelSwitchBtn) { 
        cancelSwitchBtn.addEventListener('click', () => { 
            closeRestaurantSwitchModal(); 
        });
    }
    
    // Close on overlay click
    if (modal) { 
        modal.addEventListener('click', (e) => { 
            if (e.target === modal) { 
                closeRestaurantSwitchModal(); 
            }
        });
    }
}

/**
 * Closes the restaurant switch modal.
 */
function closeRestaurantSwitchModal() { 
    const modal = document.getElementById('restaurant-switch-modal'); 
    if (modal) { 
        modal.remove(); 
    }
}

/**
 * Saves the current cart as a draft in database.
 */
async function saveCurrentCartAsDraft() { 
    if (cart.length === 0 || !isLoggedIn) return; 
    
    const restaurantId = cart[0].restaurantId; 
    const restaurantName = cart[0].restaurantName; 
    
    const cartData = { 
        restaurantId: restaurantId, 
        restaurantName: restaurantName, 
        items: [...cart], 
        savedAt: new Date().toISOString(), 
        total: cart.reduce((total, item) => total + (item.price * item.quantity), 0) 
    };        try {
        const response = await fetch('/api/cart/save-draft', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ 
                restaurant_id: restaurantId,
                cart_data: cartData
            })
        });
        
        const data = await response.json();
        
        // Check for authentication errors
        if (response.status === 401 || data.error === 'AUTHENTICATION_REQUIRED') {
            console.log('Save cart draft failed: Authentication required');
            showMiniToast('Please login to save cart');
            showAuthModal('login');
            return;
        }
        
        if (data.success) {
            savedCarts[restaurantId] = cartData;
        } else {
            console.error('Failed to save cart draft:', data.message);
            showMiniToast('Failed to save cart draft');
        }
    } catch (error) {
        console.error('Error saving cart draft:', error);
        showMiniToast('Failed to save cart draft');
    }
}

/**
 * Clears the current cart.
 */
async function clearCurrentCart() { 
    console.log('clearCurrentCart called, isLoggedIn:', isLoggedIn);
    
    // Strong authentication check
    if (!isLoggedIn || isLoggedIn === false || isLoggedIn === 'false') {
        console.log('Blocking cart clear - user not authenticated');
        showMiniToast('Please login to manage cart');
        showAuthModal('login');
        return;
    }
    
    // Try to save empty cart to database first
    const saveSuccess = await saveCartToDatabase([]);
    
    if (saveSuccess) {
        // Only update local cart if database save was successful
        cart = []; 
        updateCartUI(); 
    } else {
        console.log('Failed to clear cart in database, not updating local cart');
    }
}

/**
 * Saves cart to database via API
 * @param {Array} cartData - Optional cart data to save (defaults to current cart)
 * @returns {boolean} - True if save was successful, false otherwise
 */
async function saveCartToDatabase(cartData = null) {
    if (!isLoggedIn) {
        console.log('Not saving cart - user not logged in');
        return false;
    }
    
    const cartToSave = cartData || cart;
    
    try {
        const response = await fetch('/api/cart/save', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ cart_items: cartToSave })
        });
        
        const data = await response.json();
        
        // Check for authentication errors
        if (response.status === 401 || data.error === 'AUTHENTICATION_REQUIRED') {
            console.log('Cart save failed: Authentication required');
            showMiniToast('Please login to save cart');
            showAuthModal('login');
            return false;
        }
        
        if (!data.success) {
            console.error('Failed to save cart:', data.message);
            showMiniToast('Failed to save cart to server');
            return false;
        }
        
        return true;
    } catch (error) {
        console.error('Error saving cart:', error);
        showMiniToast('Failed to save cart to server');
        return false;
    }
}

/**
 * Loads cart from database via API
 */
async function loadCartFromDatabase() {
    if (!isLoggedIn) {
        cart = [];
        updateCartUI();
        return;
    }
    
    try {
        const response = await fetch('/api/cart/load');
        const data = await response.json();
        
        // Check for authentication errors
        if (response.status === 401 || data.error === 'AUTHENTICATION_REQUIRED') {
            console.log('Cart load failed: Authentication required');
            cart = [];
            updateCartUI();
            return;
        }
        
        if (data.success) {
            cart = data.cart_items || [];
        } else {
            console.error('Failed to load cart:', data.message);
            cart = [];
        }
    } catch (error) {
        console.error('Error loading cart:', error);
        cart = [];
    }
    
    updateCartUI();
}

/**
 * Loads saved carts from database via API
 */
async function loadSavedCartsFromDatabase() {
    if (!isLoggedIn) {
        savedCarts = {};
        return;
    }
    
    try {
        const response = await fetch('/api/cart/saved');
        const data = await response.json();
        
        // Check for authentication errors
        if (response.status === 401 || data.error === 'AUTHENTICATION_REQUIRED') {
            console.log('Saved carts load failed: Authentication required');
            savedCarts = {};
            return;
        }
        
        if (data.success) {
            savedCarts = data.saved_carts || {};
        } else {
            console.error('Failed to load saved carts:', data.message);
            savedCarts = {};
        }
    } catch (error) {
        console.error('Error loading saved carts:', error);
        savedCarts = {};
    }
}

/**
 * Initializes saved carts functionality.
 */
function initializeSavedCarts() { 
    loadSavedCartsFromDatabase(); 
}

/**
 * Processes the checkout flow
 */
async function processCheckout() {
    console.log('processCheckout called, isLoggedIn:', isLoggedIn);
    console.log('Cart contents:', cart);
    
    if (cart.length === 0) { 
        console.log('Cart is empty, showing toast');
        showMiniToast('Your cart is empty!'); 
        return; 
    }
    
    // Strong authentication check
    if (!isLoggedIn || isLoggedIn === false || isLoggedIn === 'false') { 
        console.log('Blocking checkout - user not authenticated');
        showMiniToast('Please login to checkout'); 
        closeCartFunc(); 
        showAuthModal('login'); 
        return; 
    }
    
    console.log('User authenticated, proceeding with checkout');
    
    // Calculate totals
    const subtotal = cart.reduce((total, item) => total + (item.price * item.quantity), 0);
    const deliveryFee = 60; // Fixed delivery fee
    const total = subtotal + deliveryFee;
    
    // Prepare order data for backend API
    const orderData = {
        restaurant_id: cart[0].restaurantId,
        items: cart.map(item => ({
            id: item.id,
            quantity: item.quantity,
            price: item.price
        })),
        total_amount: total,
        delivery_fee: deliveryFee,
        delivery_address: "Sample Address, Dhaka", // In real app, get from user
        phone: "+880 1XXX-XXXXXX",
        notes: ''
    };

    try {
        // Show loading feedback
        console.log('About to show loading toast');
        showMiniToast('Placing your order...');
        
        console.log('Preparing to send order data:', orderData);
        
        // Create order using backend API
        const response = await fetch('/api/orders', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(orderData)
        });

        console.log('Response received:', response);
        console.log('Response status:', response.status);
        console.log('Response ok:', response.ok);

        const result = await response.json();
        console.log('Order creation result:', result);
        
        if (result.success) {
            console.log('Order created successfully!');
            // Order created successfully by backend
            const backendOrder = result.order;
            
            console.log('Backend order data:', backendOrder);
            
            // Transform backend order to frontend format
            const order = {
                id: backendOrder.id,
                orderNumber: backendOrder.order_number,
                status: backendOrder.status,
                createdAt: backendOrder.created_at,
                estimatedDelivery: backendOrder.estimated_delivery,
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
                    subtotal: subtotal,
                    deliveryFee: deliveryFee,
                    total: backendOrder.total_amount
                },
                delivery: {
                    address: orderData.delivery_address,
                    phone: orderData.phone,
                    instructions: orderData.notes
                }
            };
            
            console.log('Transformed order for frontend:', order);
            
            // Reload orders to get the latest data
            console.log('About to reload orders...');
            if (typeof loadOrders === 'function') {
                console.log('loadOrders function exists, calling it');
                await loadOrders();
            } else {
                console.log('loadOrders function not found');
            }
            
            // Show order confirmation
            console.log('About to show order confirmation');
            showOrderConfirmation(order); 
            
            // Clear cart after successful order
            console.log('About to clear cart');
            await clearCurrentCart();
            console.log('About to close cart');
            closeCartFunc();
        } else {
            console.log('Order creation failed:', result);
            throw new Error(result.message || 'Failed to create order');
        }
    } catch (error) {
        console.error('Error creating order:', error);
        console.error('Error details:', error.message);
        console.error('Error stack:', error.stack);
        showMiniToast('Failed to place order. Please try again.');
        return;
    }
}

/**
 * Clears cart and orders on logout
 */
function clearCartOnLogout() {
    cart = []; 
    savedCarts = {};
    updateCartUI(); 
    updateCartButtonVisibility();
    
    // Clear orders on logout
    if (typeof orders !== 'undefined') {
        console.log('Clearing orders on logout');
        orders.length = 0; // Clear the orders array
        // No longer using localStorage - orders are managed server-side
    }
}

/**
 * Reorders items from a past order by adding them to the current cart.
 * @param {string} orderId - The ID of the order to reorder from.
 */
async function reorderItems(orderId) { 
    console.log('reorderItems called, isLoggedIn:', isLoggedIn);
    
    // Strong authentication check
    if (!isLoggedIn || isLoggedIn === false || isLoggedIn === 'false') {
        console.log('Blocking reorder - user not authenticated');
        showMiniToast('Please login to reorder items');
        showAuthModal('login');
        return;
    }
    
    // Note: orders array is in main.js scope, we'll need to access it globally
    const order = orders.find(o => o.id === orderId); 
    if (!order) return; 
    
    // Confirm before replacing current cart
    if (cart.length > 0) { 
        // Replace with custom modal if needed, currently using browser confirm
        if (!window.confirm(`Your current cart has items from ${cart[0].restaurantName}. Do you want to clear it and reorder from ${order.restaurant.name}?`)) { 
            return; 
        }
        await clearCurrentCart(); // Use async clear
    }
    
    // Add items to cart (addItemToCart already handles authentication, saving, and UI updates)
    for (const item of order.items) {
        await addToCurrentCart(item, order.restaurant.id, order.restaurant.name);
    }
    
    showMiniToast(`${order.items.length} items added to cart from previous order!`); 
}

/**
 * Refreshes cart data after login - loads from database
 */
function refreshCartAfterLogin() {
    if (isLoggedIn) {
        loadCartFromDatabase();
        loadSavedCartsFromDatabase();
        updateCartButtonVisibility();
    }
}

// Setup add to cart buttons for single restaurant pages
function setupAddToCartButtons() {
    document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            console.log('Add to cart button clicked, isLoggedIn:', isLoggedIn);
            
            // Strong authentication check
            if (!isLoggedIn || isLoggedIn === false || isLoggedIn === 'false') {
                console.log('Blocking add to cart - user not authenticated');
                showMiniToast('Please login to add items to cart');
                showAuthModal('login');
                return;
            }
            
            console.log('User authenticated, proceeding with add to cart');
            
            const itemId = btn.getAttribute('data-item-id');
            const itemName = btn.getAttribute('data-item-name');
            const itemPrice = parseInt(btn.getAttribute('data-item-price'));
            const itemImage = btn.getAttribute('data-item-image');
            
            const item = {
                id: itemId,
                name: itemName,
                price: itemPrice,
                image: itemImage
            };
            
            // Use currentRestaurantInfo for adding to cart
            if (currentRestaurantInfo) {
                addItemToCart(item, currentRestaurantInfo.id, currentRestaurantInfo.name);
            } else {
                console.error("currentRestaurantInfo is not set. Cannot add to cart.");
                showMiniToast("Error: Could not add item to cart.");
            }
        });
    });
}

/**
 * Updates cart button visibility and add-to-cart button states based on login status
 */
function updateCartButtonVisibility() {
    console.log('Updating cart visibility, isLoggedIn:', isLoggedIn);
    
    // Handle main cart button
    const cartButton = document.getElementById('cart-button');
    if (cartButton) {
        if (isLoggedIn && isLoggedIn !== false && isLoggedIn !== 'false') {
            cartButton.style.display = 'block';
        } else {
            cartButton.style.display = 'none';
        }
    }
    
    // Handle add-to-cart buttons
    const addToCartButtons = document.querySelectorAll('.add-to-cart-btn');
    addToCartButtons.forEach(btn => {
        if (isLoggedIn && isLoggedIn !== false && isLoggedIn !== 'false') {
            btn.disabled = false;
            btn.style.opacity = '1';
            btn.style.cursor = 'pointer';
            btn.title = '';
        } else {
            btn.disabled = true;
            btn.style.opacity = '0.5';
            btn.style.cursor = 'not-allowed';
            btn.title = 'Please login to add items to cart';
        }
    });
}

// Global error handler for debugging
window.addEventListener('error', function(event) {
    console.error('Global error caught:', event.error);
    console.error('Error message:', event.message);
    console.error('Error filename:', event.filename);
    console.error('Error lineno:', event.lineno);
    console.error('Error colno:', event.colno);
    showMiniToast('An error occurred: ' + event.message);
});

// Handle unhandled promise rejections
window.addEventListener('unhandledrejection', function(event) {
    console.error('Unhandled promise rejection:', event.reason);
    showMiniToast('Promise rejection: ' + event.reason);
});
