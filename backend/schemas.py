from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr, Field, ConfigDict


# ==========================================
# COMMON CONFIGURATION
# ==========================================

class ORMBaseSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ==========================================
# USER SCHEMAS
# ==========================================

# Registration request
class UserCreate(BaseModel):

    name: str = Field(min_length=3, max_length=100)

    email: EmailStr

    phone: Optional[str] = Field(
        default=None,
        max_length=15
    )

    password: str = Field(
        min_length=8,
        max_length=128
    )


# Login request
class UserLogin(BaseModel):

    email: EmailStr

    password: str


# Role response
class RoleResponse(ORMBaseSchema):

    id: int

    name: str

    description: Optional[str] = None


# User response
class UserResponse(ORMBaseSchema):

    id: int

    name: str

    email: EmailStr

    phone: Optional[str] = None

    role_id: int

    role: RoleResponse

    is_active: bool

    created_at: datetime


# ==========================================
# TOKEN SCHEMAS
# ==========================================

class TokenResponse(BaseModel):

    access_token: str

    token_type: str = "bearer"


class TokenData(BaseModel):

    user_id: Optional[int] = None


# ==========================================
# TICKET SCHEMAS
# ==========================================

# Create ticket request
class TicketCreate(BaseModel):

    subject: str = Field(
        min_length=5,
        max_length=200
    )

    description: str = Field(
        min_length=20
    )

    category: str = Field(
        min_length=2,
        max_length=100
    )

    priority: str = Field(
        default="Medium"
    )


# Update ticket request
class TicketUpdate(BaseModel):

    subject: Optional[str] = Field(
        default=None,
        min_length=5,
        max_length=200
    )

    description: Optional[str] = Field(
        default=None,
        min_length=20
    )

    category: Optional[str] = None

    priority: Optional[str] = None

    status: Optional[str] = None


# Assign ticket request
class TicketAssign(BaseModel):

    agent_id: int


# User summary for ticket response
class UserBrief(ORMBaseSchema):

    id: int

    name: str

    email: EmailStr


# Ticket response
class TicketResponse(ORMBaseSchema):

    id: int

    ticket_number: str

    subject: str

    description: str

    category: str

    priority: str

    status: str

    customer_id: int

    agent_id: Optional[int] = None

    customer: UserBrief

    agent: Optional[UserBrief] = None

    attachment_path: Optional[str] = None

    created_at: datetime

    updated_at: datetime


# ==========================================
# COMMENT SCHEMAS
# ==========================================

# Create comment request
class CommentCreate(BaseModel):

    message: str = Field(
        min_length=2,
        max_length=5000
    )


# Comment response
class CommentResponse(ORMBaseSchema):

    id: int

    message: str

    ticket_id: int

    author_id: int

    author: UserBrief

    created_at: datetime


# ==========================================
# ADMIN / ROLE SCHEMAS
# ==========================================

class PermissionResponse(ORMBaseSchema):

    id: int

    name: str

    code: str

    description: Optional[str] = None


class RoleWithPermissions(ORMBaseSchema):

    id: int

    name: str

    description: Optional[str] = None

    permissions: list[PermissionResponse]