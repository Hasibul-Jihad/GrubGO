// Configuration settings for the GrubGO application

// OAuth Configuration for social login providers
const OAuthConfig = {
    GOOGLE_CLIENT_ID: 'YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com',
    FACEBOOK_CLIENT_ID: 'YOUR_FACEBOOK_APP_ID',
    REDIRECT_URI: window.location.origin + window.location.pathname
};

// Order statuses with emojis, colors, and descriptions
const ORDER_STATUSES = {
    'pending': { 
        label: 'Order Placed', 
        emoji: '📝', 
        color: 'blue',
        description: 'Your order has been received'
    },
    'confirmed': { 
        label: 'Confirmed', 
        emoji: '✅', 
        color: 'green',
        description: 'Restaurant confirmed your order'
    },
    'preparing': { 
        label: 'Preparing', 
        emoji: '👨‍🍳', 
        color: 'yellow',
        description: 'Your food is being prepared'
    },
    'ready': { 
        label: 'Ready for Pickup', 
        emoji: '🎯', 
        color: 'orange',
        description: 'Food is ready, driver assigned'
    },
    'picked_up': { 
        label: 'Out for Delivery', 
        emoji: '🚗', 
        color: 'purple',
        description: 'Driver is on the way to you'
    },
    'out_for_delivery': { 
        label: 'Out for Delivery', 
        emoji: '🚗', 
        color: 'purple',
        description: 'Driver is on the way to you'
    },
    'delivered': { 
        label: 'Delivered', 
        emoji: '🎉', 
        color: 'green',
        description: 'Order has been delivered'
    },
    'cancelled': { 
        label: 'Cancelled', 
        emoji: '❌', 
        color: 'red',
        description: 'Order has been cancelled'
    }
};

// Application constants
const APP_CONFIG = {
    DELIVERY_FEE: 60,
    ORDER_TIMEOUT: 45, // minutes
    TOAST_DURATION: 3000, // milliseconds
    ANIMATION_DURATION: 300, // milliseconds
    ORDER_ID_LENGTH: 6
};

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { OAuthConfig, ORDER_STATUSES, APP_CONFIG };
} else {
    window.OAuthConfig = OAuthConfig;
    window.ORDER_STATUSES = ORDER_STATUSES;
    window.APP_CONFIG = APP_CONFIG;
}
