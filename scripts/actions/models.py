from flask_sqlalchemy import SQLAlchemy
from flask_login import UserMixin
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, timezone
import secrets

db = SQLAlchemy()

class User(UserMixin, db.Model):
    """User model for customer accounts"""
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(120), unique=True, nullable=False)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password_hash = db.Column(db.String(128))
    phone = db.Column(db.String(15))
    address = db.Column(db.Text)
    city = db.Column(db.String(50))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    last_login = db.Column(db.DateTime)
    
    # User role and status
    role = db.Column(db.String(20), default='customer')  # customer, admin, super_admin
    is_active = db.Column(db.Boolean, default=True)
    is_verified = db.Column(db.Boolean, default=False)
    
    # User preferences
    email_notifications = db.Column(db.Boolean, default=True)
    sms_notifications = db.Column(db.Boolean, default=True)
    marketing_emails = db.Column(db.Boolean, default=False)
    
    # User stats (computed fields for performance)
    total_orders = db.Column(db.Integer, default=0)
    total_spent = db.Column(db.Float, default=0.0)
    
    # Relationships
    orders = db.relationship('Order', backref='customer', lazy=True)
    addresses = db.relationship('UserAddress', backref='user', lazy=True, cascade='all, delete-orphan')
    
    def set_password(self, password):
        """Hash and set password"""
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        """Check if provided password matches hash"""
        return check_password_hash(self.password_hash, password)
    
    def update_stats(self):
        """Update user statistics"""
        completed_orders = Order.query.filter_by(user_id=self.id, status='delivered').all()
        self.total_orders = len(completed_orders)
        self.total_spent = sum(order.total_amount for order in completed_orders)
        db.session.commit()
    
    def get_default_address(self):
        """Get user's default address"""
        default_addr = UserAddress.query.filter_by(user_id=self.id, is_default=True).first()
        return default_addr or self.addresses[0] if self.addresses else None
    
    def is_admin(self):
        """Check if user is admin"""
        return self.role in ['admin', 'super_admin']
    
    def is_super_admin(self):
        """Check if user is super admin"""
        return self.role == 'super_admin'
    
    def can_manage_users(self):
        """Check if user can manage other users"""
        return self.is_admin()
    
    def __repr__(self):
        return f'<User {self.username}>'

class UserAddress(db.Model):
    """User address model for multiple delivery addresses"""
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    label = db.Column(db.String(50), nullable=False)  # Home, Work, etc.
    address_line_1 = db.Column(db.String(200), nullable=False)
    address_line_2 = db.Column(db.String(200))
    city = db.Column(db.String(50), nullable=False)
    postal_code = db.Column(db.String(10))
    phone = db.Column(db.String(15))
    is_default = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def __repr__(self):
        return f'<UserAddress {self.label} for {self.user.username}>'

class Restaurant(db.Model):
    """Restaurant model"""
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    slug = db.Column(db.String(100), unique=True, nullable=False)
    image_url = db.Column(db.String(200))
    cuisine = db.Column(db.String(100))
    rating = db.Column(db.Float, default=0.0)
    delivery_time = db.Column(db.String(20))
    delivery_fee = db.Column(db.Float, default=0.0)
    address = db.Column(db.Text)
    city = db.Column(db.String(50))  # Keep for backward compatibility
    city_id = db.Column(db.Integer, db.ForeignKey('city.id'))
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    menu_items = db.relationship('MenuItem', backref='restaurant', lazy=True)
    orders = db.relationship('Order', backref='restaurant', lazy=True)
    deals = db.relationship('Deal', backref='restaurant', lazy=True)
    deals = db.relationship('Deal', backref='restaurant', lazy=True)
    
    def __repr__(self):
        return f'<Restaurant {self.name}>'

class MenuItem(db.Model):
    """Menu item model"""
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text)
    price = db.Column(db.Float, nullable=False)
    image_url = db.Column(db.String(200))
    category = db.Column(db.String(50))
    is_available = db.Column(db.Boolean, default=True)
    restaurant_id = db.Column(db.Integer, db.ForeignKey('restaurant.id'), nullable=False)
    
    def __repr__(self):
        return f'<MenuItem {self.name}>'

