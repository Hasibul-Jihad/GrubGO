#!/usr/bin/env python3
"""
Simple test script to verify cart functionality
"""
import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app import app, db
from scripts.actions.models import User, Cart
from flask import json

def test_cart_functionality():
    """Test the cart API endpoints"""
    with app.test_client() as client:
        with app.app_context():
            # Create a test user
            print("Creating test user...")
            
            # Clean up any existing test data
            existing_user = User.query.filter_by(username='testuser').first()
            if existing_user:
                Cart.query.filter_by(user_id=existing_user.id).delete()
                db.session.delete(existing_user)
                db.session.commit()
            
            # Create new test user
            test_user = User(
                username='testuser',
                email='test@example.com',
                password='testpass123'
            )
            db.session.add(test_user)
            db.session.commit()
            print(f"Created test user with ID: {test_user.id}")
            
            # Test the cart add endpoint
            print("\n--- Testing /api/cart/add endpoint ---")
            
            # First, we need to simulate a logged-in user
            with client.session_transaction() as sess:
                sess['_user_id'] = str(test_user.id)
                sess['_fresh'] = True
            
            # Test adding an item to cart
            cart_data = {
                'item_id': 'test-item-1',
                'name': 'Test Pizza',
                'price': 599.99,
                'quantity': 1,
                'restaurant_id': 1,
                'restaurant_name': 'Test Restaurant'
            }
            
            response = client.post('/api/cart/add', 
                                 data=json.dumps(cart_data),
                                 content_type='application/json')
            
            print(f"Response status: {response.status_code}")
            print(f"Response data: {response.get_json()}")
            
            if response.status_code == 200:
                print("✅ Cart add endpoint working!")
                
                # Verify data was saved to database
                cart_items = Cart.query.filter_by(user_id=test_user.id).all()
                print(f"Cart items in database: {len(cart_items)}")
                
                if cart_items:
                    item = cart_items[0]
                    print(f"  - Item: {item.item_name}, Price: {item.item_price}, Quantity: {item.quantity}")
                    print("✅ Database persistence working!")
                else:
                    print("❌ No items found in database")
            else:
                print("❌ Cart add endpoint failed!")
                
            # Test loading cart
            print("\n--- Testing /api/cart/load endpoint ---")
            response = client.get('/api/cart/load')
            print(f"Response status: {response.status_code}")
            print(f"Response data: {response.get_json()}")
            
            if response.status_code == 200:
                print("✅ Cart load endpoint working!")
            else:
                print("❌ Cart load endpoint failed!")
                
            # Clean up
            Cart.query.filter_by(user_id=test_user.id).delete()
            db.session.delete(test_user)
            db.session.commit()
            print("\n✅ Test completed and cleaned up!")

if __name__ == '__main__':
    test_cart_functionality()
