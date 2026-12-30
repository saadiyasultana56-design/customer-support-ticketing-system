
from fastapi import FastAPI,Depends
from fastapi.middleware.cors import CORSMiddleware
from routers import auth,tickets,comments,admin,users

from database import engine, Base
from models import User
from services.auth_service import (
    get_current_user,require_permission
)


# ==========================================
# CREATE DATABASE TABLES
# ==========================================

Base.metadata.create_all(bind=engine)


# ==========================================
# INITIALIZE FASTAPI APPLICATION
# ==========================================

app = FastAPI(
    title="Customer Support Ticketing System",
    description="Backend API for customer support and ticket management",
    version="1.0.0"
)


# ==========================================
# CORS CONFIGURATION
# ==========================================

origins = [
    "http://localhost:5500",
    "http://127.0.0.1:5500",
    "http://localhost:5501",
    "http://127.0.0.1:5501",
    "http://localhost:3000",
    "http://127.0.0.1:3000"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(auth.router)
app.include_router(tickets.router)
app.include_router(users.router)
app.include_router(comments.router)
app.include_router(admin.router)

# ==========================================
# ROOT ENDPOINT
# ==========================================

@app.get("/")
def home():
    return {
        "message": "Customer Support Ticketing System API",
        "status": "Running",
        "version": "1.0.0"
    }


# ==========================================
# HEALTH CHECK ENDPOINT
# ==========================================

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "database": "configured"
    }
@app.get("/api/me")
def get_profile(
    current_user: User = Depends(get_current_user)
):
    return {
        "id": current_user.id,
        "name": current_user.name,
        "email": current_user.email,
        "role": current_user.role.name
    }


@app.get("/api/admin/test")
def admin_test(
    current_user: User = Depends(
        require_permission("user:manage")
    )
):
    return {
        "message": "Admin access granted"
    }