# GrubGo - Food Delivery Website

A modern, full-featured food delivery website built with Flask, SQLite, and styled with Tailwind CSS. Features user authentication, order management, admin dashboard, and contact system.

## Features

- **🍕 Complete Food Delivery System**: Browse restaurants, manage orders, track deliveries
- **👥 User Management**: Registration, login, profile management with role-based access
- **🛒 Shopping Cart**: Add items, modify quantities, secure checkout
- **📱 Responsive Design**: Mobile-friendly interface with Tailwind CSS
- **🔐 Admin Dashboard**: Complete admin panel for managing users, orders, and messages
- **📧 Contact System**: Customer contact form with admin message management
- **🗄️ Database-Driven**: SQLite database with proper relationships and migrations
- **🔄 RESTful API**: Clean API endpoints for data management
- **⚡ Dynamic Loading**: Asynchronous data fetching for better performance
- **🤖 Background Order Simulation**: Automatic order generation for testing and demonstration

## Quick Start

### Prerequisites
- Python 3.7+
- Git

### Installation & Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/yourusername/grubgo.git
   cd grubgo
   ```

2. **Create and activate virtual environment:**
   ```bash
   python -m venv venv
   
   # On Linux/Mac
   source venv/bin/activate
   
   # On Windows
   venv\Scripts\activate
   ```

3. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Initialize the database:**
   ```bash
   python scripts/migration_scripts/migrate_data.py
   ```

5. **Run the application:**
   ```bash
   python app.py
   ```

6. **Open your browser and visit:**
   ```
   http://localhost:5000
   ```

### Default Admin Account
- **Username**: `admin`
- **Password**: `admin123`
- **Access**: Visit `/admin` or click "Admin" in the navigation menu

## Usage

### For Customers
1. **Browse**: Explore restaurants and deals on the homepage
2. **Register/Login**: Create an account or sign in
3. **Order**: Add items to cart and place orders
4. **Track**: Monitor order status in your profile
5. **Contact**: Send messages via the contact form

### For Administrators
1. **Login**: Use admin credentials to access dashboard
2. **Manage Users**: View, edit, activate/deactivate user accounts
3. **Handle Orders**: Process and update order statuses
4. **Review Messages**: Read and respond to customer inquiries
5. **Monitor Analytics**: View system statistics and reports

## Project Structure

```
GrubGO/
├── app.py                          # Main Flask application
├── requirements.txt                # Python dependencies
├── instance/
│   └── grubgo.db                  # SQLite database
├── scripts/
│   ├── actions/
│   │   ├── models.py              # Database models
│   │   ├── forms.py               # WTForms validation
│   │   ├── cart_api.py            # Shopping cart logic
│   │   └── order_service.py       # Order processing
│   └── migration_scripts/         # Database setup scripts
├── templates/                      # HTML templates
│   ├── base.html                  # Base template
│   ├── home.html                  # Homepage
│   ├── restaurants.html           # Restaurant listings
│   ├── deals.html                 # Promotional deals
│   ├── contact.html               # Contact form
│   ├── admin_dashboard.html       # Admin panel
│   └── ...                       # Other pages
└── static/                        # CSS, JavaScript, images
    ├── css/styles.css
    ├── js/
    │   ├── main.js                # Core functionality
    │   ├── cart.js                # Shopping cart
    │   └── pages/                 # Page-specific scripts
    └── images/
```

## Technologies Used

- **Backend**: Python, Flask, SQLite, WTForms
- **Frontend**: HTML5, CSS3, JavaScript (ES6+), Tailwind CSS
- **Database**: SQLite with SQLAlchemy ORM
- **Authentication**: Flask-Login with bcrypt password hashing
- **API**: RESTful endpoints with JSON responses

## Database Models

- **User**: Customer and admin accounts
- **Division/City**: Geographic data for Bangladesh
- **Restaurant**: Restaurant information and details
- **MenuItem**: Restaurant menu items with pricing
- **Deal**: Promotional offers and discounts
- **Order/OrderItem**: Order management system
- **ContactMessage**: Customer inquiry system

## API Endpoints

### Public Endpoints
- `GET /api/cities` - Cities and divisions data
- `GET /api/restaurants` - Restaurant listings
- `GET /api/deals` - Active promotional deals
- `POST /api/contact` - Submit contact messages

### User Endpoints (Authentication Required)
- `GET /api/user/profile` - User profile data
- `POST /api/orders` - Place new orders
- `GET /api/orders` - User order history

### Admin Endpoints (Admin Authentication Required)
- `GET /api/admin/users` - User management
- `GET /api/admin/contact-messages` - Message management
- `POST /api/admin/contact-messages/<id>/mark-read` - Mark messages as read

## Development

### Adding New Features
1. **Database Changes**: Update models in `scripts/actions/models.py`
2. **API Endpoints**: Add routes in `app.py`
3. **Frontend**: Create templates in `templates/` and scripts in `static/js/`
4. **Forms**: Add validation in `scripts/actions/forms.py`

### Running in Development Mode
```bash
# Enable debug mode
export FLASK_ENV=development  # Linux/Mac
set FLASK_ENV=development     # Windows

python app.py
```

### Database Management
```bash
# Reset database (careful - deletes all data!)
rm instance/grubgo.db
python scripts/migration_scripts/migrate_data.py
```

## Deployment

The application is ready for deployment on platforms like:
- **Heroku**: Add `Procfile` and update database to PostgreSQL
- **DigitalOcean**: Deploy with Gunicorn and Nginx
- **Vercel/Netlify**: For static deployment (requires API adjustments)

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Commit your changes: `git commit -am 'Add feature'`
4. Push to the branch: `git push origin feature-name`
5. Submit a pull request

## Contact

For questions or support, please use the contact form in the application or open an issue on GitHub.

---

**⭐ If you found this project helpful, please give it a star on GitHub!**
