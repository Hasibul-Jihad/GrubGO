import os
import sys

# Add scripts directory to Python path
sys.path.append(os.path.join(os.path.dirname(__file__), 'scripts'))

from flask import Flask, render_template, request, redirect, url_for, flash, jsonify, session, abort
from flask_login import LoginManager, login_user, logout_user, login_required, current_user
from scripts.actions.models import db, User, Restaurant, MenuItem, Order, OrderItem, Division, City, Deal, Cart, SavedCart, UserSession, OrderStatus, ContactMessage
from scripts.actions.forms import RegistrationForm, LoginForm, EditProfileForm
from scripts.actions.cart_api import cart_bp
from scripts.actions.order_service import order_service
from functools import wraps
from datetime import datetime, timedelta, timezone
import secrets

app = Flask(__name__)

# Configuration
app.config['SECRET_KEY'] = 'your-secret-key-change-this-in-production'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///grubgo.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# Initialize extensions
db.init_app(app)
login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'login'
login_manager.login_message = 'Please log in to access this page.'

# Initialize order service
order_service.init_app(app)

# Register blueprints
app.register_blueprint(cart_bp)

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

# Create database tables
with app.app_context():
    db.create_all()
    
    # Initialize order service after database is ready
    try:
        # Clean up any overdue orders on startup
        order_service.check_and_force_deliver_overdue_orders()
        
        # Start simulations for any pending orders that should still be running
        pending_orders = Order.query.filter(
            Order.status.in_(['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery'])
        ).all()
        
        restarted_count = 0
        for order in pending_orders:
            # Check if order is not overdue (less than 7 minutes old)
            order_age = datetime.now(timezone.utc) - order.created_at
            if order_age.total_seconds() < 420:  # 7 minutes = 420 seconds
                # Restart simulation for this order
                order_service.start_order_simulation(order.id, order.user_id)
                restarted_count += 1
                
        print(f"Order service initialized. Restarted {restarted_count} order simulations.")
        
    except Exception as e:
        print(f"Error initializing order service: {str(e)}")

# Existing routes
@app.route('/')
def index():
    """Redirect to home page"""
    return render_template('home.html')

@app.route('/home')
def home():
    """Home page"""
    return render_template('home.html')

@app.route('/restaurants')
def restaurants():
    """Restaurants page"""
    restaurants_list = Restaurant.query.filter_by(is_active=True).all()
    return render_template('restaurants.html', restaurants=restaurants_list)

# Individual restaurant routes
@app.route('/restaurants/<slug>')
def restaurant_detail(slug):
    """Individual restaurant detail page"""
    restaurant = Restaurant.query.filter_by(slug=slug, is_active=True).first()
    if not restaurant:
        abort(404)
    
    # Map slug to template file
    template_mapping = {
        'burger-king': 'restaurants/burger-king.html',
        'pizza-hut': 'restaurants/pizza-hut.html',
        'kfc': 'restaurants/kfc.html',
        'dominos-pizza': 'restaurants/dominos-pizza.html',
        'serial-griller': 'restaurants/serial-griller.html',
        'test-restaurant': 'restaurants/test-restaurant.html'
    }
    
    template = template_mapping.get(slug, 'restaurants/test-restaurant.html')
    return render_template(template, restaurant=restaurant)

@app.route('/deals')
def deals():
    """Deals page"""
    return render_template('deals.html')

@app.route('/cities')
def cities():
    """Cities page"""
    return render_template('cities.html')

@app.route('/contact')
def contact():
    """Contact page"""
    return render_template('contact.html')

# New authentication routes
@app.route('/register', methods=['GET', 'POST'])
def register():
    """User registration - now redirects to home with modal"""
    if current_user.is_authenticated:
        return redirect(url_for('home'))
    
    # If it's a POST request, handle it normally for form submission
    if request.method == 'POST':
        form = RegistrationForm()
        if form.validate_on_submit():
            user = User(
                username=form.username.data,
                email=form.email.data,
                phone=form.phone.data,
                address=form.address.data,
                city=form.city.data
            )
            user.set_password(form.password.data)
            db.session.add(user)
            db.session.commit()
            flash('Registration successful! You can now log in.', 'success')
            return redirect(url_for('home'))
        return render_template('register.html', form=form)
    
    # For GET requests, redirect to home with modal trigger
    return redirect(url_for('home') + '?modal=register')

@app.route('/login', methods=['GET', 'POST'])
def login():
    """User login - now redirects to home with modal"""
    if current_user.is_authenticated:
        return redirect(url_for('home'))
    
    # If it's a POST request, handle it normally for form submission
    if request.method == 'POST':
        form = LoginForm()
        if form.validate_on_submit():
            user = User.query.filter_by(email=form.email.data).first()
            if user and user.check_password(form.password.data):
                login_user(user)
                # Update last login
                user.last_login = datetime.now(timezone.utc)
                db.session.commit()
                flash('Login successful!', 'success')
                next_page = request.args.get('next')
                return redirect(next_page) if next_page else redirect(url_for('home'))
            flash('Invalid email or password.', 'error')
        return render_template('login.html', form=form)
    
    # For GET requests, redirect to home with modal trigger
    return redirect(url_for('home') + '?modal=login')

@app.route('/logout')
@login_required
def logout():
    """User logout"""
    # Stop all order simulations for this user
    order_service.stop_user_simulations(current_user.id)
    
    # Clean up any active sessions
    if current_user.is_authenticated:
        UserSession.query.filter_by(user_id=current_user.id, is_active=True).update({'is_active': False})
        db.session.commit()
    
    logout_user()
    flash('You have been logged out.', 'info')
    return redirect(url_for('home'))

@app.route('/profile')
@login_required
def profile():
    """User profile page"""
    orders = Order.query.filter_by(user_id=current_user.id).order_by(Order.created_at.desc()).all()
    return render_template('profile.html', orders=orders)

