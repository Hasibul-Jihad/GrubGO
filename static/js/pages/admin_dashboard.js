/**
 * Admin Dashboard JavaScript
 * Handles user management, tabs, and admin functionality
 */

document.addEventListener('DOMContentLoaded', function() {
    // Current user ID to prevent self-actions
    const currentUserId = window.CURRENT_USER_ID; // Will be set in template
    
    // Tab switching
    const tabButtons = document.querySelectorAll('.admin-tab-btn');
    const tabContents = document.querySelectorAll('.admin-tab-content');
    
    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const tabId = button.dataset.tab;
            
            // Update button states
            tabButtons.forEach(btn => {
                btn.classList.remove('active', 'border-blue-500', 'text-blue-600');
                btn.classList.add('border-transparent', 'text-gray-500');
            });
            button.classList.add('active', 'border-blue-500', 'text-blue-600');
            button.classList.remove('border-transparent', 'text-gray-500');
            
            // Update content
            tabContents.forEach(content => content.classList.remove('active'));
            document.getElementById(tabId + '-tab').classList.add('active');
            
            // Load content based on tab
            if (tabId === 'users') {
                loadUsers();
            } else if (tabId === 'messages') {
                loadMessages();
            }
        });
    });
    
    // Load users on page load
    loadUsers();
    
    // User management functions
    async function loadUsers(page = 1, filters = {}) {
        try {
            const params = new URLSearchParams({
                page: page,
                ...filters
            });
            
            const response = await fetch(`/api/admin/users?${params}`);
            const data = await response.json();
            
            if (data.success) {
                renderUsersTable(data.users);
                renderUsersPagination(data.pagination);
            } else {
                document.getElementById('users-tbody').innerHTML = 
                    '<tr><td colspan="7" class="px-6 py-4 text-center text-red-500">Failed to load users</td></tr>';
            }
        } catch (error) {
            document.getElementById('users-tbody').innerHTML = 
                '<tr><td colspan="8" class="px-6 py-4 text-center text-red-500">Error loading users</td></tr>';
        }
    }
    
    function renderUsersTable(users) {
        const tbody = document.getElementById('users-tbody');
        
        if (users.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" class="px-6 py-4 text-center text-gray-500">No users found</td></tr>';
            return;
        }
        
        tbody.innerHTML = users.map(user => `
            <tr class="hover:bg-gray-700 transition-colors">
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="flex items-center">
                        <div class="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                            <span class="text-white font-medium">${user.username[0].toUpperCase()}</span>
                        </div>
                        <div class="ml-4">
                            <div class="text-sm font-medium text-white">${user.username}</div>
                            <div class="text-sm text-gray-400">ID: ${user.id}</div>
                        </div>
                    </div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="text-sm text-white">${user.email}</div>
                    <div class="text-sm text-gray-400">${user.phone || 'No phone'}</div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        user.role === 'super_admin' ? 'bg-purple-900 text-purple-200' :
                        user.role === 'admin' ? 'bg-blue-900 text-blue-200' :
                        'bg-gray-700 text-gray-200'
                    }">
                        ${user.role.replace('_', ' ').toUpperCase()}
                    </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="flex flex-col space-y-1">
                        <span class="inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            user.is_active ? 'bg-green-900 text-green-200' : 'bg-red-900 text-red-200'
                        }">
                            ${user.is_active ? 'Active' : 'Inactive'}
                        </span>
                        <span class="inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            user.is_verified ? 'bg-blue-900 text-blue-200' : 'bg-yellow-900 text-yellow-200'
                        }">
                            ${user.is_verified ? 'Verified' : 'Unverified'}
                        </span>
                    </div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                    ${new Date(user.created_at).toLocaleDateString()}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-white">
                    <button onclick="showUserOrders(${user.id})" class="inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        user.total_orders > 0 ? 'bg-blue-900 text-blue-200 hover:bg-blue-800' : 'bg-gray-700 text-gray-200 hover:bg-gray-600'
                    } cursor-pointer transition-colors">
                        ${user.total_orders}
                    </button>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-white">
                    <div class="flex flex-col">
                        <span class="font-medium text-green-400">৳${user.total_spent.toFixed(2)}</span>
                        <span class="text-xs text-gray-500">
                            ${user.total_orders > 0 ? `৳${(user.total_spent / user.total_orders).toFixed(2)} avg` : 'No orders'}
                        </span>
                    </div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div class="flex space-x-2">
                        <button onclick="viewUser(${user.id})" class="text-blue-400 hover:text-blue-300 transition-colors">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button onclick="editUser(${user.id})" class="text-green-400 hover:text-green-300 transition-colors">
                            <i class="fas fa-edit"></i>
                        </button>
                        ${user.id !== currentUserId ? `
                        <button onclick="toggleUserStatus(${user.id})" class="text-yellow-400 hover:text-yellow-300 transition-colors">
                            <i class="fas fa-toggle-${user.is_active ? 'on' : 'off'}"></i>
                        </button>
                        ` : ''}
                        ${user.role !== 'super_admin' ? `
                        <button onclick="deleteUser(${user.id})" class="text-red-400 hover:text-red-300 transition-colors">
                            <i class="fas fa-trash"></i>
                        </button>
                        ` : ''}
                    </div>
                </td>
            </tr>
        `).join('');
    }
    
    function renderUsersPagination(pagination) {
        // Implementation for pagination
        document.getElementById('users-start').textContent = pagination.start;
        document.getElementById('users-end').textContent = pagination.end;
        document.getElementById('users-total').textContent = pagination.total;
    }
    
    // User action functions
    window.viewUser = async function(userId) {
        try {
            const response = await fetch(`/api/admin/users/${userId}`);
            const data = await response.json();
            
            if (data.success) {
                showUserDetailsModal(data.user);
            } else {
                alert('Failed to load user details');
            }
        } catch (error) {
            console.error('Error loading user details:', error);
            alert('Error loading user details');
        }
    };
    
    window.editUser = async function(userId) {
        try {
            const response = await fetch(`/api/admin/users/${userId}`);
            const data = await response.json();
            
            if (data.success) {
                showEditUserModal(data.user);
            } else {
                alert('Failed to load user details for editing');
            }
        } catch (error) {
            console.error('Error loading user details:', error);
            alert('Error loading user details for editing');
        }
    };
    
    window.toggleUserStatus = async function(userId) {
        if (confirm('Are you sure you want to toggle this user\'s status?')) {
            try {
                const response = await fetch(`/api/admin/users/${userId}/toggle-status`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    }
                });
                const data = await response.json();
                
                if (data.success) {
                    alert(data.message);
                    loadUsers(); // Reload the users table
                } else {
                    alert('Error: ' + data.message);
                }
            } catch (error) {
                console.error('Error toggling user status:', error);
                alert('Error toggling user status');
            }
        }
    };
    
    window.deleteUser = async function(userId) {
        if (confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
            try {
                const response = await fetch(`/api/admin/users/${userId}`, {
                    method: 'DELETE',
                    headers: {
                        'Content-Type': 'application/json',
                    }
                });
                const data = await response.json();
                
                if (data.success) {
                    alert(data.message);
                    loadUsers(); // Reload the users table
                } else {
                    alert('Error: ' + data.message);
                }
            } catch (error) {
                console.error('Error deleting user:', error);
                alert('Error deleting user');
            }
        }
    };

    window.showUserOrders = async function(userId) {
        try {
            const response = await fetch(`/api/admin/users/${userId}/orders`);
            const data = await response.json();
            
            if (data.success) {
                showUserOrdersModal(data.user, data.orders);
            } else {
                alert('Failed to load user orders');
            }
        } catch (error) {
            console.error('Error loading user orders:', error);
            alert('Error loading user orders');
        }
    };
    
    
    // Modal functions
    function showUserDetailsModal(user) {
        const modal = document.getElementById('user-details-modal');
        const content = document.getElementById('user-details-content');
        
        content.innerHTML = `
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <!-- Basic Information -->
                <div class="bg-white bg-opacity-5 rounded-lg p-4">
                    <h3 class="text-lg font-semibold text-white mb-4">Basic Information</h3>
                    <div class="space-y-3">
                        <div>
                            <span class="text-blue-200">Username:</span>
                            <span class="text-white ml-2">${user.username}</span>
                        </div>
                        <div>
                            <span class="text-blue-200">Email:</span>
                            <span class="text-white ml-2">${user.email}</span>
                        </div>
                        <div>
                            <span class="text-blue-200">Phone:</span>
                            <span class="text-white ml-2">${user.phone || 'Not provided'}</span>
                        </div>
                        <div>
                            <span class="text-blue-200">Role:</span>
                            <span class="inline-flex px-2 py-1 text-xs font-semibold rounded-full ml-2 ${
                                user.role === 'super_admin' ? 'bg-purple-900 text-purple-200' :
                                user.role === 'admin' ? 'bg-blue-900 text-blue-200' :
                                'bg-gray-700 text-gray-200'
                            }">
                                ${user.role.replace('_', ' ').toUpperCase()}
                            </span>
                        </div>
                    </div>
                </div>
                
                <!-- Status & Activity -->
                <div class="bg-white bg-opacity-5 rounded-lg p-4">
                    <h3 class="text-lg font-semibold text-white mb-4">Status & Activity</h3>
                    <div class="space-y-3">
                        <div>
                            <span class="text-blue-200">Account Status:</span>
                            <span class="inline-flex px-2 py-1 text-xs font-semibold rounded-full ml-2 ${
                                user.is_active ? 'bg-green-900 text-green-200' : 'bg-red-900 text-red-200'
                            }">
                                ${user.is_active ? 'Active' : 'Inactive'}
                            </span>
                        </div>
                        <div>
                            <span class="text-blue-200">Verification:</span>
                            <span class="inline-flex px-2 py-1 text-xs font-semibold rounded-full ml-2 ${
                                user.is_verified ? 'bg-blue-900 text-blue-200' : 'bg-yellow-900 text-yellow-200'
                            }">
                                ${user.is_verified ? 'Verified' : 'Unverified'}
                            </span>
                        </div>
                        <div>
                            <span class="text-blue-200">Joined:</span>
                            <span class="text-white ml-2">${new Date(user.created_at).toLocaleDateString()}</span>
                        </div>
                        <div>
                            <span class="text-blue-200">Last Login:</span>
                            <span class="text-white ml-2">${user.last_login ? new Date(user.last_login).toLocaleDateString() : 'Never'}</span>
                        </div>
                    </div>
                </div>
                
                <!-- Address Information -->
                <div class="bg-white bg-opacity-5 rounded-lg p-4">
                    <h3 class="text-lg font-semibold text-white mb-4">Address Information</h3>
                    <div class="space-y-3">
                        <div>
                            <span class="text-blue-200">Address:</span>
                            <span class="text-white ml-2">${user.address || 'Not provided'}</span>
                        </div>
                        <div>
                            <span class="text-blue-200">City:</span>
                            <span class="text-white ml-2">${user.city || 'Not provided'}</span>
                        </div>
                    </div>
                </div>
                
                <!-- Order Statistics -->
                <div class="bg-white bg-opacity-5 rounded-lg p-4">
                    <h3 class="text-lg font-semibold text-white mb-4">Order Statistics</h3>
                    <div class="space-y-3">
                        <div>
                            <span class="text-blue-200">Total Orders:</span>
                            <span class="text-white ml-2 font-semibold">${user.total_orders}</span>
                        </div>
                        <div>
                            <span class="text-blue-200">Total Spent:</span>
                            <span class="text-green-400 ml-2 font-semibold">৳${user.total_spent.toFixed(2)}</span>
                        </div>
                        <div>
                            <span class="text-blue-200">Average Order:</span>
                            <span class="text-white ml-2">${user.total_orders > 0 ? '৳' + (user.total_spent / user.total_orders).toFixed(2) : 'N/A'}</span>
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- Action Buttons -->
            <div class="flex space-x-3 mt-6">
                <button onclick="editUser(${user.id}); closeUserDetailsModal();" class="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded-lg transition">
                    <i class="fas fa-edit mr-2"></i>Edit User
                </button>
                <button onclick="closeUserDetailsModal();" class="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 px-4 rounded-lg transition">
                    <i class="fas fa-times mr-2"></i>Close
                </button>
            </div>
        `;
        
        modal.classList.add('active');
    }
    
    function showEditUserModal(user) {
        const modal = document.getElementById('edit-user-modal');
        const form = document.getElementById('edit-user-form');
        
        form.innerHTML = `
            <input type="hidden" id="edit-user-id" value="${user.id}">

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                    <label class="block text-white text-sm font-medium mb-2">Username</label>
                    <input type="text" id="edit-username" value="${user.username}" class="bg-white/20 w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                </div>
                <div>
                    <label class="block text-white text-sm font-medium mb-2">Phone</label>
                    <input type="text" id="edit-phone" value="${user.phone || ''}" class="bg-white/20 w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                </div>
                <div>
                    <label class="block text-white text-sm font-medium mb-2">Address</label>
                    <input type="text" id="edit-address" value="${user.address || ''}" class="bg-white/20 w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                </div>
                <div>
                    <label class="block text-white text-sm font-medium mb-2">City</label>
                    <input type="text" id="edit-city" value="${user.city || ''}" class="bg-white/20 w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                </div>
                <div>
                    <label class="block text-white text-sm font-medium mb-2">Role</label>
                    <select id="edit-role" class="bg-white/20 w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                        <option value="customer" ${user.role === 'customer' ? 'selected' : ''}>Customer</option>
                        <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Admin</option>
                        <option value="super_admin" ${user.role === 'super_admin' ? 'selected' : ''}>Super Admin</option>
                    </select>
                </div>
                <div>
                    <label class="block text-white text-sm font-medium mb-2">Status</label>
                    <div class="space-y-2">
                        <label class="flex items-center">
                            <input type="checkbox" id="edit-is-active" ${user.is_active ? 'checked' : ''} class="mr-2">
                            <span class="text-white">Active</span>
                        </label>
                        <label class="flex items-center">
                            <input type="checkbox" id="edit-is-verified" ${user.is_verified ? 'checked' : ''} class="mr-2">
                            <span class="text-white">Verified</span>
                        </label>
                    </div>
                </div>
            </div>
            
            <div class="flex space-x-3">
                <button type="submit" class="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 px-4 rounded-lg transition">
                    <i class="fas fa-save mr-2"></i>Save Changes
                </button>
                <button type="button" onclick="closeEditUserModal();" class="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 px-4 rounded-lg transition">
                    <i class="fas fa-times mr-2"></i>Cancel
                </button>
            </div>
        `;
        
        // Add form submit handler
        form.addEventListener('submit', handleEditUserSubmit);
        
        modal.classList.add('active');
    }

    function showUserOrdersModal(user, orders) {
        const modal = document.getElementById('user-orders-modal');
        const content = document.getElementById('user-orders-content');
        
        content.innerHTML = `
            <div class="mb-4">
                <h3 class="text-lg font-semibold text-white mb-2">Orders for ${user.username}</h3>
                <p class="text-gray-300 text-sm">Email: ${user.email}</p>
            </div>
            
            ${orders.length === 0 ? 
                '<p class="text-gray-400 text-center py-8">No orders found for this user.</p>' :
                `<div class="space-y-4 max-h-96 overflow-y-auto">
                    ${orders.map(order => `
                        <div class="bg-gray-800 rounded-lg p-4 border border-gray-700">
                            <div class="flex justify-between items-start mb-2">
                                <div>
                                    <h4 class="font-medium text-white">${order.order_number}</h4>
                                    <p class="text-sm text-gray-300">${order.restaurant_name}</p>
                                </div>
                                <div class="text-right">
                                    <span class="inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                        order.status === 'delivered' ? 'bg-green-100 text-green-800' :
                                        order.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                                        'bg-yellow-100 text-yellow-800'
                                    }">
                                        ${order.status.toUpperCase()}
                                    </span>
                                </div>
                            </div>
                            <div class="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                    <p class="text-gray-400">Total Amount</p>
                                    <p class="text-white font-medium">৳${order.total_amount.toFixed(2)}</p>
                                </div>
                                <div>
                                    <p class="text-gray-400">Date</p>
                                    <p class="text-white">${new Date(order.created_at).toLocaleDateString()}</p>
                                </div>
                            </div>
                            <div class="mt-2">
                                <p class="text-gray-400 text-xs mb-1">Items:</p>
                                <div class="text-sm text-gray-300">
                                    ${order.items.map(item => `${item.name} x${item.quantity}`).join(', ')}
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>`
            }
        `;
        
        modal.classList.add('active');
    }
    
    
    async function handleEditUserSubmit(e) {
        e.preventDefault();
        
        const userId = document.getElementById('edit-user-id').value;
        const formData = {
            username: document.getElementById('edit-username').value,
            phone: document.getElementById('edit-phone').value,
            address: document.getElementById('edit-address').value,
            city: document.getElementById('edit-city').value,
            role: document.getElementById('edit-role').value,
            is_active: document.getElementById('edit-is-active').checked,
            is_verified: document.getElementById('edit-is-verified').checked
        };
        
        try {
            const response = await fetch(`/api/admin/users/${userId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });
            
            const data = await response.json();
            
            if (data.success) {
                alert(data.message);
                closeEditUserModal();
                loadUsers(); // Reload the users table
            } else {
                alert('Error: ' + data.message);
            }
        } catch (error) {
            console.error('Error updating user:', error);
            alert('Error updating user');
        }
    }
    
    // Modal close functions
    window.closeUserDetailsModal = function() {
        document.getElementById('user-details-modal').classList.remove('active');
    };
    
    window.closeEditUserModal = function() {
        document.getElementById('edit-user-modal').classList.remove('active');
    };

    window.closeUserOrdersModal = function() {
        document.getElementById('user-orders-modal').classList.remove('active');
    };

    window.closeMessageDetailsModal = function() {
        document.getElementById('message-details-modal').classList.remove('active');
    };
    
    
    // Modal event listeners
    document.getElementById('close-user-details-modal').addEventListener('click', closeUserDetailsModal);
    document.getElementById('close-edit-user-modal').addEventListener('click', closeEditUserModal);
    document.getElementById('close-user-orders-modal').addEventListener('click', closeUserOrdersModal);
    document.getElementById('close-message-details-modal').addEventListener('click', closeMessageDetailsModal);
    
    // Close modals when clicking outside
    document.getElementById('user-details-modal').addEventListener('click', function(e) {
        if (e.target === this) closeUserDetailsModal();
    });
    
    document.getElementById('edit-user-modal').addEventListener('click', function(e) {
        if (e.target === this) closeEditUserModal();
    });

    document.getElementById('user-orders-modal').addEventListener('click', function(e) {
        if (e.target === this) closeUserOrdersModal();
    });

    document.getElementById('message-details-modal').addEventListener('click', function(e) {
        if (e.target === this) closeMessageDetailsModal();
    });
    
    // Filter handling
    document.getElementById('apply-filters').addEventListener('click', () => {
        const filters = {
            search: document.getElementById('user-search').value,
            role: document.getElementById('role-filter').value,
            status: document.getElementById('status-filter').value
        };
        loadUsers(1, filters);
    });

    // Message Management Functions
    let currentMessagesPage = 1;
    let currentMessagesFilters = {};

    async function loadMessages(page = 1, filters = {}) {
        try {
            const params = new URLSearchParams({
                page: page,
                ...filters
            });
            
            const response = await fetch(`/api/admin/contact-messages?${params}`);
            const data = await response.json();
            
            if (data.success) {
                currentMessagesPage = page;
                currentMessagesFilters = filters;
                
                // Update statistics
                updateMessageStats(data.stats);
                
                // Update table
                updateMessagesTable(data.messages);
                
                // Update pagination
                updateMessagesPagination(data.pagination);
                
                // Update unread badge
                updateUnreadBadge(data.stats.unread);
            }
        } catch (error) {
            console.error('Error loading messages:', error);
            showNotification('Failed to load messages', 'error');
        }
    }

    function updateMessageStats(stats) {
        document.getElementById('total-messages-count').textContent = stats.total;
        document.getElementById('unread-messages-count').textContent = stats.unread;
        document.getElementById('replied-messages-count').textContent = stats.replied;
    }

    function updateUnreadBadge(unreadCount) {
        const badge = document.getElementById('unread-messages-badge');
        if (unreadCount > 0) {
            badge.textContent = unreadCount;
            badge.classList.remove('hidden');
        } else {
            badge.classList.add('hidden');
        }
    }

    function updateMessagesTable(messages) {
        const tbody = document.getElementById('messages-table-body');
        
        if (messages.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="px-4 py-8 text-center text-gray-400">
                        <i class="fas fa-inbox text-4xl mb-2"></i>
                        <p>No messages found</p>
                    </td>
                </tr>
            `;
            return;
        }
        
        tbody.innerHTML = messages.map(message => {
            const date = new Date(message.created_at).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
            
            const statusClass = message.is_read ? 
                (message.is_replied ? 'bg-green-900 text-green-300' : 'bg-blue-900 text-blue-300') : 
                'bg-red-900 text-red-300';
            
            const statusText = message.is_replied ? 'Replied' : (message.is_read ? 'Read' : 'Unread');
            
            return `
                <tr class="hover:bg-gray-600 transition cursor-pointer ${!message.is_read ? 'bg-gray-650' : ''}" onclick="viewMessageDetails(${message.id})">
                    <td class="px-4 py-3">
                        <div class="flex items-center">
                            <div class="flex-shrink-0 h-8 w-8">
                                <div class="h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center">
                                    <span class="text-sm font-medium text-white">${message.name.charAt(0).toUpperCase()}</span>
                                </div>
                            </div>
                            <div class="ml-3">
                                <div class="text-sm font-medium text-white ${!message.is_read ? 'font-bold' : ''}">${message.name}</div>
                                <div class="text-sm text-gray-300">${message.email}</div>
                            </div>
                        </div>
                    </td>
                    <td class="px-4 py-3">
                        <div class="text-sm text-white ${!message.is_read ? 'font-bold' : ''}">${message.subject}</div>
                        <div class="text-sm text-gray-400 truncate max-w-xs">${message.message.substring(0, 60)}...</div>
                    </td>
                    <td class="px-4 py-3 text-sm text-gray-300">${date}</td>
                    <td class="px-4 py-3">
                        <span class="px-2 py-1 text-xs font-medium rounded-full ${statusClass}">${statusText}</span>
                    </td>
                    <td class="px-4 py-3 text-sm" onclick="event.stopPropagation()">
                        <div class="flex space-x-2">
                            ${!message.is_read ? `
                                <button onclick="markMessageAsRead(${message.id})" class="text-green-400 hover:text-green-300 transition" title="Mark as Read">
                                    <i class="fas fa-check"></i>
                                </button>
                            ` : `
                                <button onclick="markMessageAsUnread(${message.id})" class="text-yellow-400 hover:text-yellow-300 transition" title="Mark as Unread">
                                    <i class="fas fa-undo"></i>
                                </button>
                            `}
                            <button onclick="deleteMessage(${message.id})" class="text-red-400 hover:text-red-300 transition">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    function updateMessagesPagination(pagination) {
        const container = document.getElementById('messages-pagination');
        
        if (pagination.pages <= 1) {
            container.innerHTML = '';
            return;
        }
        
        const prevDisabled = pagination.page === 1;
        const nextDisabled = pagination.page === pagination.pages;
        
        container.innerHTML = `
            <div class="flex justify-between items-center">
                <div class="text-sm text-gray-300">
                    Showing ${pagination.start} to ${pagination.end} of ${pagination.total} messages
                </div>
                <div class="flex space-x-1">
                    <button onclick="loadMessages(${pagination.page - 1}, currentMessagesFilters)" 
                            ${prevDisabled ? 'disabled' : ''}
                            class="px-3 py-1 text-sm bg-gray-600 text-white rounded hover:bg-gray-500 disabled:opacity-50 disabled:cursor-not-allowed">
                        Previous
                    </button>
                    <span class="px-3 py-1 text-sm text-white">Page ${pagination.page} of ${pagination.pages}</span>
                    <button onclick="loadMessages(${pagination.page + 1}, currentMessagesFilters)" 
                            ${nextDisabled ? 'disabled' : ''}
                            class="px-3 py-1 text-sm bg-gray-600 text-white rounded hover:bg-gray-500 disabled:opacity-50 disabled:cursor-not-allowed">
                        Next
                    </button>
                </div>
            </div>
        `;
    }

    // Message actions
    window.viewMessage = async function(messageId) {
        try {
            const response = await fetch(`/api/admin/contact-messages/${messageId}`);
            if (!response.ok) {
                // If endpoint doesn't exist, create a simple modal
                const messages = document.querySelectorAll('#messages-table-body tr');
                // For now, just mark as read and show basic info
                await markMessageAsRead(messageId);
                return;
            }
            
            const data = await response.json();
            showMessageDetails(data.message);
        } catch (error) {
            console.error('Error viewing message:', error);
            showNotification('Failed to load message details', 'error');
        }
    };

    window.viewMessageDetails = async function(messageId) {
        try {
            // First, mark message as read silently
            await markMessageAsReadSilent(messageId);
            
            // Fetch the full message data from the backend
            const response = await fetch(`/api/admin/contact-messages/${messageId}`);
            
            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    showMessageDetailsModal(data.message);
                    // Reload messages to update the read status
                    setTimeout(() => loadMessages(currentMessagesPage, currentMessagesFilters), 100);
                    return;
                }
            }
            
            // Fallback: If backend endpoint doesn't exist or fails, try to extract from table
            const tableRows = document.querySelectorAll('#messages-table-body tr');
            let messageData = null;
            
            // Find the message in the current table data
            for (let row of tableRows) {
                if (row.onclick && row.onclick.toString().includes(`(${messageId})`)) {
                    const cells = row.querySelectorAll('td');
                    if (cells.length >= 4) {
                        messageData = {
                            id: messageId,
                            name: cells[0].querySelector('.text-white').textContent.trim(),
                            email: cells[0].querySelector('.text-gray-300').textContent.trim(),
                            subject: cells[1].querySelector('.text-white').textContent.trim(),
                            message: "Full message content not available. Please check the database directly or contact the system administrator.",
                            created_at: cells[2].textContent.trim(),
                            status: cells[3].querySelector('span').textContent.trim()
                        };
                    }
                    break;
                }
            }
            
            if (messageData) {
                showMessageDetailsModal(messageData);
                // Reload messages to update the read status
                setTimeout(() => loadMessages(currentMessagesPage, currentMessagesFilters), 100);
            } else {
                showNotification('Message details not found', 'error');
            }
        } catch (error) {
            console.error('Error viewing message details:', error);
            showNotification('Failed to load message details', 'error');
        }
    };

    async function markMessageAsReadSilent(messageId) {
        try {
            const response = await fetch(`/api/admin/contact-messages/${messageId}/mark-read`, {
                method: 'POST'
            });
            const data = await response.json();
            return data.success;
        } catch (error) {
            console.error('Error marking message as read silently:', error);
            return false;
        }
    }

    function showMessageDetailsModal(message) {
        const modal = document.getElementById('message-details-modal');
        const content = document.getElementById('message-details-content');
        
        // Format the date properly
        const formattedDate = message.created_at ? 
            new Date(message.created_at).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            }) : message.created_at;
        
        const statusText = message.is_replied ? 'Replied' : (message.is_read ? 'Read' : 'Unread');
        
        content.innerHTML = `
            <div class="bg-white bg-opacity-5 rounded-lg p-6">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    <!-- Sender Information -->
                    <div class="space-y-4">
                        <h3 class="text-lg font-semibold text-white border-b border-gray-600 pb-2">Sender Information</h3>
                        <div class="space-y-2">
                            <div>
                                <span class="text-blue-300 font-medium">Name:</span>
                                <span class="text-white ml-2">${message.name}</span>
                            </div>
                            <div>
                                <span class="text-blue-300 font-medium">Email:</span>
                                <span class="text-white ml-2">${message.email}</span>
                            </div>
                            <div>
                                <span class="text-blue-300 font-medium">Date:</span>
                                <span class="text-white ml-2">${formattedDate}</span>
                            </div>
                            <div>
                                <span class="text-blue-300 font-medium">Status:</span>
                                <span class="text-white ml-2">${statusText}</span>
                            </div>
                            ${message.read_by ? `
                            <div>
                                <span class="text-blue-300 font-medium">Read by:</span>
                                <span class="text-white ml-2">${message.read_by}</span>
                            </div>
                            ` : ''}
                        </div>
                    </div>
                    
                    <!-- Message Actions -->
                    <div class="space-y-4">
                        <h3 class="text-lg font-semibold text-white border-b border-gray-600 pb-2">Actions</h3>
                        <div class="space-y-2">
                            <button onclick="markMessageAsUnread(${message.id}); closeMessageDetailsModal();" 
                                    class="w-full bg-yellow-600 hover:bg-yellow-700 text-white py-2 px-4 rounded-lg transition">
                                <i class="fas fa-undo mr-2"></i>Mark as Unread
                            </button>
                            <button onclick="deleteMessage(${message.id}); closeMessageDetailsModal();" 
                                    class="w-full bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded-lg transition">
                                <i class="fas fa-trash mr-2"></i>Delete Message
                            </button>
                            <a href="mailto:${message.email}?subject=Re: ${encodeURIComponent(message.subject)}" 
                               class="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg transition inline-block text-center">
                                <i class="fas fa-reply mr-2"></i>Reply via Email
                            </a>
                        </div>
                    </div>
                </div>
                
                <!-- Subject -->
                <div class="mb-6">
                    <h3 class="text-lg font-semibold text-white border-b border-gray-600 pb-2 mb-4">Subject</h3>
                    <p class="text-white bg-gray-700 p-4 rounded-lg">${message.subject}</p>
                </div>
                
                <!-- Message Content -->
                <div class="mb-6">
                    <h3 class="text-lg font-semibold text-white border-b border-gray-600 pb-2 mb-4">Message</h3>
                    <div class="text-white bg-gray-700 p-4 rounded-lg whitespace-pre-wrap max-h-96 overflow-y-auto">
${message.message}
                    </div>
                </div>
                
                ${message.admin_notes ? `
                <!-- Admin Notes -->
                <div class="mb-6">
                    <h3 class="text-lg font-semibold text-white border-b border-gray-600 pb-2 mb-4">Admin Notes</h3>
                    <div class="text-white bg-gray-700 p-4 rounded-lg whitespace-pre-wrap">
