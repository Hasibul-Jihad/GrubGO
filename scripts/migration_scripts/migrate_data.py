#!/usr/bin/env python3
"""
Database migration script to populate cities, divisions, restaurants, and deals data
Run this script after creating the database tables to populate with initial data
"""

import sys
import os
from datetime import datetime, date

# Add the parent directory to Python path to import models
sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from app import app
from scripts.actions.models import db, Division, City, Restaurant, Deal

def create_divisions():
    """Create division records"""
    divisions_data = [
        {"name": "Dhaka Division", "icon": "fas fa-city"},
        {"name": "Chittagong Division", "icon": "fas fa-ship"},
        {"name": "Sylhet Division", "icon": "fas fa-mountain"},
        {"name": "Rajshahi Division", "icon": "fas fa-seedling"},
        {"name": "Khulna Division", "icon": "fas fa-water"},
        {"name": "Barishal Division", "icon": "fas fa-anchor"},
        {"name": "Rangpur Division", "icon": "fas fa-snowflake"},
        {"name": "Mymensingh Division", "icon": "fas fa-tree"}
    ]
    
    for div_data in divisions_data:
        division = Division(
            name=div_data["name"],
            icon=div_data["icon"]
        )
        db.session.add(division)
    
    db.session.commit()
    print("✅ Divisions created successfully")