@app.route('/orders')
@login_required
def orders():
    """User orders page"""
    # Check and force deliver overdue orders before showing the page
    order_service.check_and_force_deliver_overdue_orders(current_user.id)
    
    # Resume simulations for undelivered orders less than 10 minutes old
    order_service.resume_undelivered_simulations(current_user.id)
    
    orders = Order.query.filter_by(user_id=current_user.id).order_by(Order.created_at.desc()).all()
    return render_template('orders.html', orders=orders)

@app.route('/addresses')
@login_required
def addresses():
    """User addresses page"""
    from scripts.actions.models import UserAddress
    user_addresses = UserAddress.query.filter_by(user_id=current_user.id).order_by(UserAddress.is_default.desc(), UserAddress.created_at.desc()).all()
    return render_template('addresses.html', addresses=user_addresses)

@app.route('/edit_profile', methods=['GET', 'POST'])
@login_required
def edit_profile():
    """Edit user profile"""
    form = EditProfileForm()
    if form.validate_on_submit():
        current_user.username = form.username.data
        current_user.phone = form.phone.data
        current_user.address = form.address.data
        current_user.city = form.city.data
        db.session.commit()
        flash('Your profile has been updated!', 'success')
        return redirect(url_for('profile'))
    elif request.method == 'GET':
        form.username.data = current_user.username
        form.phone.data = current_user.phone
        form.address.data = current_user.address
        form.city.data = current_user.city
    
    return render_template('edit_profile.html', form=form)

# API Endpoints
@app.route('/api/cities')
def api_cities():
    """API endpoint to get cities data"""
    divisions = Division.query.all()
    popular_cities = City.query.filter_by(is_popular=True, is_active=True).all()
    total_active_cities = City.query.filter_by(is_active=True).count()
    
    # Format popular cities
    popular_cities_data = []
    for city in popular_cities:
        popular_cities_data.append({
            'name': city.name,
            'image': city.image_url,
            'restaurants': city.restaurant_count,
            'division': city.division.name.replace(' Division', ''),
            'coordinates': {
                'lat': city.latitude,
                'lng': city.longitude
            } if city.latitude and city.longitude else None,
            'isActive': city.is_active
        })
    
    # Format divisions with cities
    divisions_data = {}
    for division in divisions:
        division_name = division.name.replace(' Division', '')
        divisions_data[division_name] = {
            'name': division.name,
            'icon': division.icon,
            'cities': []
        }
        
        for city in division.cities:
            divisions_data[division_name]['cities'].append({
                'name': city.name,
                'restaurants': city.restaurant_count,
                'isActive': city.is_active
            })
    
    return jsonify({
        'popularCities': popular_cities_data,
        'divisions': divisions_data,
        'totalActiveCities': total_active_cities
    })

@app.route('/api/restaurants')
def api_restaurants():
    """API endpoint to get restaurants data"""
    restaurants = Restaurant.query.filter_by(is_active=True).all()
    
    restaurants_data = []
    for restaurant in restaurants:
        restaurants_data.append({
            'id': restaurant.id,
            'name': restaurant.name,
            'image': restaurant.image_url,
            'rating': restaurant.rating,
            'cuisine': restaurant.cuisine.split(', ') if restaurant.cuisine else [],
            'deliveryTime': restaurant.delivery_time,
            'delivery': 'Free delivery' if restaurant.delivery_fee == 0 else f'৳{restaurant.delivery_fee} delivery',
            'address': restaurant.address,
            'slug': restaurant.slug
        })
    
    return jsonify(restaurants_data)

@app.route('/api/deals')
def api_deals():
    """API endpoint to get deals data"""
    deals = Deal.query.filter_by(is_active=True).all()
    
    deals_data = []
    for deal in deals:
        deals_data.append({
            'id': deal.id,
            'name': deal.name,
            'image': deal.image_url,
            'discount': deal.discount,
            'discountValue': deal.discount_value,
            'description': deal.description,
            'price': deal.price,
            'originalPrice': deal.original_price,
            'restaurantId': deal.restaurant_id,
            'restaurantName': deal.restaurant.name,
            'restaurantSlug': deal.restaurant.slug,
            'category': deal.category,
            'validUntil': deal.valid_until.strftime('%Y-%m-%d') if deal.valid_until else None,
            'isPopular': deal.is_popular
        })
    
    return jsonify(deals_data)

