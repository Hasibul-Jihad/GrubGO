#!/usr/bin/env python3
"""
Database Migration Script for GrubGO User Management System
Adds new fields to User model and creates UserAddress table
"""

import sys
import os
from datetime import datetime

# Add the parent directory to the Python path so we can import from the main app
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from app import app, db
from scripts.actions.models import User, UserAddress
from sqlalchemy import text

def migrate_database():
    """Migrate the database to add new user management fields"""
    
    with app.app_context():
        print("Starting database migration...")
        
        try:
            # Check if new columns exist, if not add them
            
            # Check and add new User columns
            user_columns_to_add = [
                ('last_login', 'DATETIME'),
                ('role', 'VARCHAR(20) DEFAULT "customer"'),
                ('is_active', 'BOOLEAN DEFAULT 1'),
                ('is_verified', 'BOOLEAN DEFAULT 0'),
                ('email_notifications', 'BOOLEAN DEFAULT 1'),
                ('sms_notifications', 'BOOLEAN DEFAULT 1'),
                ('marketing_emails', 'BOOLEAN DEFAULT 0'),
                ('total_orders', 'INTEGER DEFAULT 0'),
                ('total_spent', 'FLOAT DEFAULT 0.0')
            ]
            
            for column_name, column_def in user_columns_to_add:
                try:
                    # Try to add the column
                    db.session.execute(text(f'ALTER TABLE user ADD COLUMN {column_name} {column_def}'))
                    print(f"✓ Added column '{column_name}' to User table")
                except Exception as e:
                    if "duplicate column name" in str(e).lower() or "already exists" in str(e).lower():
                        print(f"• Column '{column_name}' already exists in User table")
                    else:
                        print(f"✗ Error adding column '{column_name}': {e}")
            
            # Create UserAddress table if it doesn't exist
            try:
                db.create_all()
                print("✓ Created UserAddress table (if not exists)")
            except Exception as e:
                print(f"✗ Error creating UserAddress table: {e}")
            
            # Update existing users with default values
            try:
                # Update role for existing users using raw SQL
                db.session.execute(text('UPDATE user SET role = "customer" WHERE role IS NULL'))
                
                # Update is_active for existing users
                db.session.execute(text('UPDATE user SET is_active = 1 WHERE is_active IS NULL'))
                
                # Update other boolean fields
                db.session.execute(text('UPDATE user SET is_verified = 0 WHERE is_verified IS NULL'))
                db.session.execute(text('UPDATE user SET email_notifications = 1 WHERE email_notifications IS NULL'))
                db.session.execute(text('UPDATE user SET sms_notifications = 1 WHERE sms_notifications IS NULL'))
                db.session.execute(text('UPDATE user SET marketing_emails = 0 WHERE marketing_emails IS NULL'))
                
                # Update stats fields
                db.session.execute(text('UPDATE user SET total_orders = 0 WHERE total_orders IS NULL'))
                db.session.execute(text('UPDATE user SET total_spent = 0.0 WHERE total_spent IS NULL'))
                
                db.session.commit()
                print("✓ Updated existing users with default values")
                
            except Exception as e:
                db.session.rollback()
                print(f"✗ Error updating existing users: {e}")
            
            # Create a default admin user if no admin exists
            try:
                # Check if admin exists using raw SQL
                result = db.session.execute(text('SELECT COUNT(*) FROM user WHERE role IN ("admin", "super_admin")'))
                admin_count = result.scalar()
                
                if admin_count == 0:
                    # Import werkzeug here to avoid import issues
                    from werkzeug.security import generate_password_hash
                    
                    password_hash = generate_password_hash('admin123')
                    db.session.execute(text('''
                        INSERT INTO user (username, email, password_hash, role, is_active, is_verified, 
                                        email_notifications, sms_notifications, marketing_emails, 
                                        total_orders, total_spent, created_at)
                        VALUES (:username, :email, :password_hash, :role, :is_active, :is_verified,
                               :email_notifications, :sms_notifications, :marketing_emails,
                               :total_orders, :total_spent, :created_at)
                    '''), {
                        'username': 'admin',
                        'email': 'admin@grubgo.com',
                        'password_hash': password_hash,
                        'role': 'super_admin',
                        'is_active': True,
                        'is_verified': True,
                        'email_notifications': True,
                        'sms_notifications': True,
                        'marketing_emails': False,
                        'total_orders': 0,
                        'total_spent': 0.0,
                        'created_at': datetime.now()
                    })
                    db.session.commit()
                    print("✓ Created default admin user (username: admin, password: admin123)")
                    print("⚠️  IMPORTANT: Change the admin password immediately!")
                else:
                    print("• Admin user already exists")
                    
            except Exception as e:
                db.session.rollback()
                print(f"✗ Error creating admin user: {e}")
            
            print("\n🎉 Database migration completed successfully!")
            print("\nNew features available:")
            print("• User profile dashboard")
            print("• Enhanced user management")
            print("• Admin dashboard")
            print("• Multiple user addresses")
            print("• User statistics tracking")
            print("• Role-based access control")
            
        except Exception as e:
            print(f"✗ Migration failed: {e}")
            return False
        
        return True

if __name__ == '__main__':
    success = migrate_database()
    if success:
        print("\n✓ Migration completed successfully!")
    else:
        print("\n✗ Migration failed!")
