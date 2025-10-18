/**
 * Orders Management JavaScript
 * Handles order filtering, tracking, actions, and modal displays
 */

document.addEventListener('DOMContentLoaded', function() {
    // Order filtering functionality
    const statusFilter = document.getElementById('status-filter');
    const dateFilter = document.getElementById('date-filter');
    const searchInput = document.getElementById('search-orders');
    const applyFiltersBtn = document.getElementById('apply-order-filters');
    const orderCards = document.querySelectorAll('.order-card');
    const noResults = document.getElementById('no-results');
    const ordersContainer = document.getElementById('orders-container');
    
    function filterOrders() {
        const statusValue = statusFilter.value.toLowerCase();
        const dateValue = dateFilter.value;
        const searchValue = searchInput.value.toLowerCase();
        
        let visibleCount = 0;
        
        orderCards.forEach(card => {
            let showCard = true;
            
            // Status filter
            if (statusValue && card.dataset.status !== statusValue) {
                showCard = false;
            }
            
            // Search filter
            if (searchValue) {
                const restaurant = card.dataset.restaurant;
                const orderNumber = card.dataset.orderNumber;
                if (!restaurant.includes(searchValue) && !orderNumber.includes(searchValue)) {
                    showCard = false;
                }
            }
            
            // Date filter
            if (dateValue) {
                const orderDate = new Date(card.dataset.date);
                const today = new Date();
                const daysDiff = Math.floor((today - orderDate) / (1000 * 60 * 60 * 24));
                
                switch(dateValue) {
                    case 'today':
                        if (daysDiff > 0) showCard = false;
                        break;
                    case 'week':
                        if (daysDiff > 7) showCard = false;
                        break;
                    case 'month':
                        if (daysDiff > 30) showCard = false;
                        break;
                    case 'quarter':
                        if (daysDiff > 90) showCard = false;
                        break;
                }
            }
            
            if (showCard) {
                card.style.display = 'block';
                visibleCount++;
            } else {
                card.style.display = 'none';
            }
        });
        
        // Show no results message if no orders are visible
        if (visibleCount === 0 && orderCards.length > 0) {
            noResults.classList.remove('hidden');
        } else {
            noResults.classList.add('hidden');
        }
    }
    
    // Event listeners
    applyFiltersBtn.addEventListener('click', filterOrders);
    searchInput.addEventListener('input', filterOrders);
    statusFilter.addEventListener('change', filterOrders);
    dateFilter.addEventListener('change', filterOrders);
    
    // Order action functions
    window.cancelOrder = function(orderId) {
        if (confirm('Are you sure you want to cancel this order?')) {
            fetch(`/api/orders/${orderId}/cancel`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    alert('Order cancelled successfully!');
                    location.reload(); // Refresh to update status
                } else {
                    alert('Error: ' + data.message);
                }
            })
            .catch(error => {
                console.error('Error:', error);
                alert('An error occurred while cancelling the order.');
            });
        }
    };
    
    window.reorder = function(orderId) {
        if (confirm('Would you like to reorder this order?')) {
            fetch(`/api/user/orders/${orderId}/reorder`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    alert('Order placed successfully!');
                    location.reload(); // Refresh to show new order
                } else {
                    alert('Error: ' + data.message);
                }
            })
            .catch(error => {
                console.error('Error:', error);
                alert('An error occurred while placing the order.');
            });
        }
    };
    
    window.rateOrder = function(orderId) {
        // Create a simple rating modal
        const rating = prompt('Rate this order (1-5 stars):');
        if (rating && rating >= 1 && rating <= 5) {
            const review = prompt('Add a review (optional):') || '';
            
            fetch(`/api/user/orders/${orderId}/rate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    rating: parseInt(rating),
                    review: review
                })
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    alert('Thank you for your rating!');
                } else {
                    alert('Error: ' + data.message);
                }
            })
            .catch(error => {
                console.error('Error:', error);
                alert('An error occurred while submitting your rating.');
            });
        } else if (rating) {
            alert('Please enter a rating between 1 and 5.');
        }
    };
    
    window.viewOrderDetails = function(orderId) {
        // Convert server-side order data to client-side format
        const orderData = convertServerOrderToClientFormat(orderId);
        
        if (orderData) {
            showOrderDetailsModal(orderData);
        } else {
            alert('Failed to load order details. Please try again.');
        }
    };
    
    window.trackOrder = function(orderId) {
        // Convert server-side order data to client-side format
        const orderData = convertServerOrderToClientFormat(orderId);
        
        if (orderData && typeof showOrderTrackingModal === 'function') {
            // Add the order to the global orders array if it doesn't exist
            if (typeof orders !== 'undefined') {
                const existingIndex = orders.findIndex(o => o.id == orderId);
                if (existingIndex >= 0) {
                    orders[existingIndex] = orderData;
                } else {
                    orders.push(orderData);
                }
            }
            
            showOrderTrackingModal(orderId);
        } else {
            // Fallback: try to load orders from API first
            if (typeof loadOrders === 'function') {
                loadOrders().then(() => {
                    if (typeof showOrderTrackingModal === 'function') {
                        showOrderTrackingModal(orderId);
                    }
                }).catch(error => {
                    console.error('Failed to load orders:', error);
                    alert('Failed to load order tracking. Please try again.');
                });
            } else {
                alert('Order tracking functionality is loading...');
            }
        }
    };
    
    // Function to convert server-side order data to client-side format for modal
    function convertServerOrderToClientFormat(orderId) {
        // Find the order element in the DOM
        const orderCard = document.querySelector(`[data-order-id="${orderId}"]`);
        if (!orderCard) {
            console.error('Order card not found:', orderId);
            return null;
        }
        
        // Extract basic order info from the HTML
        const orderNumber = orderCard.querySelector('h3').textContent.replace('#', '');
        const restaurantName = orderCard.querySelector('.text-blue-400').textContent;
        const totalAmount = orderCard.querySelector('.text-2xl.font-bold').textContent;
        const status = orderCard.dataset.status;
        const createdAt = orderCard.dataset.date;
        
        // Extract delivery address if available
        const deliveryAddressElement = orderCard.querySelector('.text-gray-300');
        const deliveryAddress = deliveryAddressElement ? deliveryAddressElement.textContent : 'Address not available';
        
        // Extract delivery fee from the DOM
        const deliveryFeeElements = orderCard.querySelectorAll('.text-sm.text-gray-400');
        let deliveryFee = 60; // Default fallback
        for (let element of deliveryFeeElements) {
            if (element.textContent.includes('Delivery Fee:')) {
                const feeText = element.textContent.replace('Delivery Fee:', '').replace('৳', '').trim();
                deliveryFee = parseFloat(feeText) || 60;
                break;
            }
        }
        
        const totalPrice = parseFloat(totalAmount.replace('৳', ''));
        
        // Create a mock order object that matches the expected format
        const mockOrder = {
            id: parseInt(orderId),
            orderNumber: orderNumber,
            status: status,
            restaurant: {
                name: restaurantName
            },
            createdAt: new Date(createdAt).toISOString(),
            estimatedDelivery: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
            deliveryAddress: deliveryAddress,
            items: [],
            pricing: {
                subtotal: totalPrice - deliveryFee,
                deliveryFee: deliveryFee,
                total: totalPrice
            },
            tracking: {
                statusHistory: [
                    {
                        status: status,
                        timestamp: new Date().toISOString(),
                        message: `Order is currently ${status.replace('_', ' ')}`
                    }
                ]
            }
        };
        
        // Extract items from the order items section
        const itemElements = orderCard.querySelectorAll('.border-b.border-gray-600:not(.last\\:border-b-0)');
        itemElements.forEach(itemElement => {
            const quantityElement = itemElement.querySelector('.w-8.h-8');
            const nameElement = itemElement.querySelector('.font-medium.text-white');
            const priceElement = itemElement.querySelector('.font-medium.text-white:last-child');
            
            if (quantityElement && nameElement && priceElement) {
                const quantity = parseInt(quantityElement.textContent);
                const name = nameElement.textContent;
                const totalItemPrice = parseFloat(priceElement.textContent.replace('৳', ''));
                const price = totalItemPrice / quantity;
                
                mockOrder.items.push({
                    name: name,
                    quantity: quantity,
                    price: price,
                    image: 'https://placehold.co/50x50/121a28/a5f3eb?text=Item'
                });
            }
        });
        
        // If no items found, add a placeholder
        if (mockOrder.items.length === 0) {
            mockOrder.items.push({
                name: 'Order Items',
                quantity: 1,
                price: mockOrder.pricing.subtotal,
                image: 'https://placehold.co/50x50/121a28/a5f3eb?text=Item'
            });
        }
        
        return mockOrder;
    }
    
    // Function to show order details modal (different from tracking modal)
    function showOrderDetailsModal(orderData) {
        const isDelivered = orderData.status === 'delivered';
        const modalTitle = isDelivered ? 'Order Receipt' : 'Order Details';
        const modalIcon = isDelivered ? 'fas fa-receipt' : 'fas fa-file-alt';
        
        // Get delivery time from the order card DOM for delivered orders
        let deliveryTime = '';
        if (isDelivered) {
            const orderCard = document.querySelector(`[data-order-id="${orderData.id}"]`);
            // For now, we'll estimate delivery time as order time + 30 minutes
            // In a real app, this would come from the delivery status history
            const orderTime = new Date(orderData.createdAt);
            const estimatedDeliveryTime = new Date(orderTime.getTime() + 30 * 60 * 1000);
            deliveryTime = estimatedDeliveryTime.toLocaleString();
        }
        
        const modalHtml = `
            <div id="order-details-modal" class="modal-overlay active">
                <div class="modal-container max-w-2xl">
                    <div class="p-6">
                        <div class="flex justify-between items-center mb-6">
                            <h2 class="text-2xl font-bold text-white flex items-center">
                                <i class="${modalIcon} text-blue-400 mr-3"></i>${modalTitle}
                            </h2>
                            <button id="close-details-modal" class="close-btn text-2xl">&times;</button>
                        </div>
                        
                        <!-- Order Header -->
                        <div class="bg-white bg-opacity-5 rounded-lg p-4 mb-6">
                            <div class="flex justify-between items-start">
                                <div>
                                    <h3 class="text-xl font-bold text-white mb-1">#${orderData.orderNumber}</h3>
                                    <p class="text-blue-200">${orderData.restaurant.name}</p>
                                    <p class="text-sm text-gray-400">Ordered on ${new Date(orderData.createdAt).toLocaleString()}</p>
                                    ${isDelivered && deliveryTime ? `<p class="text-sm text-green-400 mt-1"><i class="fas fa-check-circle mr-1"></i>Delivered on ${deliveryTime}</p>` : ''}
                                </div>
                                <div class="text-right">
                                    <div class="text-2xl mb-1">${getStatusEmoji(orderData.status)}</div>
                                    <div class="text-sm font-semibold text-${getStatusColor(orderData.status)}-400">${getStatusLabel(orderData.status)}</div>
                                </div>
                            </div>
                        </div>
                        
                        <!-- Order Items -->
                        <div class="mb-6">
                            <h4 class="font-semibold text-white mb-3 flex items-center">
                                <i class="fas fa-shopping-bag text-blue-400 mr-2"></i>Order Items
                            </h4>
                            <div class="space-y-2">
                                ${orderData.items.map(item => `
                                    <div class="flex justify-between items-center bg-white bg-opacity-5 rounded-lg p-3">
                                        <div class="flex items-center">
                                            <img src="${item.image || 'https://placehold.co/50x50/121a28/a5f3eb?text=Item'}" alt="${item.name}" class="w-12 h-12 object-cover rounded-lg mr-3">
                                            <div>
                                                <p class="font-semibold text-white">${item.name}</p>
                                                <p class="text-sm text-blue-200">Quantity: ${item.quantity}</p>
                                                <p class="text-sm text-gray-400">৳${item.price.toFixed(2)} each</p>
                                            </div>
                                        </div>
                                        <div class="text-white font-semibold">৳${(item.price * item.quantity).toFixed(2)}</div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                        
                        <!-- Order Summary -->
                        <div class="bg-white bg-opacity-5 rounded-lg p-4 mb-6">
                            <h4 class="font-semibold text-white mb-3 flex items-center">
                                <i class="fas fa-calculator text-blue-400 mr-2"></i>Order Summary
                            </h4>
                            <div class="space-y-2">
                                <div class="flex justify-between">
                                    <span class="text-blue-200">Subtotal:</span>
                                    <span class="text-white">৳${orderData.pricing.subtotal.toFixed(2)}</span>
                                </div>
                                <div class="flex justify-between">
                                    <span class="text-blue-200">Delivery Fee:</span>
                                    <span class="text-white">৳${orderData.pricing.deliveryFee.toFixed(2)}</span>
                                </div>
                                <div class="border-t border-gray-600 pt-2">
                                    <div class="flex justify-between font-bold text-lg">
                                        <span class="text-white">Total Paid:</span>
                                        <span class="text-green-400">৳${orderData.pricing.total.toFixed(2)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        ${isDelivered ? `
                            <!-- Receipt Footer for delivered orders -->
                            <div class="bg-green-500 bg-opacity-10 border border-green-500 rounded-lg p-4 mb-6">
                                <div class="flex items-center">
                                    <i class="fas fa-check-circle text-green-400 mr-3 text-xl"></i>
                                    <div>
                                        <p class="font-semibold text-white">Order Completed Successfully</p>
                                        <p class="text-green-200 text-sm">Thank you for choosing ${orderData.restaurant.name}!</p>
                                    </div>
                                </div>
                            </div>
                        ` : ''}
                        
                        <!-- Action Buttons -->
                        <div class="flex space-x-3">
                            ${orderData.status === 'delivered' ? `
                                <button class="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 px-4 rounded-lg transition" onclick="reorder('${orderData.id}')">
                                    <i class="fas fa-redo mr-2"></i>Reorder
                                </button>
                                <button class="flex-1 bg-yellow-500 hover:bg-yellow-600 text-white py-2 px-4 rounded-lg transition" onclick="rateOrder('${orderData.id}')">
                                    <i class="fas fa-star mr-2"></i>Rate Order
                                </button>
                            ` : ''}
                            ${(['confirmed', 'preparing', 'ready', 'out_for_delivery'].includes(orderData.status)) ? `
                                <button class="flex-1 bg-purple-500 hover:bg-purple-600 text-white py-2 px-4 rounded-lg transition" onclick="closeDetailsModal(); trackOrder('${orderData.id}');">
                                    <i class="fas fa-truck mr-2"></i>Track Order
                                </button>
                            ` : ''}
                            <button id="close-details-btn" class="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 px-4 rounded-lg transition">
                                <i class="fas fa-times mr-2"></i>Close
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        setupOrderDetailsModal();
    }
    
    // Setup event listeners for order details modal
    function setupOrderDetailsModal() {
        const modal = document.getElementById('order-details-modal');
        const closeBtn = document.getElementById('close-details-modal');
        const closeDetailsBtn = document.getElementById('close-details-btn');
        
        if (closeBtn) closeBtn.addEventListener('click', () => { if (modal) modal.remove(); });
        if (closeDetailsBtn) closeDetailsBtn.addEventListener('click', () => { if (modal) modal.remove(); });
        if (modal) modal.addEventListener('click', (e) => { 
            if (e.target === modal) { if (modal) modal.remove(); } 
        });
    }
    
    // Helper function to close details modal
    window.closeDetailsModal = function() {
        const modal = document.getElementById('order-details-modal');
        if (modal) modal.remove();
    };
    
    // Helper functions for status display
    function getStatusEmoji(status) {
        const statusMap = {
            'pending': '📝',
            'confirmed': '✅',
            'preparing': '👨‍🍳',
            'ready': '🎯',
            'out_for_delivery': '🚗',
            'delivered': '🎉',
            'cancelled': '❌'
        };
        return statusMap[status] || '❓';
    }
    
    function getStatusColor(status) {
        const colorMap = {
            'pending': 'blue',
            'confirmed': 'green',
            'preparing': 'yellow',
            'ready': 'orange',
            'out_for_delivery': 'purple',
            'delivered': 'green',
            'cancelled': 'red'
        };
        return colorMap[status] || 'gray';
    }
    
    function getStatusLabel(status) {
        const labelMap = {
            'pending': 'Order Placed',
            'confirmed': 'Confirmed',
            'preparing': 'Preparing',
            'ready': 'Ready for Pickup',
            'out_for_delivery': 'Out for Delivery',
            'delivered': 'Delivered',
            'cancelled': 'Cancelled'
        };
        return labelMap[status] || 'Unknown';
    }
});
