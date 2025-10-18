from flask_wtf import FlaskForm
from wtforms import StringField, PasswordField, TextAreaField, SubmitField
from wtforms.validators import DataRequired, Email, EqualTo, Length, ValidationError
from .models import User

class RegistrationForm(FlaskForm):
    """User registration form"""
    username = StringField('Username', validators=[
        DataRequired(), 
        Length(min=4, max=20, message="Username must be between 4 and 20 characters")
    ])
    email = StringField('Email', validators=[
        DataRequired(), 
        Email(message="Please enter a valid email address")
    ])
    phone = StringField('Phone Number', validators=[
        DataRequired(),
        Length(min=10, max=15, message="Please enter a valid phone number")
    ])
    address = TextAreaField('Address', validators=[
        DataRequired(),
        Length(min=10, max=200, message="Address must be between 10 and 200 characters")
    ])
    city = StringField('City', validators=[
        DataRequired(),
        Length(min=2, max=50, message="City name must be between 2 and 50 characters")
    ])
    password = PasswordField('Password', validators=[
        DataRequired(),
        Length(min=6, message="Password must be at least 6 characters long")
    ])
    password2 = PasswordField('Confirm Password', validators=[
        DataRequired(),
        EqualTo('password', message="Passwords must match")
    ])
    submit = SubmitField('Create Account')
    
    def validate_username(self, username):
        """Check if username is already taken"""
        user = User.query.filter_by(username=username.data).first()
        if user:
            raise ValidationError('Username already taken. Please choose a different one.')
    
    def validate_email(self, email):
        """Check if email is already registered"""
        user = User.query.filter_by(email=email.data).first()
        if user:
            raise ValidationError('Email already registered. Please use a different email or login.')

class LoginForm(FlaskForm):
    """User login form"""
    email = StringField('Email', validators=[
        DataRequired(), 
        Email(message="Please enter a valid email address")
    ])
    password = PasswordField('Password', validators=[
        DataRequired()
    ])
    submit = SubmitField('Sign In')

class EditProfileForm(FlaskForm):
    """Edit user profile form"""
    username = StringField('Username', validators=[
        DataRequired(), 
        Length(min=4, max=20)
    ])
    phone = StringField('Phone Number', validators=[
        DataRequired(),
        Length(min=10, max=15)
    ])
    address = TextAreaField('Address', validators=[
        DataRequired(),
        Length(min=10, max=200)
    ])
    city = StringField('City', validators=[
        DataRequired(),
        Length(min=2, max=50)
    ])
    submit = SubmitField('Update Profile')
