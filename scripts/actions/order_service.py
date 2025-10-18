"""
Order Service - Backend order status simulation and management
"""

import threading
import time
from datetime import datetime, timedelta, timezone
from .models import db, Order, OrderStatus, User
from flask import current_app
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class OrderService:
    """Service class to handle order status simulation and management"""
    
    def __init__(self, app=None):
        self.app = app
        self.simulation_threads = {}  # Track active simulation threads
        self.shutdown_event = threading.Event()
        
    def init_app(self, app):
        """Initialize with Flask app"""
        self.app = app
        
    def start_order_simulation(self, order_id, user_id):
        """Start background simulation for a specific order"""
        thread_key = f"order_{order_id}"
        
        # Stop existing simulation if running
        if thread_key in self.simulation_threads:
            self.stop_order_simulation(order_id)
        
        # Create and start new simulation thread
        simulation_thread = threading.Thread(
            target=self._simulate_order_progress,
            args=(order_id, user_id),
            daemon=True
        )
        simulation_thread.start()
        self.simulation_threads[thread_key] = {
            'thread': simulation_thread,
            'user_id': user_id,
            'order_id': order_id,
            'started_at': datetime.now(timezone.utc),
            'should_stop': False
        }
        
        logger.info(f"Started order simulation for order {order_id}, thread: {simulation_thread.name}")
        logger.info(f"Active simulations: {list(self.simulation_threads.keys())}")
        
    def stop_order_simulation(self, order_id):
        """Stop simulation for a specific order"""
        thread_key = f"order_{order_id}"
        
        if thread_key in self.simulation_threads:
            # Mark the thread for stopping (we'll check this in the simulation loop)
            self.simulation_threads[thread_key]['should_stop'] = True
            logger.info(f"Marked order simulation {order_id} for stopping")
            # Don't delete immediately - let the thread clean itself up
            
    def stop_user_simulations(self, user_id):
        """Stop all simulations for a specific user (when they log out)"""
        threads_to_stop = []
        
        for thread_key, thread_info in self.simulation_threads.items():
            if thread_info['user_id'] == user_id:
                threads_to_stop.append(thread_key)
        
        for thread_key in threads_to_stop:
            order_id = self.simulation_threads[thread_key]['order_id']
            self.stop_order_simulation(order_id)
            
        logger.info(f"Stopped all order simulations for user {user_id}")
        
    def _simulate_order_progress(self, order_id, user_id):
        """Background thread function to simulate order progress"""
        thread_key = f"order_{order_id}"
        logger.info(f"Starting simulation for order {order_id}, user {user_id}")
        
        try:
            with self.app.app_context():
                import random
                
                # Get current order status
                order = Order.query.get(order_id)
                if not order:
                    logger.error(f"Order {order_id} not found")
                    return
                
                current_status = order.status
                logger.info(f"Order {order_id}: Current status is {current_status}")
                
                # Order status progression with randomized timings (in seconds)
                status_progression = [
                    {'status': 'confirmed', 'delay': 10, 'message': 'Order confirmed by restaurant'},
                    {'status': 'preparing', 'delay': 30, 'message': 'Kitchen is preparing your order'},
                    {'status': 'ready', 'delay': random.randint(30, 90), 'message': 'Order is ready for pickup'},
                    {'status': 'out_for_delivery', 'delay': random.randint(30, 60), 'message': 'Delivery person is on the way'},
                    {'status': 'delivered', 'delay': random.randint(90, 180), 'message': 'Order delivered successfully'}
                ]
                
                # Find the starting index based on current status
                start_index = 0
                for i, stage in enumerate(status_progression):
                    if stage['status'] == current_status:
                        start_index = i + 1  # Start from the next stage
                        break
                
                # If order is already delivered or cancelled, stop
                if current_status in ['delivered', 'cancelled']:
                    logger.info(f"Order {order_id}: Already finished ({current_status}), stopping simulation")
                    return
                
                # Start simulation from the appropriate stage
                for stage_index in range(start_index, len(status_progression)):
                    stage = status_progression[stage_index]
                    logger.info(f"Order {order_id}: Processing stage {stage_index + 1}/{len(status_progression)} - {stage['status']}")
                    
                    # Check if simulation should stop
                    if thread_key not in self.simulation_threads:
                        logger.info(f"Order {order_id}: Thread key not found, stopping simulation")
                        break
                    
                    if self.simulation_threads[thread_key].get('should_stop', False):
                        logger.info(f"Order {order_id}: Stop flag set, stopping simulation")
                        break
                    
                    # Check if user is still logged in
                    user = User.query.get(user_id)
                    if not user:
                        logger.info(f"Order {order_id}: User {user_id} not found, stopping simulation")
                        break
                    
                    # Wait for the specified delay
                    logger.info(f"Order {order_id}: Waiting {stage['delay']} seconds for {stage['status']}")
                    time.sleep(stage['delay'])
                    
                    # Check again if simulation should stop after delay
                    if thread_key not in self.simulation_threads:
                        logger.info(f"Order {order_id}: Thread key not found after delay, stopping simulation")
                        break
                    
                    if self.simulation_threads[thread_key].get('should_stop', False):
                        logger.info(f"Order {order_id}: Stop flag set after delay, stopping simulation")
                        break
                    
                    # Update order status
                    order = Order.query.get(order_id)
                    if not order or order.status in ['delivered', 'cancelled']:
                        logger.info(f"Order {order_id}: Order not found or already finished, stopping simulation")
                        break
                    
                    # Update order status
                    old_status = order.status
                    order.status = stage['status']
                    
                    # Add status history
                    status_entry = OrderStatus(
                        order_id=order_id,
                        status=stage['status'],
                        message=stage['message']
                    )
                    db.session.add(status_entry)
                    db.session.commit()
                    
                    logger.info(f"Order {order_id} updated from {old_status} to {stage['status']}")
                    
                    # If delivered, stop simulation
                    if stage['status'] == 'delivered':
                        logger.info(f"Order {order_id}: Delivered, stopping simulation")
                        break
                
                # Clean up thread reference
                if thread_key in self.simulation_threads:
                    del self.simulation_threads[thread_key]
                    logger.info(f"Order {order_id}: Simulation completed, cleaned up thread")
                    
        except Exception as e:
            logger.error(f"Error in order simulation for order {order_id}: {str(e)}")
            # Clean up thread reference on error
            if thread_key in self.simulation_threads:
                del self.simulation_threads[thread_key]
    
    def resume_undelivered_simulations(self, user_id):
        """Resume simulations for undelivered orders less than 10 minutes old"""
        try:
            with self.app.app_context():
                # Calculate cutoff time (10 minutes ago)
                cutoff_time = datetime.now(timezone.utc) - timedelta(minutes=10)
                
                # Get all unfinished orders for the user that are less than 10 minutes old
                query = Order.query.filter(
                    Order.user_id == user_id,
                    Order.status.in_(['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery'])
                )
                
                all_orders = query.all()
                
                # Filter orders to only those less than 10 minutes old
                resume_orders = []
                for order in all_orders:
                    order_created_at = order.created_at
                    if order_created_at.tzinfo is None:
                        # If created_at is naive, treat it as UTC
                        order_created_at = order_created_at.replace(tzinfo=timezone.utc)
                    
                    if order_created_at > cutoff_time:
                        # Check if simulation is not already running
                        thread_key = f"order_{order.id}"
                        if thread_key not in self.simulation_threads:
                            resume_orders.append(order)
                
                # Resume simulations for these orders
                for order in resume_orders:
                    logger.info(f"Resuming simulation for order {order.id} (status: {order.status})")
                    self.start_order_simulation(order.id, order.user_id)
                
                if resume_orders:
                    logger.info(f"Resumed simulations for {len(resume_orders)} orders")
                    
                return len(resume_orders)
                
        except Exception as e:
            logger.error(f"Error resuming undelivered simulations: {str(e)}")
            return 0

    def check_and_force_deliver_overdue_orders(self, user_id=None):
        """Check for orders that should be delivered after 10 minutes and force deliver them"""
        try:
            with self.app.app_context():
                # Calculate cutoff time (10 minutes ago) - increased to give simulation more time
                cutoff_time = datetime.now(timezone.utc) - timedelta(minutes=10)
                
                # Build query for overdue orders - need to handle timezone comparison
                overdue_orders = []
                
                # Get all unfinished orders
                query = Order.query.filter(
                    Order.status.in_(['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery'])
                )
                
                # If user_id is specified, filter by user
                if user_id:
                    query = query.filter(Order.user_id == user_id)
                
                all_orders = query.all()
                
                # Filter orders manually to handle timezone issues
                for order in all_orders:
                    order_created_at = order.created_at
                    if order_created_at.tzinfo is None:
                        # If created_at is naive, treat it as UTC
                        order_created_at = order_created_at.replace(tzinfo=timezone.utc)
                    
                    if order_created_at <= cutoff_time:
                        overdue_orders.append(order)
                
                for order in overdue_orders:
                    # Stop any active simulation for this order
                    self.stop_order_simulation(order.id)
                    
                    # Force deliver the order
                    order.status = 'delivered'
                    
                    # Add status history with exact 10-minute delivery time
                    # Handle timezone-aware/naive datetime comparison
                    if order.created_at.tzinfo is None:
                        # If created_at is naive, treat it as UTC
                        delivery_time = order.created_at.replace(tzinfo=timezone.utc) + timedelta(minutes=10)
                    else:
                        delivery_time = order.created_at + timedelta(minutes=10)
                    
                    status_entry = OrderStatus(
                        order_id=order.id,
                        status='delivered',
                        message='Order delivered (auto-completed after 10 minutes)',
                        timestamp=delivery_time
                    )
                    db.session.add(status_entry)
                    
                    logger.info(f"Force delivered overdue order {order.id} (placed at {order.created_at})")
                
                if overdue_orders:
                    db.session.commit()
                    logger.info(f"Force delivered {len(overdue_orders)} overdue orders")
                    
                return len(overdue_orders)
                
        except Exception as e:
            logger.error(f"Error checking overdue orders: {str(e)}")
            return 0
    
    def get_active_simulations(self):
        """Get list of currently active simulations"""
        return list(self.simulation_threads.keys())
    
    def cleanup_completed_simulations(self):
        """Clean up completed simulation threads"""
        completed_threads = []
        
        for thread_key, thread_info in self.simulation_threads.items():
            if not thread_info['thread'].is_alive():
                completed_threads.append(thread_key)
        
        for thread_key in completed_threads:
            del self.simulation_threads[thread_key]
            
        if completed_threads:
            logger.info(f"Cleaned up {len(completed_threads)} completed simulation threads")

# Global instance
order_service = OrderService()