def create_cities():
    """Create city records"""
    # Popular cities data
    popular_cities = [
        {
            "name": "Dhaka",
            "image_url": "https://i.ibb.co/RG989y4/dhaka.jpg",
            "restaurant_count": "850+",
            "division": "Dhaka Division",
            "latitude": 23.8103,
            "longitude": 90.4125,
            "is_popular": True
        },
        {
            "name": "Chittagong",
            "image_url": "https://i.ibb.co/nFNGbgm/chittagong.jpg",
            "restaurant_count": "450+",
            "division": "Chittagong Division",
            "latitude": 22.3569,
            "longitude": 91.7832,
            "is_popular": True
        },
        {
            "name": "Sylhet",
            "image_url": "https://i.ibb.co/HTb56Tb/sylhet.webp",
            "restaurant_count": "210+",
            "division": "Sylhet Division",
            "latitude": 24.8949,
            "longitude": 91.8687,
            "is_popular": True
        },
        {
            "name": "Rajshahi",
            "image_url": "https://i.ibb.co/KjsqjLG/rajshahi.jpg",
            "restaurant_count": "180+",
            "division": "Rajshahi Division",
            "latitude": 24.3636,
            "longitude": 88.6241,
            "is_popular": True
        },
        {
            "name": "Khulna",
            "image_url": "https://i.ibb.co/ZzrzLqx/khulna.jpg",
            "restaurant_count": "150+",
            "division": "Khulna Division",
            "latitude": 22.8456,
            "longitude": 89.5403,
            "is_popular": True
        },
        {
            "name": "Barishal",
            "image_url": "https://i.ibb.co/H83YC7k/barishal.webp",
            "restaurant_count": "120+",
            "division": "Barishal Division",
            "latitude": 22.7010,
            "longitude": 90.3535,
            "is_popular": True
        }
    ]
    
    # All cities by division
    cities_by_division = {
        "Dhaka Division": [
            {"name": "Dhaka", "restaurant_count": "850+", "is_active": True},
            {"name": "Narayanganj", "restaurant_count": "120+", "is_active": True},
            {"name": "Gazipur", "restaurant_count": "95+", "is_active": True},
            {"name": "Tangail", "restaurant_count": "75+", "is_active": True},
            {"name": "Narsingdi", "restaurant_count": "45+", "is_active": True},
            {"name": "Manikganj", "restaurant_count": "30+", "is_active": False},
            {"name": "Munshiganj", "restaurant_count": "25+", "is_active": False}
        ],
        "Chittagong Division": [
            {"name": "Chittagong", "restaurant_count": "450+", "is_active": True},
            {"name": "Cox's Bazar", "restaurant_count": "85+", "is_active": True},
            {"name": "Comilla", "restaurant_count": "70+", "is_active": True},
            {"name": "Feni", "restaurant_count": "40+", "is_active": True},
            {"name": "Chandpur", "restaurant_count": "35+", "is_active": True},
            {"name": "Noakhali", "restaurant_count": "30+", "is_active": False},
            {"name": "Lakshmipur", "restaurant_count": "25+", "is_active": False}
        ],
        "Sylhet Division": [
            {"name": "Sylhet", "restaurant_count": "210+", "is_active": True},
            {"name": "Moulvibazar", "restaurant_count": "55+", "is_active": True},
            {"name": "Habiganj", "restaurant_count": "45+", "is_active": True},
            {"name": "Sunamganj", "restaurant_count": "35+", "is_active": False}
        ],
        "Rajshahi Division": [
            {"name": "Rajshahi", "restaurant_count": "180+", "is_active": True},
            {"name": "Bogra", "restaurant_count": "95+", "is_active": True},
            {"name": "Pabna", "restaurant_count": "60+", "is_active": True},
            {"name": "Sirajganj", "restaurant_count": "50+", "is_active": True},
            {"name": "Natore", "restaurant_count": "45+", "is_active": False},
            {"name": "Naogaon", "restaurant_count": "40+", "is_active": False},
            {"name": "Chapainawabganj", "restaurant_count": "30+", "is_active": False}
        ],
        "Khulna Division": [
            {"name": "Khulna", "restaurant_count": "150+", "is_active": True},
            {"name": "Jessore", "restaurant_count": "80+", "is_active": True},
            {"name": "Kushtia", "restaurant_count": "65+", "is_active": True},
            {"name": "Satkhira", "restaurant_count": "45+", "is_active": False},
            {"name": "Bagerhat", "restaurant_count": "35+", "is_active": False},
            {"name": "Chuadanga", "restaurant_count": "25+", "is_active": False}
        ],
        "Barishal Division": [
            {"name": "Barishal", "restaurant_count": "120+", "is_active": True},
            {"name": "Patuakhali", "restaurant_count": "50+", "is_active": True},
            {"name": "Bhola", "restaurant_count": "40+", "is_active": False},
            {"name": "Pirojpur", "restaurant_count": "35+", "is_active": False},
            {"name": "Barguna", "restaurant_count": "30+", "is_active": False},
            {"name": "Jhalokati", "restaurant_count": "25+", "is_active": False}
        ],
        "Rangpur Division": [
            {"name": "Rangpur", "restaurant_count": "90+", "is_active": True},
            {"name": "Dinajpur", "restaurant_count": "70+", "is_active": True},
            {"name": "Thakurgaon", "restaurant_count": "45+", "is_active": False},
            {"name": "Panchagarh", "restaurant_count": "35+", "is_active": False},
            {"name": "Nilphamari", "restaurant_count": "40+", "is_active": False},
            {"name": "Lalmonirhat", "restaurant_count": "30+", "is_active": False},
            {"name": "Kurigram", "restaurant_count": "25+", "is_active": False}
        ],
        "Mymensingh Division": [
            {"name": "Mymensingh", "restaurant_count": "105+", "is_active": True},
            {"name": "Jamalpur", "restaurant_count": "55+", "is_active": True},
            {"name": "Sherpur", "restaurant_count": "40+", "is_active": False},
            {"name": "Netrakona", "restaurant_count": "35+", "is_active": False}
        ]
    }
    
    # Create popular cities first
    popular_cities_names = {city["name"] for city in popular_cities}
    
    for division_name, cities in cities_by_division.items():
        division = Division.query.filter_by(name=division_name).first()
        if not division:
            continue
            
        for city_data in cities:
            # Check if this is a popular city
            popular_city_data = next((pc for pc in popular_cities if pc["name"] == city_data["name"]), None)
            
            city = City(
                name=city_data["name"],
                restaurant_count=city_data["restaurant_count"],
                is_active=city_data["is_active"],
                is_popular=city_data["name"] in popular_cities_names,
                division_id=division.id
            )
            
            # Add popular city specific data
            if popular_city_data:
                city.image_url = popular_city_data["image_url"]
                city.latitude = popular_city_data["latitude"]
                city.longitude = popular_city_data["longitude"]
            
            db.session.add(city)
    
    db.session.commit()
    print("✅ Cities created successfully")