# API Endpoints for Authentication (for modal functionality)
@app.route('/api/register', methods=['POST'])
def api_register():
    """API endpoint for modal registration"""
    if current_user.is_authenticated:
        return jsonify({'success': False, 'message': 'Already logged in'}), 400
    
    data = request.get_json()
    username = data.get('username')
    email = data.get('email')
    phone = data.get('phone')
    city = data.get('city')
    address = data.get('address')
    password = data.get('password')
    password2 = data.get('password2')
    
    # Basic validation
    if not all([username, email, phone, city, address, password, password2]):
        return jsonify({'success': False, 'message': 'All fields are required'}), 400
    
    if password != password2:
        return jsonify({'success': False, 'message': 'Passwords do not match'}), 400
    
    if len(password) < 6:
        return jsonify({'success': False, 'message': 'Password must be at least 6 characters long'}), 400
    
    # Check if user already exists
    existing_user = User.query.filter((User.email == email) | (User.username == username)).first()
    if existing_user:
        if existing_user.email == email:
            return jsonify({'success': False, 'message': 'Email already registered'}), 400
        else:
            return jsonify({'success': False, 'message': 'Username already taken'}), 400
    
    # Create new user
    try:
        user = User(
            username=username,
            email=email,
            phone=phone,
            address=address,
            city=city
        )
        user.set_password(password)
        db.session.add(user)
        db.session.flush()  # Get the user ID
        
        # Automatically log in the user after registration
        login_user(user)
        
        # Create session record
        session_token = UserSession.generate_token()
        user_session = UserSession(
            user_id=user.id,
            session_token=session_token,
            expires_at=datetime.now(timezone.utc) + timedelta(days=30),
            user_agent=request.headers.get('User-Agent', ''),
            ip_address=request.remote_addr
        )
        db.session.add(user_session)
        db.session.commit()
        
        return jsonify({
            'success': True, 
            'message': 'Registration successful! You are now logged in.', 
            'user': {
                'username': user.username, 
                'email': user.email
            },
            'session_token': session_token
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': 'Registration failed. Please try again.'}), 500

# User Management API Endpoints
@app.route('/api/user/change-password', methods=['POST'])
@login_required
def api_change_password():
    """API endpoint to change user password"""
    data = request.get_json()
    current_password = data.get('current_password')
    new_password = data.get('new_password')
    
    if not current_password or not new_password:
        return jsonify({'success': False, 'message': 'Current and new passwords are required'}), 400
    
    # Verify current password
    if not current_user.check_password(current_password):
        return jsonify({'success': False, 'message': 'Current password is incorrect'}), 400
    
    # Validate new password
    if len(new_password) < 6:
        return jsonify({'success': False, 'message': 'New password must be at least 6 characters long'}), 400
    
    try:
        current_user.set_password(new_password)
        db.session.commit()
        return jsonify({'success': True, 'message': 'Password updated successfully'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': 'Failed to update password'}), 500

@app.route('/api/user/addresses', methods=['GET', 'POST'])
@login_required
def api_user_addresses():
    """API endpoint to get and create user addresses"""
    from scripts.actions.models import UserAddress
    
    if request.method == 'POST':
        # Create new address
        data = request.get_json()
        
        if not data or not data.get('label') or not data.get('address_line_1') or not data.get('city'):
            return jsonify({'success': False, 'message': 'Required fields missing'}), 400
        
        try:
            # If this is the user's first address or they want it as default, set as default
            is_default = data.get('is_default', False) or not current_user.addresses
            
            # If setting as default, unset other defaults
            if is_default:
                UserAddress.query.filter_by(user_id=current_user.id, is_default=True).update({'is_default': False})
            
            new_address = UserAddress(
                user_id=current_user.id,
                label=data['label'],
                address_line_1=data['address_line_1'],
                address_line_2=data.get('address_line_2', ''),
                city=data['city'],
                postal_code=data.get('postal_code', ''),
                phone=data.get('phone', current_user.phone),
                is_default=is_default
            )
            
            db.session.add(new_address)
            db.session.commit()
            
            return jsonify({'success': True, 'message': 'Address added successfully', 'address_id': new_address.id})
        except Exception as e:
            db.session.rollback()
            return jsonify({'success': False, 'message': 'Failed to add address'}), 500
    
    # GET request - return all addresses
    addresses = UserAddress.query.filter_by(user_id=current_user.id).order_by(UserAddress.is_default.desc(), UserAddress.created_at.desc()).all()
    
    # Include primary address from user profile if no dedicated addresses
    addresses_data = []
    for addr in addresses:
        addresses_data.append({
            'id': addr.id,
            'label': addr.label,
            'address_line_1': addr.address_line_1,
            'address_line_2': addr.address_line_2,
            'city': addr.city,
            'postal_code': addr.postal_code,
            'phone': addr.phone,
            'is_default': addr.is_default,
            'created_at': addr.created_at.strftime('%Y-%m-%d %H:%M:%S')
        })
    
    # If no dedicated addresses, include primary address from profile
    if not addresses_data and current_user.address:
        addresses_data.append({
            'id': 'primary',
            'label': 'Primary Address',
            'address_line_1': current_user.address,
            'address_line_2': '',
            'city': current_user.city or '',
            'postal_code': '',
            'phone': current_user.phone or '',
            'is_default': True,
            'created_at': current_user.created_at.strftime('%Y-%m-%d %H:%M:%S')
        })
    
    return jsonify({'success': True, 'addresses': addresses_data})

@app.route('/api/user/addresses/<int:address_id>', methods=['PUT', 'DELETE'])
@login_required
def api_user_address_detail(address_id):
    """API endpoint to update or delete a specific address"""
    from scripts.actions.models import UserAddress
    
    address = UserAddress.query.filter_by(id=address_id, user_id=current_user.id).first_or_404()
    
    if request.method == 'PUT':
        # Update address
        data = request.get_json()
        
        try:
            if 'label' in data:
                address.label = data['label']
            if 'address_line_1' in data:
                address.address_line_1 = data['address_line_1']
            if 'address_line_2' in data:
                address.address_line_2 = data['address_line_2']
            if 'city' in data:
                address.city = data['city']
            if 'postal_code' in data:
                address.postal_code = data['postal_code']
            if 'phone' in data:
                address.phone = data['phone']
            
            # Handle default status
            if data.get('is_default', False):
                # Unset other defaults
                UserAddress.query.filter_by(user_id=current_user.id, is_default=True).update({'is_default': False})
                address.is_default = True
            
            db.session.commit()
            return jsonify({'success': True, 'message': 'Address updated successfully'})
        except Exception as e:
            db.session.rollback()
            return jsonify({'success': False, 'message': 'Failed to update address'}), 500
    
    elif request.method == 'DELETE':
        # Delete address
        try:
            # If this was the default address, make another one default
            if address.is_default:
                other_address = UserAddress.query.filter_by(user_id=current_user.id).filter(UserAddress.id != address_id).first()
                if other_address:
                    other_address.is_default = True
            
            db.session.delete(address)
            db.session.commit()
            return jsonify({'success': True, 'message': 'Address deleted successfully'})
        except Exception as e:
            db.session.rollback()
            return jsonify({'success': False, 'message': 'Failed to delete address'}), 500

@app.route('/api/user/addresses/<int:address_id>/set-default', methods=['POST'])
@login_required
def api_set_default_address(address_id):
    """API endpoint to set an address as default"""
    from scripts.actions.models import UserAddress
    
    address = UserAddress.query.filter_by(id=address_id, user_id=current_user.id).first_or_404()
    
    try:
        # Unset all other defaults
        UserAddress.query.filter_by(user_id=current_user.id, is_default=True).update({'is_default': False})
        # Set this one as default
        address.is_default = True
        db.session.commit()
        
        return jsonify({'success': True, 'message': 'Default address updated successfully'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': 'Failed to update default address'}), 500

@app.route('/api/user/orders')
@login_required
def api_user_orders():
    """API endpoint to get user's order history"""
    # Check and force deliver overdue orders before returning data
    order_service.check_and_force_deliver_overdue_orders(current_user.id)
    
    orders = Order.query.filter_by(user_id=current_user.id).order_by(Order.created_at.desc()).all()
    
    orders_data = []
    for order in orders:
        # Get status history
        status_history = OrderStatus.query.filter_by(order_id=order.id).order_by(OrderStatus.timestamp.asc()).all()
        
        orders_data.append({
            'id': order.id,
            'order_number': order.order_number,
            'restaurant_name': order.restaurant.name,
            'status': order.status,
            'total_amount': order.total_amount,
            'created_at': order.created_at.strftime('%Y-%m-%d %H:%M:%S'),
            'items': [
                {
                    'name': item.menu_item.name,
                    'quantity': item.quantity,
                    'price': item.price
                } for item in order.order_items
            ],
            'status_history': [{
                'status': status.status,
                'timestamp': status.timestamp.isoformat(),
                'message': status.message
            } for status in status_history]
        })
    
    return jsonify({'success': True, 'orders': orders_data})

@app.route('/api/user/orders/<int:order_id>/cancel', methods=['POST'])
@login_required
def api_cancel_order(order_id):
    """API endpoint to cancel an order"""
    order = Order.query.filter_by(id=order_id, user_id=current_user.id).first_or_404()
    
    # Only allow cancellation if order is in pending or confirmed status
    if order.status not in ['pending', 'confirmed']:
        return jsonify({'success': False, 'message': 'Order cannot be cancelled at this stage'}), 400
    
    try:
        # Stop the order simulation
        order_service.stop_order_simulation(order_id)
        
        # Update order status
        order.status = 'cancelled'
        
        # Add cancellation to status history
        cancel_status = OrderStatus(
            order_id=order_id,
            status='cancelled',
            message='Order cancelled by customer'
        )
        db.session.add(cancel_status)
        db.session.commit()
        
        return jsonify({'success': True, 'message': 'Order cancelled successfully'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': 'Failed to cancel order'}), 500

@app.route('/api/user/orders/<int:order_id>/reorder', methods=['POST'])
@login_required
def api_reorder(order_id):
    """API endpoint to reorder a previous order"""
    original_order = Order.query.filter_by(id=order_id, user_id=current_user.id).first_or_404()
    
    try:
        import random
        import string
        
        # Generate new order number
        order_number = ''.join(random.choices(string.ascii_uppercase + string.digits, k=8))
        
        # Create new order
        new_order = Order(
            order_number=order_number,
            user_id=current_user.id,
            restaurant_id=original_order.restaurant_id,
            status='pending',
            total_amount=original_order.total_amount,
            delivery_address=original_order.delivery_address
        )
        
        db.session.add(new_order)
        db.session.flush()  # Get the new order ID
        
        # Copy order items
        for item in original_order.order_items:
            new_item = OrderItem(
                order_id=new_order.id,
                menu_item_id=item.menu_item_id,
                quantity=item.quantity,
                price=item.price
            )
            db.session.add(new_item)
        
        db.session.commit()
        return jsonify({'success': True, 'message': 'Order placed successfully', 'order_id': new_order.id})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': 'Failed to place order'}), 500

@app.route('/api/user/orders/<int:order_id>/rate', methods=['POST'])
@login_required
def api_rate_order(order_id):
    """API endpoint to rate an order"""
    order = Order.query.filter_by(id=order_id, user_id=current_user.id).first_or_404()
    
    # Only allow rating if order is delivered
    if order.status != 'delivered':
        return jsonify({'success': False, 'message': 'Can only rate delivered orders'}), 400
    
    data = request.get_json()
    rating = data.get('rating')
    review = data.get('review', '')
    
    if not rating or not (1 <= rating <= 5):
        return jsonify({'success': False, 'message': 'Rating must be between 1 and 5'}), 400
    
    try:
        # For now, store the feedback in order notes
        # Later can create separate review model with proper rating/review fields
        feedback_text = f"Rating: {rating}/5"
        if review:
            feedback_text += f" | Review: {review}"
        
        if order.notes:
            order.notes += f" | Customer Feedback: {feedback_text}"
        else:
            order.notes = f"Customer Feedback: {feedback_text}"
        
        db.session.commit()
        return jsonify({'success': True, 'message': 'Rating submitted successfully'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': 'Failed to submit rating'}), 500

@app.route('/api/user/stats')
@login_required
def api_user_stats():
    """API endpoint to get user statistics"""
    total_orders = Order.query.filter_by(user_id=current_user.id).count()
    completed_orders = Order.query.filter_by(user_id=current_user.id, status='delivered').count()
    pending_orders = Order.query.filter(
        Order.user_id == current_user.id,
        Order.status.in_(['pending', 'confirmed', 'preparing'])
    ).count()
    
    total_spent = db.session.query(db.func.sum(Order.total_amount)).filter_by(
        user_id=current_user.id, status='delivered'
    ).scalar() or 0
    
    return jsonify({
        'success': True,
        'stats': {
            'total_orders': total_orders,
            'completed_orders': completed_orders,
            'pending_orders': pending_orders,
            'total_spent': float(total_spent)
        }
    })

# Admin routes and functionality
def admin_required(f):
    """Decorator to require admin access"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if not current_user.is_authenticated or not current_user.is_admin():
            flash('Access denied. Admin privileges required.', 'error')
            return redirect(url_for('home'))
        return f(*args, **kwargs)
    return decorated_function

@app.route('/admin')
@login_required
@admin_required
def admin_dashboard():
    """Admin dashboard"""
    # Get dashboard statistics
    stats = {
        'total_users': User.query.count(),
        'new_users_today': User.query.filter(
            db.func.date(User.created_at) == db.func.date(datetime.utcnow())
        ).count(),
        'active_orders': Order.query.filter(
            Order.status.in_(['pending', 'confirmed', 'preparing'])
        ).count(),
        'orders_today': Order.query.filter(
            db.func.date(Order.created_at) == db.func.date(datetime.utcnow())
        ).count(),
        'revenue_today': db.session.query(db.func.sum(Order.total_amount)).filter(
            db.func.date(Order.created_at) == db.func.date(datetime.utcnow()),
            Order.status == 'delivered'
        ).scalar() or 0,
        'revenue_growth': 15.2,  # Placeholder - calculate actual growth
        'total_messages': ContactMessage.query.count(),
        'unread_messages': ContactMessage.query.filter_by(is_read=False).count(),
        'messages_today': ContactMessage.query.filter(
            db.func.date(ContactMessage.created_at) == db.func.date(datetime.utcnow())
        ).count()
    }
    
    return render_template('admin_dashboard.html', stats=stats)

# Admin API Endpoints
@app.route('/api/admin/users')
@login_required
@admin_required
def api_admin_users():
    """API endpoint to get users for admin dashboard"""
    page = request.args.get('page', 1, type=int)
    per_page = 10
    search = request.args.get('search', '')
    role_filter = request.args.get('role', '')
    status_filter = request.args.get('status', '')
    
    # Build query
    query = User.query
    
    if search:
        query = query.filter(
            db.or_(
                User.username.contains(search),
                User.email.contains(search)
            )
        )
    
    if role_filter:
        query = query.filter(User.role == role_filter)
    
    if status_filter:
        if status_filter == 'active':
            query = query.filter(User.is_active == True)
        elif status_filter == 'inactive':
            query = query.filter(User.is_active == False)
        elif status_filter == 'verified':
            query = query.filter(User.is_verified == True)
        elif status_filter == 'unverified':
            query = query.filter(User.is_verified == False)
    
    # Paginate
    users_paginated = query.order_by(User.created_at.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    users_data = []
    for user in users_paginated.items:
        # Calculate total orders and revenue dynamically
        total_orders = Order.query.filter_by(user_id=user.id).count()
        total_spent = db.session.query(db.func.sum(Order.total_amount)).filter(
            Order.user_id == user.id,
            Order.status.in_(['confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered'])
        ).scalar() or 0
        
        users_data.append({
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'phone': user.phone,
            'role': user.role,
            'is_active': user.is_active,
            'is_verified': user.is_verified,
            'created_at': user.created_at.isoformat(),
            'total_orders': total_orders,
            'total_spent': float(total_spent)
        })
    
    return jsonify({
        'success': True,
        'users': users_data,
        'pagination': {
            'page': page,
            'pages': users_paginated.pages,
            'per_page': per_page,
            'total': users_paginated.total,
            'start': (page - 1) * per_page + 1,
            'end': min(page * per_page, users_paginated.total)
        }
    })

@app.route('/api/admin/users/<int:user_id>', methods=['GET'])
@login_required
@admin_required
def api_admin_user_details(user_id):
    """Get detailed user information"""
    user = User.query.get_or_404(user_id)
    
    # Calculate total orders and revenue dynamically
    total_orders = Order.query.filter_by(user_id=user.id).count()
    total_spent = db.session.query(db.func.sum(Order.total_amount)).filter(
        Order.user_id == user.id,
        Order.status.in_(['confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered'])
    ).scalar() or 0
    
    user_data = {
        'id': user.id,
        'username': user.username,
        'email': user.email,
        'phone': user.phone,
        'address': user.address,
        'city': user.city,
        'role': user.role,
        'is_active': user.is_active,
        'is_verified': user.is_verified,
        'created_at': user.created_at.isoformat(),
        'last_login': user.last_login.isoformat() if user.last_login else None,
        'total_orders': total_orders,
        'total_spent': float(total_spent),
        'email_notifications': user.email_notifications,
        'sms_notifications': user.sms_notifications,
        'marketing_emails': user.marketing_emails
    }
    
    return jsonify({'success': True, 'user': user_data})

@app.route('/api/admin/users/<int:user_id>', methods=['PUT'])
@login_required
@admin_required
def api_admin_update_user(user_id):
    """Update user information"""
    user = User.query.get_or_404(user_id)
    data = request.get_json()
    
    # Prevent super admins from being modified by regular admins
    if user.role == 'super_admin' and current_user.role != 'super_admin':
        return jsonify({'success': False, 'message': 'Cannot modify super admin'}), 403
    
    try:
        if 'username' in data:
            user.username = data['username']
        if 'phone' in data:
            user.phone = data['phone']
        if 'address' in data:
            user.address = data['address']
        if 'city' in data:
            user.city = data['city']
        if 'role' in data and current_user.role == 'super_admin':
            user.role = data['role']
        if 'is_active' in data:
            user.is_active = data['is_active']
        if 'is_verified' in data:
            user.is_verified = data['is_verified']
        
        db.session.commit()
        return jsonify({'success': True, 'message': 'User updated successfully'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': 'Failed to update user'}), 500

@app.route('/api/admin/users/<int:user_id>/toggle-status', methods=['POST'])
@login_required
@admin_required
def api_admin_toggle_user_status(user_id):
    """Toggle user active status"""
    user = User.query.get_or_404(user_id)
    
    # Prevent super admins from being deactivated by regular admins
    if user.role == 'super_admin' and current_user.role != 'super_admin':
        return jsonify({'success': False, 'message': 'Cannot modify super admin'}), 403
    
    try:
        user.is_active = not user.is_active
        db.session.commit()
        
        status = 'activated' if user.is_active else 'deactivated'
        return jsonify({'success': True, 'message': f'User {status} successfully'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': 'Failed to update user status'}), 500

@app.route('/api/admin/users/<int:user_id>', methods=['DELETE'])
@login_required
@admin_required
def api_admin_delete_user(user_id):
    """Delete user account"""
    user = User.query.get_or_404(user_id)
    
    # Prevent super admins from being deleted
    if user.role == 'super_admin':
        return jsonify({'success': False, 'message': 'Cannot delete super admin'}), 403
    
    # Prevent admins from deleting other admins unless super admin
    if user.role == 'admin' and current_user.role != 'super_admin':
        return jsonify({'success': False, 'message': 'Cannot delete admin user'}), 403
    
    try:
        db.session.delete(user)
        db.session.commit()
        return jsonify({'success': True, 'message': 'User deleted successfully'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': 'Failed to delete user'}), 500

@app.route('/api/admin/users/<int:user_id>/orders', methods=['GET'])
@login_required
@admin_required
def api_admin_user_orders(user_id):
    """Get orders for a specific user"""
    user = User.query.get_or_404(user_id)
    
    orders = Order.query.filter_by(user_id=user_id).order_by(Order.created_at.desc()).all()
    
    orders_data = []
    for order in orders:
        orders_data.append({
            'id': order.id,
            'order_number': order.order_number,
            'restaurant_name': order.restaurant.name if order.restaurant else 'Unknown Restaurant',
            'status': order.status,
            'total_amount': order.total_amount,
            'created_at': order.created_at.isoformat(),
            'items': [
                {
                    'name': item.menu_item.name if item.menu_item else 'Unknown Item',
                    'quantity': item.quantity,
                    'price': item.price
                } for item in order.order_items
            ]
        })
    
    return jsonify({
        'success': True,
        'user': {
            'id': user.id,
            'username': user.username,
            'email': user.email
        },
        'orders': orders_data
    })

# Contact API Endpoints
@app.route('/api/contact', methods=['POST'])
def api_contact():
    """API endpoint to submit contact form"""
    try:
        data = request.get_json()
        
        # Validate required fields
        if not data or not data.get('name') or not data.get('email') or not data.get('message'):
            return jsonify({'success': False, 'message': 'Name, email, and message are required'}), 400
        
        # Create contact message
        contact_message = ContactMessage(
            name=data['name'].strip(),
            email=data['email'].strip(),
            subject=data.get('subject', '').strip() or 'General Inquiry',
            message=data['message'].strip()
        )
        
        db.session.add(contact_message)
        db.session.commit()
        
        return jsonify({'success': True, 'message': 'Message sent successfully'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': 'Failed to send message'}), 500

@app.route('/api/admin/contact-messages')
@login_required
@admin_required
def api_admin_contact_messages():
    """API endpoint to get contact messages for admin dashboard"""
    try:
        page = request.args.get('page', 1, type=int)
        per_page = 10
        status_filter = request.args.get('status', '')
        
        # Build query
        query = ContactMessage.query
        
        if status_filter == 'unread':
            query = query.filter(ContactMessage.is_read == False)
        elif status_filter == 'read':
            query = query.filter(ContactMessage.is_read == True)
        elif status_filter == 'replied':
            query = query.filter(ContactMessage.is_replied == True)
        
        # Paginate
        messages_paginated = query.order_by(ContactMessage.created_at.desc()).paginate(
            page=page, per_page=per_page, error_out=False
        )
        
        messages_data = []
        for message in messages_paginated.items:
            messages_data.append(message.to_dict())
        
        # Get counts for statistics
        total_messages = ContactMessage.query.count()
        unread_messages = ContactMessage.query.filter_by(is_read=False).count()
        replied_messages = ContactMessage.query.filter_by(is_replied=True).count()
        
        return jsonify({
            'success': True,
            'messages': messages_data,
            'pagination': {
                'page': page,
                'pages': messages_paginated.pages,
                'per_page': per_page,
                'total': messages_paginated.total,
                'start': (page - 1) * per_page + 1,
                'end': min(page * per_page, messages_paginated.total)
            },
            'stats': {
                'total': total_messages,
                'unread': unread_messages,
                'replied': replied_messages
            }
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/admin/contact-messages/<int:message_id>/mark-read', methods=['POST'])
@login_required
@admin_required
def api_admin_mark_message_read(message_id):
    """API endpoint to mark a contact message as read"""
    try:
        message = ContactMessage.query.get_or_404(message_id)
        message.mark_as_read(current_user.id)
        
        return jsonify({'success': True, 'message': 'Message marked as read'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/admin/contact-messages/<int:message_id>/mark-unread', methods=['POST'])
@login_required
@admin_required
def api_admin_mark_message_unread(message_id):
    """API endpoint to mark a contact message as unread"""
    try:
        message = ContactMessage.query.get_or_404(message_id)
        message.is_read = False
        message.read_by_admin_id = None
        message.read_at = None
        db.session.commit()
        
        return jsonify({'success': True, 'message': 'Message marked as unread'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/admin/contact-messages/mark-all-read', methods=['POST'])
@login_required
@admin_required
def api_admin_mark_all_messages_read():
    """API endpoint to mark all contact messages as read"""
    try:
        unread_messages = ContactMessage.query.filter_by(is_read=False).all()
        count = 0
        
        for message in unread_messages:
            message.mark_as_read(current_user.id)
            count += 1
        
        db.session.commit()
        
        return jsonify({
            'success': True, 
            'message': f'{count} messages marked as read'
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/admin/contact-messages/<int:message_id>/add-notes', methods=['POST'])
@login_required
@admin_required
def api_admin_add_message_notes(message_id):
    """API endpoint to add admin notes to a contact message"""
    try:
        data = request.get_json()
        notes = data.get('notes', '').strip()
        
        message = ContactMessage.query.get_or_404(message_id)
        message.admin_notes = notes
        
        # Also mark as replied if notes are added
        if notes:
            message.is_replied = True
        
        db.session.commit()
        
        return jsonify({'success': True, 'message': 'Notes updated successfully'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/admin/contact-messages/<int:message_id>', methods=['GET'])
@login_required
@admin_required
def api_admin_get_message(message_id):
    """API endpoint to get a specific contact message"""
    try:
        message = ContactMessage.query.get_or_404(message_id)
        return jsonify({'success': True, 'message': message.to_dict()})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/admin/contact-messages/<int:message_id>', methods=['DELETE'])
@login_required
@admin_required
def api_admin_delete_message(message_id):
    """API endpoint to delete a contact message"""
    try:
        message = ContactMessage.query.get_or_404(message_id)
        db.session.delete(message)
        db.session.commit()
        
        return jsonify({'success': True, 'message': 'Message deleted successfully'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

# Session Management API Endpoints
@app.route('/api/auth/status')
def api_auth_status():
    """Check user authentication status"""
    try:
        if current_user.is_authenticated:
            return jsonify({
                'authenticated': True,
                'user': {
                    'id': current_user.id,
                    'username': current_user.username,
                    'email': current_user.email
                }
            })
        else:
            return jsonify({'authenticated': False})
    except Exception as e:
        return jsonify({'authenticated': False, 'error': str(e)})

@app.route('/api/auth/login', methods=['POST'])
def api_login():
    """API endpoint for user login"""
    try:
        data = request.get_json()
        email = data.get('email')
        password = data.get('password')
        
        if not email or not password:
            return jsonify({'success': False, 'message': 'Email and password required'}), 400
        
        user = User.query.filter_by(email=email).first()
        if user and user.check_password(password):
            login_user(user)
            
            # Create session record
            session_token = UserSession.generate_token()
            user_session = UserSession(
                user_id=user.id,
                session_token=session_token,
                expires_at=datetime.now(timezone.utc) + timedelta(days=30),
                user_agent=request.headers.get('User-Agent', ''),
                ip_address=request.remote_addr
            )
            db.session.add(user_session)
            
            # Update last login
            user.last_login = datetime.now(timezone.utc)
            db.session.commit()
            
            return jsonify({
                'success': True,
                'message': 'Login successful',
                'user': {
                    'id': user.id,
                    'username': user.username,
                    'email': user.email
                },
                'session_token': session_token
            })
        else:
            return jsonify({'success': False, 'message': 'Invalid email or password'}), 401
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/auth/logout', methods=['POST'])
@login_required
def api_logout():
    """API endpoint for user logout"""
    try:
        # Stop all order simulations for this user
        order_service.stop_user_simulations(current_user.id)
        
        # Deactivate all user sessions
        UserSession.query.filter_by(user_id=current_user.id, is_active=True).update({'is_active': False})
        db.session.commit()
        
        logout_user()
        return jsonify({'success': True, 'message': 'Logout successful'})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/orders/status-history', methods=['GET'])
@login_required
def api_order_status_history():
    """Get order status history for current user"""
    try:
        # Check and force deliver overdue orders before returning data
        order_service.check_and_force_deliver_overdue_orders(current_user.id)
        
        # Resume simulations for undelivered orders less than 10 minutes old
        order_service.resume_undelivered_simulations(current_user.id)
        
        orders = Order.query.filter_by(user_id=current_user.id).order_by(Order.created_at.desc()).all()
        
        orders_data = []
        for order in orders:
            try:
                # Get status history
                status_history = OrderStatus.query.filter_by(order_id=order.id).order_by(OrderStatus.timestamp.asc()).all()
                
                orders_data.append({
                    'id': order.id,
                    'orderNumber': order.order_number,
                    'status': order.status,
                    'createdAt': order.created_at.isoformat() if order.created_at else None,
                    'estimatedDelivery': (order.created_at + timedelta(minutes=10)).isoformat() if order.created_at else None,
                    'restaurant': {
                        'id': order.restaurant_id,
                        'name': order.restaurant.name if order.restaurant else 'Unknown Restaurant'
                    },
                    'items': [{
                        'id': item.menu_item_id,
                        'name': item.menu_item.name if item.menu_item else 'Unknown Item',
                        'price': item.price,
                        'quantity': item.quantity,
                        'image': item.menu_item.image_url if item.menu_item else None
                    } for item in order.order_items],
                    'pricing': {
                        'subtotal': order.total_amount - order.delivery_fee,
                        'deliveryFee': order.delivery_fee,
                        'total': order.total_amount
                    },
                    'delivery': {
                        'address': order.delivery_address,
                        'phone': order.phone,
                        'instructions': order.notes or ''
                    },
                    'tracking': {
                        'statusHistory': [{
                            'status': status.status,
                            'timestamp': status.timestamp.isoformat() if status.timestamp else None,
                            'message': status.message
                        } for status in status_history]
                    }
                })
            except Exception as e:
                print(f"Error processing order {order.id}: {str(e)}")
                continue
        
        return jsonify({'success': True, 'orders': orders_data})
    except Exception as e:
        print(f"Error in api_order_status_history: {str(e)}")
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/orders/<int:order_id>', methods=['GET'])
@login_required
def api_get_order(order_id):
    """Get a specific order by ID"""
    try:
        # Check and force deliver overdue orders before returning data
        order_service.check_and_force_deliver_overdue_orders(current_user.id)
        
        order = Order.query.filter_by(id=order_id, user_id=current_user.id).first()
        
        if not order:
            return jsonify({'success': False, 'message': 'Order not found'}), 404
        
        # Get status history
        status_history = OrderStatus.query.filter_by(order_id=order.id).order_by(OrderStatus.timestamp.asc()).all()
        
        order_data = {
            'id': order.id,
            'orderNumber': order.order_number,
            'status': order.status,
            'createdAt': order.created_at.isoformat() if order.created_at else None,
            'estimatedDelivery': (order.created_at + timedelta(minutes=10)).isoformat() if order.created_at else None,
            'restaurant': {
                'id': order.restaurant_id,
                'name': order.restaurant.name
            },
            'items': [{
                'id': item.menu_item_id,
                'name': item.menu_item.name,
                'price': item.price,
                'quantity': item.quantity,
                'image': item.menu_item.image_url
            } for item in order.order_items],
            'pricing': {
                'subtotal': order.total_amount - order.delivery_fee,
                'deliveryFee': order.delivery_fee,
                'total': order.total_amount
            },
            'delivery': {
                'address': order.delivery_address,
                'phone': order.phone,
                'instructions': order.notes or ''
            },
            'tracking': {
                'statusHistory': [{
                    'status': status.status,
                    'timestamp': status.timestamp.isoformat() if status.timestamp else None,
                    'message': status.message
                } for status in status_history]
            }
        }
        
        return jsonify({'success': True, 'order': order_data})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/orders/<int:order_id>/status', methods=['POST'])
@login_required
def api_update_order_status(order_id):
    """Update order status (for simulation purposes)"""
    try:
        data = request.get_json()
        new_status = data.get('status')
        message = data.get('message', '')
        
        # Verify order belongs to current user
        order = Order.query.filter_by(id=order_id, user_id=current_user.id).first()
        if not order:
            return jsonify({'success': False, 'message': 'Order not found'}), 404
        
        # Update order status
        order.status = new_status
        
        # Add status history entry
        status_entry = OrderStatus(
            order_id=order_id,
            status=new_status,
            message=message
        )
        db.session.add(status_entry)
        db.session.commit()
        
        return jsonify({'success': True, 'message': 'Status updated successfully'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/orders', methods=['POST'])
@login_required
def api_create_order():
    """API endpoint to create a new order"""
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['restaurant_id', 'items', 'total_amount', 'delivery_address', 'phone']
        for field in required_fields:
            if field not in data:
                return jsonify({'success': False, 'message': f'Missing required field: {field}'}), 400
        
        # Generate order number
        import random
        import string
        order_number = 'GG' + ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
        
        # Create order
        order = Order(
            order_number=order_number,
            user_id=current_user.id,
            restaurant_id=data['restaurant_id'],
            status='pending',
            total_amount=data['total_amount'],
            delivery_fee=data.get('delivery_fee', 60.0),
            delivery_address=data['delivery_address'],
            phone=data['phone'],
            notes=data.get('notes', '')
        )
        
        db.session.add(order)
        db.session.flush()  # Get the order ID
        
        # Add order items
        for item_data in data['items']:
            order_item = OrderItem(
                order_id=order.id,
                menu_item_id=item_data['id'],
                quantity=item_data['quantity'],
                price=item_data['price']
            )
            db.session.add(order_item)
        
        # Add initial status
        initial_status = OrderStatus(
            order_id=order.id,
            status='pending',
            message='Order placed successfully'
        )
        db.session.add(initial_status)
        
        db.session.commit()
        
        # Start background simulation for this order
        order_service.start_order_simulation(order.id, current_user.id)
        
        return jsonify({
            'success': True,
            'message': 'Order created successfully',
            'order': {
                'id': order.id,
                'order_number': order.order_number,
                'status': order.status,
                'total_amount': order.total_amount,
                'created_at': order.created_at.isoformat(),
                'estimated_delivery': (order.created_at + timedelta(minutes=10)).isoformat()
            }
        })
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

# Additional Order Management API Endpoints

@app.route('/api/orders/<int:order_id>/cancel', methods=['POST'])
@login_required
def api_cancel_order_new(order_id):
    """API endpoint to cancel an order (stops simulation)"""
    order = Order.query.filter_by(id=order_id, user_id=current_user.id).first_or_404()
    
    # Only allow cancellation if order is in pending or confirmed status
    if order.status not in ['pending', 'confirmed']:
        return jsonify({'success': False, 'message': 'Order cannot be cancelled at this stage'}), 400
    
    try:
        # Stop the order simulation
        order_service.stop_order_simulation(order_id)
        
        # Update order status
        order.status = 'cancelled'
        
        # Add cancellation to status history
        cancel_status = OrderStatus(
            order_id=order_id,
            status='cancelled',
            message='Order cancelled by customer'
        )
        db.session.add(cancel_status)
        db.session.commit()
        
        return jsonify({'success': True, 'message': 'Order cancelled successfully'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': 'Failed to cancel order'}), 500

@app.route('/api/admin/orders/force-deliver-overdue', methods=['POST'])
@login_required
@admin_required
def api_admin_force_deliver_overdue():
    """Admin endpoint to force deliver all overdue orders"""
    try:
        delivered_count = order_service.check_and_force_deliver_overdue_orders()
        return jsonify({
            'success': True, 
            'message': f'Force delivered {delivered_count} overdue orders'
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/admin/orders/active-simulations', methods=['GET'])
@login_required
@admin_required
def api_admin_active_simulations():
    """Admin endpoint to get active order simulations"""
    try:
        active_simulations = order_service.get_active_simulations()
        return jsonify({
            'success': True, 
            'active_simulations': active_simulations,
            'count': len(active_simulations)
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/orders/check-overdue', methods=['POST'])
@login_required
def api_check_overdue_orders():
    """API endpoint to manually check and force deliver overdue orders for current user"""
    try:
        delivered_count = order_service.check_and_force_deliver_overdue_orders(current_user.id)
        return jsonify({
            'success': True, 
            'message': f'Checked orders, {delivered_count} orders were force delivered',
            'delivered_count': delivered_count
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

# Debugging endpoint
@app.route('/api/debug/simulations')
@login_required
def debug_simulations():
    """Debug endpoint to check active simulations"""
    if not current_user.is_admin():
        return jsonify({'error': 'Admin access required'}), 403
    
    simulations = order_service.get_active_simulations()
    return jsonify({
        'active_simulations': simulations,
        'count': len(simulations)
    })

@app.route('/api/debug/start-simulation/<int:order_id>')
@login_required
def debug_start_simulation(order_id):
    """Debug endpoint to manually start simulation"""
    try:
        order = Order.query.filter_by(id=order_id, user_id=current_user.id).first()
        if not order:
            return jsonify({'error': 'Order not found'}), 404
        
        # Start simulation
        order_service.start_order_simulation(order_id, current_user.id)
        
        return jsonify({
            'success': True,
            'message': f'Started simulation for order {order_id}',
            'order_status': order.status
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Startup cleanup and initialization
# ...existing code...

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
