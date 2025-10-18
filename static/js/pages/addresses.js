/**
 * Addresses Management JavaScript
 * Handles address CRUD operations, modals, and form validation
 */

document.addEventListener('DOMContentLoaded', function() {
    // Modal elements
    const addressModal = document.getElementById('address-modal');
    const tipsModal = document.getElementById('tips-modal');
    const addAddressBtn = document.getElementById('add-address-btn');
    const closeAddressModal = document.getElementById('close-address-modal');
    const closeTipsModal = document.getElementById('close-tips-modal');
    const closeTipsBtn = document.getElementById('close-tips');
    const cancelAddressBtn = document.getElementById('cancel-address');
    const addressForm = document.getElementById('address-form');
    
    // Load addresses on page load
    loadAddresses();
    
    // Event listeners
    addAddressBtn.addEventListener('click', () => showAddressModal());
    closeAddressModal.addEventListener('click', () => hideAddressModal());
    closeTipsModal.addEventListener('click', () => hideTipsModal());
    closeTipsBtn.addEventListener('click', () => hideTipsModal());
    cancelAddressBtn.addEventListener('click', () => hideAddressModal());
    
    // Close modals on overlay click
    addressModal.addEventListener('click', (e) => {
        if (e.target === addressModal) hideAddressModal();
    });
    
    tipsModal.addEventListener('click', (e) => {
        if (e.target === tipsModal) hideTipsModal();
    });
    
    // Address form submission
    addressForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await saveAddress();
    });
    
    async function loadAddresses() {
        try {
            const response = await fetch('/api/user/addresses');
            const data = await response.json();
            
            if (data.success) {
                renderAddresses(data.addresses);
            } else {
                document.getElementById('addresses-list').innerHTML = 
                    '<p class="text-gray-500 text-center py-8">Failed to load addresses</p>';
            }
        } catch (error) {
            document.getElementById('addresses-list').innerHTML = 
                '<p class="text-red-500 text-center py-8">Error loading addresses</p>';
        }
    }
    
    function renderAddresses(addresses) {
        const container = document.getElementById('addresses-list');
        
        // Filter out the primary address (handled separately)
        const additionalAddresses = addresses.filter(addr => !addr.is_primary);
        
        if (additionalAddresses.length === 0) {
            container.innerHTML = `
                <div class="text-center py-8">
                    <i class="fas fa-map-marker-alt text-gray-300 text-4xl mb-4"></i>
                    <h3 class="text-lg font-medium text-gray-600 mb-2">No Additional Addresses</h3>
                    <p class="text-gray-500 mb-4">Add more addresses for faster checkout</p>
                    <button onclick="showAddressModal()" class="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition">
                        <i class="fas fa-plus mr-2"></i>Add Address
                    </button>
                </div>
            `;
            return;
        }
        
        container.innerHTML = additionalAddresses.map(address => `
            <div class="border border-gray-200 rounded-lg p-4">
                <div class="flex items-start justify-between">
                    <div class="flex-1">
                        <div class="flex items-center mb-2">
                            <h3 class="font-semibold text-gray-300">${getAddressIcon(address.label)} ${address.label}</h3>
                            ${address.is_default ? '<span class="ml-2 bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">Default</span>' : ''}
                        </div>
                        <div class="text-gray-400 space-y-1">
                            <p>${address.address_line_1}</p>
                            ${address.address_line_2 ? `<p>${address.address_line_2}</p>` : ''}
                            <p>${address.city}${address.postal_code ? `, ${address.postal_code}` : ''}</p>
                            ${address.phone ? `<p class="text-sm"><i class="fas fa-phone mr-1"></i>${address.phone}</p>` : ''}
                        </div>
                    </div>
                    <div class="flex space-x-2">
                        <button onclick="editAddress(${address.id})" class="text-blue-600 hover:text-blue-800">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button onclick="setDefaultAddress(${address.id})" class="text-green-600 hover:text-green-800" 
                                title="Set as default">
                            <i class="fas fa-star${address.is_default ? '' : '-o'}"></i>
                        </button>
                        <button onclick="deleteAddress(${address.id})" class="text-red-600 hover:text-red-800">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `).join('');
    }
    
    function getAddressIcon(label) {
        const icons = {
            'Home': '🏠',
            'Work': '🏢',
            'School': '🎓',
            'Friend': '👫',
            'Other': '📍'
        };
        return icons[label] || '📍';
    }
    
    function showAddressModal(addressId = null) {
        const title = document.getElementById('address-modal-title');
        title.textContent = addressId ? 'Edit Address' : 'Add New Address';
        
        if (addressId) {
            // Load address data for editing
            loadAddressForEdit(addressId);
        } else {
            // Clear form for new address
            addressForm.reset();
            document.getElementById('address-id').value = '';
        }
        
        addressModal.classList.add('active');
    }
    
    async function loadAddressForEdit(addressId) {
        try {
            const response = await fetch(`/api/user/addresses/${addressId}`);
            const data = await response.json();
            
            if (data.success) {
                const address = data.address;
                document.getElementById('address-id').value = address.id;
                document.getElementById('label').value = address.label;
                document.getElementById('address-line-1').value = address.address_line_1;
                document.getElementById('address-line-2').value = address.address_line_2 || '';
                document.getElementById('city').value = address.city;
                document.getElementById('postal-code').value = address.postal_code || '';
                document.getElementById('phone').value = address.phone || '';
                document.getElementById('is-default').checked = address.is_default;
            } else {
                showAddressMessage('Failed to load address data', 'error');
            }
        } catch (error) {
            showAddressMessage('Error loading address data', 'error');
        }
    }
    
    function hideAddressModal() {
        addressModal.classList.remove('active');
        addressForm.reset();
        document.getElementById('address-flash-messages').innerHTML = '';
    }
    
    function hideTipsModal() {
        tipsModal.classList.remove('active');
    }
    
    async function saveAddress() {
        const formData = new FormData(addressForm);
        const addressData = Object.fromEntries(formData.entries());
        addressData.is_default = document.getElementById('is-default').checked;
        
        const addressId = document.getElementById('address-id').value;
        const isEdit = addressId !== '';
        
        try {
            const response = await fetch(`/api/user/addresses${isEdit ? `/${addressId}` : ''}`, {
                method: isEdit ? 'PUT' : 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(addressData)
            });
            
            const data = await response.json();
            
            if (data.success) {
                showAddressMessage(data.message, 'success');
                setTimeout(() => {
                    hideAddressModal();
                    loadAddresses(); // Reload addresses list
                }, 1500);
            } else {
                showAddressMessage(data.message, 'error');
            }
        } catch (error) {
            showAddressMessage('Failed to save address. Please try again.', 'error');
        }
    }
    
    function showAddressMessage(message, type = 'error') {
        const container = document.getElementById('address-flash-messages');
        const className = type === 'error' ? 'bg-red-500/20 text-red-200' : 'bg-green-500/20 text-green-200';
        container.innerHTML = `<div class="p-3 rounded-lg ${className}">${message}</div>`;
    }
    
    // Global functions for address actions
    window.editPrimaryAddress = function() {
        // Redirect to edit profile page
        window.location.href = '/edit_profile';
    };
    
    window.editAddress = function(addressId) {
        showAddressModal(addressId);
    };
    
    window.setDefaultAddress = function(addressId) {
        if (confirm('Set this as your default address?')) {
            fetch(`/api/user/addresses/${addressId}/set-default`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    alert('Default address updated successfully!');
                    location.reload(); // Refresh to update display
                } else {
                    alert('Error: ' + data.message);
                }
            })
            .catch(error => {
                console.error('Error:', error);
                alert('An error occurred while updating the default address.');
            });
        }
    };
    
    window.deleteAddress = function(addressId) {
        if (confirm('Are you sure you want to delete this address?')) {
            fetch(`/api/user/addresses/${addressId}`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                },
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    alert('Address deleted successfully!');
                    location.reload(); // Refresh to update display
                } else {
                    alert('Error: ' + data.message);
                }
            })
            .catch(error => {
                console.error('Error:', error);
                alert('An error occurred while deleting the address.');
            });
        }
    };
    
    window.getCurrentLocation = function() {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    alert(`Location detected: ${position.coords.latitude}, ${position.coords.longitude}`);
                    // Implementation for reverse geocoding
                },
                () => {
                    alert('Unable to get your location. Please enable location services.');
                }
            );
        } else {
            alert('Geolocation is not supported by this browser.');
        }
    };
    
    window.searchAddress = function() {
        alert('Address search functionality coming soon!');
    };
    
    window.showAddressTips = function() {
        tipsModal.classList.add('active');
    };
});
