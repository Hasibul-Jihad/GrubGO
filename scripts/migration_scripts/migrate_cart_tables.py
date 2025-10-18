#!/usr/bin/env python3
"""
Database migration script to add Cart and SavedCart tables
Run this script to update your database with the new cart tables
"""

import sys
import os

# Add the parent directory to the Python path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from app import app, db
from scripts.actions.models import Cart, SavedCart

def migrate_database():
    """Create new cart tables"""
    with app.app_context():
        try:
            # Create the new tables
            db.create_all()
            print("✅ Cart and SavedCart tables created successfully!")
            
            # Check if tables exist
            from sqlalchemy import inspect
            inspector = inspect(db.engine)
            tables = inspector.get_table_names()
            
            if 'cart' in tables:
                print("✅ Cart table is available")
            else:
                print("❌ Cart table not found")
            
            if 'saved_cart' in tables:
                print("✅ SavedCart table is available")
            else:
                print("❌ SavedCart table not found")
                
        except Exception as e:
            print(f"❌ Error creating tables: {e}")

if __name__ == "__main__":
    print("🔄 Starting database migration for cart functionality...")
    migrate_database()
    print("✅ Migration completed!")