${message.admin_notes}
                    </div>
                </div>
                ` : ''}
            </div>
            
            <!-- Action Buttons -->
            <div class="flex justify-end space-x-3 mt-6 pt-4 border-t border-gray-600">
                <button onclick="closeMessageDetailsModal();" 
                        class="bg-gray-600 hover:bg-gray-700 text-white py-2 px-6 rounded-lg transition">
                    <i class="fas fa-times mr-2"></i>Close
                </button>
            </div>
        `;
        
        modal.classList.add('active');
    }

    window.markMessageAsRead = async function(messageId) {
        try {
            const response = await fetch(`/api/admin/contact-messages/${messageId}/mark-read`, {
                method: 'POST'
            });
            
            const data = await response.json();
            if (data.success) {
                showNotification('Message marked as read', 'success');
                loadMessages(currentMessagesPage, currentMessagesFilters);
            } else {
                showNotification(data.message || 'Failed to mark message as read', 'error');
            }
        } catch (error) {
            console.error('Error marking message as read:', error);
            showNotification('Failed to mark message as read', 'error');
        }
    };

    window.markMessageAsUnread = async function(messageId) {
        try {
            const response = await fetch(`/api/admin/contact-messages/${messageId}/mark-unread`, {
                method: 'POST'
            });
            
            const data = await response.json();
            if (data.success) {
                showNotification('Message marked as unread', 'success');
                loadMessages(currentMessagesPage, currentMessagesFilters);
            } else {
                showNotification(data.message || 'Failed to mark message as unread', 'error');
            }
        } catch (error) {
            console.error('Error marking message as unread:', error);
            showNotification('Failed to mark message as unread', 'error');
        }
    };

    window.deleteMessage = async function(messageId) {
        if (!confirm('Are you sure you want to delete this message? This action cannot be undone.')) {
            return;
        }
        
        try {
            const response = await fetch(`/api/admin/contact-messages/${messageId}`, {
                method: 'DELETE'
            });
            
            const data = await response.json();
            if (data.success) {
                showNotification('Message deleted successfully', 'success');
                loadMessages(currentMessagesPage, currentMessagesFilters);
            } else {
                showNotification(data.message || 'Failed to delete message', 'error');
            }
        } catch (error) {
            console.error('Error deleting message:', error);
            showNotification('Failed to delete message', 'error');
        }
    };

    // Message event listeners
    if (document.getElementById('refresh-messages-btn')) {
        document.getElementById('refresh-messages-btn').addEventListener('click', () => {
            showNotification('Refreshing messages...', 'info');
            loadMessages(currentMessagesPage, currentMessagesFilters);
        });
    }

    if (document.getElementById('mark-all-read-btn')) {
        document.getElementById('mark-all-read-btn').addEventListener('click', async () => {
            if (!confirm('Are you sure you want to mark all messages as read?')) {
                return;
            }
            
            try {
                const response = await fetch('/api/admin/contact-messages/mark-all-read', {
                    method: 'POST'
                });
                
                const data = await response.json();
                if (data.success) {
                    showNotification('All messages marked as read', 'success');
                    loadMessages(currentMessagesPage, currentMessagesFilters);
                } else {
                    showNotification(data.message || 'Failed to mark all messages as read', 'error');
                }
            } catch (error) {
                console.error('Error marking all messages as read:', error);
                showNotification('Failed to mark all messages as read', 'error');
            }
        });
    }

    if (document.getElementById('message-status-filter')) {
        document.getElementById('message-status-filter').addEventListener('change', (e) => {
            const filters = {
                ...currentMessagesFilters,
                status: e.target.value
            };
            loadMessages(1, filters);
        });
    }

    if (document.getElementById('message-search')) {
        let searchTimeout;
        document.getElementById('message-search').addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                const filters = {
                    ...currentMessagesFilters,
                    search: e.target.value
                };
                loadMessages(1, filters);
            }, 500);
        });
    }

    // Load messages on page load if on messages tab
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('tab') === 'messages') {
        // Switch to messages tab
        const messagesTab = document.querySelector('[data-tab="messages"]');
        if (messagesTab) {
            messagesTab.click();
        }
    }

    // Notification function
    function showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg max-w-sm transition-all duration-300 transform translate-x-full`;
        
        // Set colors based on type
        if (type === 'success') {
            notification.className += ' bg-green-600 text-white';
        } else if (type === 'error') {
            notification.className += ' bg-red-600 text-white';
        } else {
            notification.className += ' bg-blue-600 text-white';
        }
        
        notification.innerHTML = `
            <div class="flex items-center">
                <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'} mr-2"></i>
                <span>${message}</span>
                <button onclick="this.parentElement.parentElement.remove()" class="ml-auto text-white hover:text-gray-200">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;
        
        // Add to page
        document.body.appendChild(notification);
        
        // Animate in
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (notification.parentElement) {
                    notification.remove();
                }
            }, 300);
        }, 5000);
    }
});
