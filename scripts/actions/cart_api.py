from flask import Blueprint, request, jsonify, session
from flask_login import current_user
from .models import db, Cart, SavedCart, MenuItem
from datetime import datetime
import json

cart_bp = Blueprint('cart_api', __name__)

def check_auth():
    """Check if user is authenticated and return appropriate response"""
    if not current_user.is_authenticated:
        return jsonify({
            'success': False,
            'message': 'Authentication required',
            'error': 'AUTHENTICATION_REQUIRED'
        }), 401
    return None

@cart_bp.route('/api/cart/save', methods=['POST'])
def save_cart():
    """Save user's cart to database"""
    # Check authentication first
    auth_error = check_auth()
    if auth_error:
        return auth_error
        
    try:
        data = request.get_json()
        cart_items = data.get('cart_items', [])
        
        # Clear existing cart items for user
        Cart.query.filter_by(user_id=current_user.id).delete()
        
        # Add new cart items
        for item_data in cart_items:
            cart_item = Cart(
                user_id=current_user.id,
                menu_item_id=item_data.get('id'),
                quantity=item_data.get('quantity', 1),
                restaurant_id=item_data.get('restaurantId'),
                restaurant_name=item_data.get('restaurantName'),
                item_name=item_data.get('name'),
                item_price=item_data.get('price'),
                item_image=item_data.get('image')
            )
            db.session.add(cart_item)
        
        db.session.commit()
        return jsonify({'success': True, 'message': 'Cart saved successfully'})
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@cart_bp.route('/api/cart/load', methods=['GET'])
def load_cart():
    """Load user's cart from database"""
    # Check authentication first
    auth_error = check_auth()
    if auth_error:
        return auth_error
        
    try:
        cart_items = Cart.query.filter_by(user_id=current_user.id).all()
        
        cart_data = []
        for item in cart_items:
            cart_data.append({
                'id': item.menu_item_id,
                'name': item.item_name,
                'price': item.item_price,
                'quantity': item.quantity,
                'image': item.item_image,
                'restaurantId': item.restaurant_id,
                'restaurantName': item.restaurant_name
            })
        
        return jsonify({'success': True, 'cart_items': cart_data})
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@cart_bp.route('/api/cart/clear', methods=['POST'])
def clear_cart():
    """Clear user's cart"""
    # Check authentication first
    auth_error = check_auth()
    if auth_error:
        return auth_error
        
    try:
        Cart.query.filter_by(user_id=current_user.id).delete()
        db.session.commit()
        return jsonify({'success': True, 'message': 'Cart cleared successfully'})
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@cart_bp.route('/api/cart/saved', methods=['GET'])
def load_saved_carts():
    """Load user's saved carts from database"""
    # Check authentication first
    auth_error = check_auth()
    if auth_error:
        return auth_error
        
    try:
        saved_carts = SavedCart.query.filter_by(user_id=current_user.id).all()
        
        saved_carts_data = {}
        for saved_cart in saved_carts:
            saved_carts_data[str(saved_cart.restaurant_id)] = {
                'restaurantId': saved_cart.restaurant_id,
                'restaurantName': saved_cart.restaurant_name,
                'items': saved_cart.get_cart_items(),
                'savedAt': saved_cart.saved_at.isoformat(),
                'total': saved_cart.total_amount
            }
        
        return jsonify({'success': True, 'saved_carts': saved_carts_data})
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@cart_bp.route('/api/cart/save-draft', methods=['POST'])
def save_cart_draft():
    """Save a cart as draft for later use"""
    # Check authentication first
    auth_error = check_auth()
    if auth_error:
        return auth_error
        
    try:
        data = request.get_json()
        restaurant_id = data.get('restaurant_id')
        cart_data = data.get('cart_data')
        
        # Check if saved cart already exists for this restaurant
        existing_saved_cart = SavedCart.query.filter_by(
            user_id=current_user.id, 
            restaurant_id=restaurant_id
        ).first()
        
        if existing_saved_cart:
            # Update existing saved cart
            existing_saved_cart.set_cart_items(cart_data['items'])
            existing_saved_cart.total_amount = cart_data['total']
            existing_saved_cart.saved_at = datetime.utcnow()
        else:
            # Create new saved cart
            saved_cart = SavedCart(
                user_id=current_user.id,
                restaurant_id=restaurant_id,
                restaurant_name=cart_data['restaurantName'],
                total_amount=cart_data['total']
            )
            saved_cart.set_cart_items(cart_data['items'])
            db.session.add(saved_cart)
        
        db.session.commit()
        return jsonify({'success': True, 'message': 'Cart draft saved successfully'})
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@cart_bp.route('/api/cart/track-order', methods=['POST'])
def track_order():
    """Track order functionality - redirects to order tracking"""
    # Check authentication first
    auth_error = check_auth()
    if auth_error:
        return auth_error
        
    try:
        data = request.get_json()
        order_number = data.get('order_number')
        
        if not order_number:
            return jsonify({
                'success': False, 
                'message': 'Order number is required'
            }), 400
        
        # Import here to avoid circular imports
        from models import Order
        
        # Find the order by order number and user
        order = Order.query.filter_by(
            order_number=order_number,
            user_id=current_user.id
        ).first()
        
        if not order:
            return jsonify({
                'success': False,
                'message': 'Order not found'
            }), 404
        
        return jsonify({
            'success': True,
            'message': 'Order found',
            'order': {
                'id': order.id,
                'order_number': order.order_number,
                'status': order.status,
                'created_at': order.created_at.isoformat()
            },
            'redirect_url': f'/orders?order_id={order.id}'
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@cart_bp.route('/api/cart/checkout', methods=['POST'])
def checkout():
    """Process cart checkout and create order"""
    # Check authentication first
    auth_error = check_auth()
    if auth_error:
        return auth_error
        
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['delivery_address', 'phone']
        for field in required_fields:
            if field not in data:
                return jsonify({
                    'success': False, 
                    'message': f'Missing required field: {field}'
                }), 400
        
        # Get cart items for the user
        cart_items = Cart.query.filter_by(user_id=current_user.id).all()
        
        if not cart_items:
            return jsonify({
                'success': False,
                'message': 'Cart is empty'
            }), 400
        
        # Import here to avoid circular imports
        from models import Order, OrderItem, OrderStatus
        import random
        import string
        
        # Calculate total amount
        total_amount = sum(item.item_price * item.quantity for item in cart_items)
        delivery_fee = data.get('delivery_fee', 60.0)
        total_with_delivery = total_amount + delivery_fee
        
        # Generate order number
        order_number = 'GG' + ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
        
        # Get restaurant ID from first cart item (assuming all items are from same restaurant)
        restaurant_id = cart_items[0].restaurant_id
        
        # Create order
        order = Order(
            order_number=order_number,
            user_id=current_user.id,
            restaurant_id=restaurant_id,
            status='pending',
            total_amount=total_with_delivery,
            delivery_fee=delivery_fee,
            delivery_address=data['delivery_address'],
            phone=data['phone'],
            notes=data.get('notes', '')
        )
        
        db.session.add(order)
        db.session.flush()  # Get the order ID
        
        # Add order items
        for cart_item in cart_items:
            order_item = OrderItem(
                order_id=order.id,
                menu_item_id=cart_item.menu_item_id,
                quantity=cart_item.quantity,
                price=cart_item.item_price
            )
            db.session.add(order_item)
        
        # Add initial status
        initial_status = OrderStatus(
            order_id=order.id,
            status='pending',
            message='Order placed successfully'
        )
        db.session.add(initial_status)
        
        # Clear the cart after creating order
        Cart.query.filter_by(user_id=current_user.id).delete()
        
        db.session.commit()
        
        # Start order simulation
        from order_service import order_service
        order_service.start_order_simulation(order.id, current_user.id)
        
        return jsonify({
            'success': True,
            'message': 'Order placed successfully',
            'order': {
                'id': order.id,
                'order_number': order.order_number,
                'status': order.status,
                'total_amount': order.total_amount,
                'created_at': order.created_at.isoformat()
            }
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500