def create_restaurants():
    """Create restaurant records"""
    restaurants_data = [
        {
            "name": "Burger King",
            "image_url": "https://i.ibb.co/FkcjZCkW/burgerking.jpg",
            "rating": 4.5,
            "cuisine": "American, Burgers",
            "delivery_time": "30-40 min",
            "address": "Agrabad, Chittagong",
            "slug": "burger-king",
            "city": "Chittagong"
        },
        {
            "name": "Pizza Hut",
            "image_url": "https://i.ibb.co/23B8f2hQ/pizzahut.webp",
            "rating": 4.3,
            "cuisine": "Italian, Pizza",
            "delivery_time": "35-45 min",
            "address": "GEC Circle, Chittagong",
            "slug": "pizza-hut",
            "city": "Chittagong"
        },
        {
            "name": "KFC",
            "image_url": "https://i.ibb.co/sdCvdsc2/kfc.webp",
            "rating": 4.2,
            "cuisine": "American, Fried Chicken",
            "delivery_time": "25-35 min",
            "address": "Nasirabad, Chittagong",
            "slug": "kfc",
            "city": "Chittagong"
        },
        {
            "name": "Domino's Pizza",
            "image_url": "https://i.ibb.co/twvjs7NK/dominos.webp",
            "rating": 4.4,
            "cuisine": "Italian, Pizza",
            "delivery_time": "30-40 min",
            "address": "Khulshi, Chittagong",
            "slug": "dominos-pizza",
            "city": "Chittagong"
        },
        {
            "name": "Serial Griller",
            "image_url": "https://i.ibb.co/Xxn64wJp/serial.jpg",
            "rating": 4.7,
            "cuisine": "American, BBQ, Burgers",
            "delivery_time": "35-45 min",
            "address": "Agrabad, Chittagong",
            "slug": "serial-griller",
            "city": "Chittagong"
        }
    ]
    
    for rest_data in restaurants_data:
        # Find the city
        city = City.query.filter_by(name=rest_data["city"]).first()
        
        restaurant = Restaurant(
            name=rest_data["name"],
            slug=rest_data["slug"],
            image_url=rest_data["image_url"],
            cuisine=rest_data["cuisine"],
            rating=rest_data["rating"],
            delivery_time=rest_data["delivery_time"],
            delivery_fee=0.0,  # Free delivery as mentioned in original data
            address=rest_data["address"],
            city=rest_data["city"],
            city_id=city.id if city else None
        )
        db.session.add(restaurant)
    
    db.session.commit()
    print("✅ Restaurants created successfully")