class Order(db.Model):
    """Order model"""
    id = db.Column(db.Integer, primary_key=True)
    order_number = db.Column(db.String(20), unique=True, nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    restaurant_id = db.Column(db.Integer, db.ForeignKey('restaurant.id'), nullable=False)
    status = db.Column(db.String(20), default='pending')  # pending, confirmed, preparing, ready, delivered, cancelled
    total_amount = db.Column(db.Float, nullable=False)
    delivery_fee = db.Column(db.Float, default=60.0)
    delivery_address = db.Column(db.Text, nullable=False)
    phone = db.Column(db.String(15), nullable=False)
    notes = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    delivered_at = db.Column(db.DateTime)
    
    # Relationships
    order_items = db.relationship('OrderItem', backref='order', lazy=True, cascade='all, delete-orphan')
    
    def __repr__(self):
        return f'<Order {self.order_number}>'

class OrderItem(db.Model):
    """Order item model - items within an order"""
    id = db.Column(db.Integer, primary_key=True)
    order_id = db.Column(db.Integer, db.ForeignKey('order.id'), nullable=False)
    menu_item_id = db.Column(db.Integer, db.ForeignKey('menu_item.id'), nullable=False)
    quantity = db.Column(db.Integer, nullable=False)
    price = db.Column(db.Float, nullable=False)  # Price at time of order
    
    # Relationships
    menu_item = db.relationship('MenuItem', backref='order_items')
    
    def __repr__(self):
        return f'<OrderItem {self.quantity}x {self.menu_item.name}>'

class Division(db.Model):
    """Division model for administrative divisions of Bangladesh"""
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    icon = db.Column(db.String(50))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    cities = db.relationship('City', backref='division', lazy=True)
    
    def __repr__(self):
        return f'<Division {self.name}>'

class City(db.Model):
    """City model"""
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    image_url = db.Column(db.String(200))
    restaurant_count = db.Column(db.String(20))  # e.g. "850+"
    latitude = db.Column(db.Float)
    longitude = db.Column(db.Float)
    is_active = db.Column(db.Boolean, default=True)
    is_popular = db.Column(db.Boolean, default=False)
    division_id = db.Column(db.Integer, db.ForeignKey('division.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    restaurants = db.relationship('Restaurant', backref='city_obj', lazy=True)
    
    def __repr__(self):
        return f'<City {self.name}>'

class Deal(db.Model):
    """Deal model for promotional offers"""
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    image_url = db.Column(db.String(200))
    discount = db.Column(db.String(20))  # e.g. "55% OFF"
    discount_value = db.Column(db.Integer)
    description = db.Column(db.Text)
    price = db.Column(db.Float, nullable=False)
    original_price = db.Column(db.Float, nullable=False)
    restaurant_id = db.Column(db.Integer, db.ForeignKey('restaurant.id'), nullable=False)
    category = db.Column(db.String(50))
    valid_until = db.Column(db.Date)
    is_popular = db.Column(db.Boolean, default=False)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def __repr__(self):
        return f'<Deal {self.name}>'

class Cart(db.Model):
    """Cart model for storing user's current cart items"""
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    menu_item_id = db.Column(db.String(50), nullable=False)  # Can be item ID or deal ID
    quantity = db.Column(db.Integer, nullable=False, default=1)
    restaurant_id = db.Column(db.Integer, nullable=False)
    restaurant_name = db.Column(db.String(100), nullable=False)
    item_name = db.Column(db.String(100), nullable=False)
    item_price = db.Column(db.Float, nullable=False)
    item_image = db.Column(db.String(255))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __repr__(self):
        return f'<Cart {self.user_id}: {self.item_name} x{self.quantity}>'

class SavedCart(db.Model):
    """Model for storing saved carts for later use"""
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    restaurant_id = db.Column(db.Integer, nullable=False)
    restaurant_name = db.Column(db.String(100), nullable=False)
    cart_data = db.Column(db.Text, nullable=False)  # JSON string of cart items
    total_amount = db.Column(db.Float, nullable=False)
    saved_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def get_cart_items(self):
        """Get cart items as Python object"""
        import json
        return json.loads(self.cart_data)
    
    def set_cart_items(self, items):
        """Set cart items from Python object"""
        import json
        self.cart_data = json.dumps(items)
    
    def __repr__(self):
        return f'<SavedCart {self.user_id}: {self.restaurant_name}>'

class UserSession(db.Model):
    """User session model for tracking user login state"""
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    session_token = db.Column(db.String(255), unique=True, nullable=False)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    last_activity = db.Column(db.DateTime, default=datetime.utcnow)
    expires_at = db.Column(db.DateTime)
    user_agent = db.Column(db.String(500))
    ip_address = db.Column(db.String(45))
    
    # Relationships
    user = db.relationship('User', backref='sessions')
    
    @staticmethod
    def generate_token():
        """Generate a secure session token"""
        return secrets.token_urlsafe(32)
    
    def is_expired(self):
        """Check if session is expired"""
        if self.expires_at:
            return datetime.now(timezone.utc) > self.expires_at
        return False
    
    def update_activity(self):
        """Update last activity timestamp"""
        self.last_activity = datetime.now(timezone.utc)
        db.session.commit()
    
    def __repr__(self):
        return f'<UserSession {self.session_token[:8]}... for {self.user.username}>'

class OrderStatus(db.Model):
    """Order status tracking model for real-time updates"""
    id = db.Column(db.Integer, primary_key=True)
    order_id = db.Column(db.Integer, db.ForeignKey('order.id'), nullable=False)
    status = db.Column(db.String(20), nullable=False)
    message = db.Column(db.Text)
    timestamp = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    
    # Relationships
    order = db.relationship('Order', backref='status_history')
    
    def __repr__(self):
        return f'<OrderStatus {self.status} for Order {self.order_id}>'

class ContactMessage(db.Model):
    """Contact form messages model"""
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), nullable=False)
    subject = db.Column(db.String(200))
    message = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    is_read = db.Column(db.Boolean, default=False)
    is_replied = db.Column(db.Boolean, default=False)
    admin_notes = db.Column(db.Text)
    read_by = db.Column(db.Integer, db.ForeignKey('user.id'))
    read_at = db.Column(db.DateTime)
    
    # Relationships
    admin_user = db.relationship('User', foreign_keys=[read_by])
    
    def mark_as_read(self, admin_user_id):
        """Mark message as read by admin"""
        self.is_read = True
        self.read_by = admin_user_id
        self.read_at = datetime.now(timezone.utc)
        db.session.commit()
    
    def to_dict(self):
        """Convert to dictionary for JSON serialization"""
        return {
            'id': self.id,
            'name': self.name,
            'email': self.email,
            'subject': self.subject,
            'message': self.message,
            'created_at': self.created_at.isoformat(),
            'is_read': self.is_read,
            'is_replied': self.is_replied,
            'admin_notes': self.admin_notes,
            'read_by': self.admin_user.username if self.admin_user else None,
            'read_at': self.read_at.isoformat() if self.read_at else None
        }
    
    def __repr__(self):
        return f'<ContactMessage from {self.email}: {self.subject[:30]}...>'
