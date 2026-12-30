from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    Integer,
    String,
    Boolean,
    Text,
    DateTime,
    ForeignKey,
    Table,
    UniqueConstraint
)

from sqlalchemy.orm import relationship

from database import Base


# ==========================================
# ROLE-PERMISSION ASSOCIATION TABLE
# ==========================================

role_permissions = Table(
    "role_permissions",
    Base.metadata,

    Column(
        "role_id",
        Integer,
        ForeignKey("roles.id", ondelete="CASCADE"),
        primary_key=True
    ),

    Column(
        "permission_id",
        Integer,
        ForeignKey("permissions.id", ondelete="CASCADE"),
        primary_key=True
    )
)


# ==========================================
# ROLE MODEL
# ==========================================

class Role(Base):

    __tablename__ = "roles"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(
        String(50),
        unique=True,
        nullable=False
    )

    description = Column(Text, nullable=True)

    # Relationship with users
    users = relationship(
        "User",
        back_populates="role"
    )

    # Relationship with permissions
    permissions = relationship(
        "Permission",
        secondary=role_permissions,
        back_populates="roles"
    )


# ==========================================
# PERMISSION MODEL
# ==========================================

class Permission(Base):

    __tablename__ = "permissions"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(
        String(100),
        unique=True,
        nullable=False
    )

    code = Column(
        String(100),
        unique=True,
        nullable=False
    )

    description = Column(Text, nullable=True)

    # Relationship with roles
    roles = relationship(
        "Role",
        secondary=role_permissions,
        back_populates="permissions"
    )


# ==========================================
# USER MODEL
# ==========================================

class User(Base):

    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(
        String(100),
        nullable=False
    )

    email = Column(
        String(150),
        unique=True,
        index=True,
        nullable=False
    )

    phone = Column(
        String(15),
        nullable=True
    )

    password_hash = Column(
        String(255),
        nullable=False
    )

    role_id = Column(
        Integer,
        ForeignKey("roles.id"),
        nullable=False
    )

    is_active = Column(
        Boolean,
        default=True,
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    # User's role
    role = relationship(
        "Role",
        back_populates="users"
    )

    # Tickets created by this user
    created_tickets = relationship(
        "Ticket",
        foreign_keys="Ticket.customer_id",
        back_populates="customer"
    )

    # Tickets assigned to this user
    assigned_tickets = relationship(
        "Ticket",
        foreign_keys="Ticket.agent_id",
        back_populates="agent"
    )

    # Comments written by this user
    comments = relationship(
        "Comment",
        back_populates="author"
    )


# ==========================================
# TICKET MODEL
# ==========================================

class Ticket(Base):

    __tablename__ = "tickets"

    id = Column(Integer, primary_key=True, index=True)

    ticket_number = Column(
        String(30),
        unique=True,
        index=True,
        nullable=False
    )

    subject = Column(
        String(200),
        nullable=False
    )

    description = Column(
        Text,
        nullable=False
    )

    category = Column(
        String(100),
        nullable=False
    )

    priority = Column(
        String(20),
        default="Medium",
        nullable=False
    )

    status = Column(
        String(30),
        default="Open",
        nullable=False
    )

    customer_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    agent_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=True
    )

    attachment_path = Column(
        String(255),
        nullable=True
    )

    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc)
    )

    # Customer who created the ticket
    customer = relationship(
        "User",
        foreign_keys=[customer_id],
        back_populates="created_tickets"
    )

    # Agent assigned to the ticket
    agent = relationship(
        "User",
        foreign_keys=[agent_id],
        back_populates="assigned_tickets"
    )

    # Ticket conversation
    comments = relationship(
        "Comment",
        back_populates="ticket",
        cascade="all, delete-orphan",
        order_by="Comment.created_at"
    )


# ==========================================
# COMMENT MODEL
# ==========================================

class Comment(Base):

    __tablename__ = "comments"

    id = Column(Integer, primary_key=True, index=True)

    message = Column(
        Text,
        nullable=False
    )

    ticket_id = Column(
        Integer,
        ForeignKey("tickets.id", ondelete="CASCADE"),
        nullable=False
    )

    author_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    # Related ticket
    ticket = relationship(
        "Ticket",
        back_populates="comments"
    )

    # Comment author
    author = relationship(
        "User",
        back_populates="comments"
    )

    __table_args__ = (
        UniqueConstraint(
            "id",
            name="uq_comment_id"
        ),
    )