def create_deals():
    """Create deals records"""
    deals_data = [
        {
            "name": "KFC Bucket Meal",
            "image_url": "https://i.ibb.co/L8x32s5/kfc-bucket-meal.jpg",
            "discount": "55% OFF",
            "discount_value": 55,
            "description": "Get a bucket of 20 pieces original recipe chicken at ৳999.",
            "price": 999.0,
            "original_price": 1899.0,
            "restaurant_slug": "kfc",
            "category": "chicken",
            "valid_until": "2025-01-31",
            "is_popular": True
        },
        {
            "name": "Pizza Hut Family Deal",
            "image_url": "https://i.ibb.co/yY511yR/pizza-hut-family-deal.jpg",
            "discount": "50% OFF",
            "discount_value": 50,
            "description": "Buy 1, get 1 free on second pan family pizza.",
            "price": 1299.0,
            "original_price": 2599.0,
            "restaurant_slug": "pizza-hut",
            "category": "pizza",
            "valid_until": "2025-01-30",
            "is_popular": False
        },
        {
            "name": "Burger King Combo",
            "image_url": "https://i.ibb.co/Nx20k1q/burger-king-combo.jpg",
            "discount": "40% OFF",
            "discount_value": 40,
            "description": "Get lunch deals starting from only ৳299!",
            "price": 299.0,
            "original_price": 499.0,
            "restaurant_slug": "burger-king",
            "category": "burger",
            "valid_until": "2025-01-29",
            "is_popular": False
        },
        {
            "name": "Domino's Double Deal",
            "image_url": "https://i.ibb.co/Z21m6g5/dominos-double-deal.jpg",
            "discount": "45% OFF",
            "discount_value": 45,
            "description": "Get 2 medium pizzas for only ৳899!",
            "price": 899.0,
            "original_price": 1649.0,
            "restaurant_slug": "dominos-pizza",
            "category": "pizza",
            "valid_until": "2025-02-01",
            "is_popular": True
        },
        {
            "name": "KFC Zinger Box",
            "image_url": "https://i.ibb.co/6cV4j7Dw/kfc-zinger-burger-7yfu1pv0qwbv2awy.webp",
            "discount": "30% OFF",
            "discount_value": 30,
            "description": "Zinger burger, 2 pcs chicken, fries and drink for ৳649!",
            "price": 649.0,
            "original_price": 929.0,
            "restaurant_slug": "kfc",
            "category": "chicken",
            "valid_until": "2025-01-28",
            "is_popular": False
        },
        {
            "name": "Serial Griller BBQ Feast",
            "image_url": "https://i.ibb.co/yF0y81F/serial-griller-bbq-feast.jpg",
            "discount": "35% OFF",
            "discount_value": 35,
            "description": "BBQ ribs, grilled chicken and loaded fries for only ৳899!",
            "price": 899.0,
            "original_price": 1384.0,
            "restaurant_slug": "serial-griller",
            "category": "bbq",
            "valid_until": "2025-02-03",
            "is_popular": True
        },
        {
            "name": "Pizza Hut Cheesy Bites",
            "image_url": "https://i.ibb.co/yB308S5/pizza-hut-cheesy-bites.jpg",
            "discount": "40% OFF",
            "discount_value": 40,
            "description": "Large cheesy bites pizza with 2 sides for ৳1099!",
            "price": 1099.0,
            "original_price": 1832.0,
            "restaurant_slug": "pizza-hut",
            "category": "pizza",
            "valid_until": "2025-01-31",
            "is_popular": False
        },
        {
            "name": "Burger King Double Whopper",
            "image_url": "https://i.ibb.co/V95w9j1/burger-king-double-whopper.jpg",
            "discount": "35% OFF",
            "discount_value": 35,
            "description": "Double whopper, fries and drink for only ৳599!",
            "price": 599.0,
            "original_price": 922.0,
            "restaurant_slug": "burger-king",
            "category": "burger",
            "valid_until": "2025-02-01",
            "is_popular": False
        }
    ]
    
    for deal_data in deals_data:
        # Find the restaurant
        restaurant = Restaurant.query.filter_by(slug=deal_data["restaurant_slug"]).first()
        if not restaurant:
            print(f"⚠️  Restaurant not found for deal: {deal_data['name']}")
            continue
        
        # Parse the date
        valid_until = datetime.strptime(deal_data["valid_until"], "%Y-%m-%d").date()
        
        deal = Deal(
            name=deal_data["name"],
            image_url=deal_data["image_url"],
            discount=deal_data["discount"],
            discount_value=deal_data["discount_value"],
            description=deal_data["description"],
            price=deal_data["price"],
            original_price=deal_data["original_price"],
            restaurant_id=restaurant.id,
            category=deal_data["category"],
            valid_until=valid_until,
            is_popular=deal_data["is_popular"]
        )
        db.session.add(deal)
    
    db.session.commit()
    print("✅ Deals created successfully")

def main():
    """Main migration function"""
    with app.app_context():
        print("🚀 Starting database migration...")
        
        # Create tables if they don't exist
        db.create_all()
        print("✅ Database tables created/verified")
        
        # Check if data already exists
        if Division.query.count() > 0:
            print("⚠️  Data already exists. Skipping migration.")
            return
        
        # Populate data
        create_divisions()
        create_cities()
        create_restaurants()
        create_deals()
        
        print("🎉 Database migration completed successfully!")
        print(f"📊 Created:")
        print(f"   - {Division.query.count()} divisions")
        print(f"   - {City.query.count()} cities")
        print(f"   - {Restaurant.query.count()} restaurants")
        print(f"   - {Deal.query.count()} deals")

if __name__ == "__main__":
    main()
