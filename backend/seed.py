from getpass import getpass

from database import SessionLocal
from models import Role, Permission, User
from services.auth_service import hash_password


db = SessionLocal()

roles = [
    ("customer", "Customer account"),
    ("support agent", "Support team member"),
    ("admin", "System administrator")
]

permissions = [
    ("Create Ticket", "ticket:create"),
    ("View Own Tickets", "ticket:view_own"),
    ("View All Tickets", "ticket:view_all"),
    ("Claim Ticket", "ticket:claim"),
    ("Update Ticket", "ticket:update"),
    ("Reply to Ticket", "ticket:reply"),
    ("Manage Users", "user:manage"),
    ("Manage Agents", "agent:manage"),
    ("View Reports", "report:view")
]

try:
    # Create roles
    for name, description in roles:
        role = db.query(Role).filter(Role.name == name).first()

        if not role:
            db.add(Role(name=name, description=description))

    # Create permissions
    for name, code in permissions:
        permission = db.query(Permission).filter(
            Permission.code == code
        ).first()

        if not permission:
            db.add(Permission(name=name, code=code))

    db.commit()

    # Assign permissions
    all_roles = db.query(Role).all()
    all_permissions = db.query(Permission).all()

    for role in all_roles:
        if role.name == "customer":
            allowed = [
                "ticket:create",
                "ticket:view_own",
                "ticket:reply"
            ]

        elif role.name == "support agent":
            allowed = [
                "ticket:view_all",
                "ticket:claim",
                "ticket:update",
                "ticket:reply"
            ]

        elif role.name == "admin":
            allowed = [
                permission.code
                for permission in all_permissions
            ]

        else:
            allowed = []

        role.permissions = [
            permission
            for permission in all_permissions
            if permission.code in allowed
        ]

    db.commit()

    print("\nRoles and permissions created successfully!")

    # Create Admin account
    print("\n========== CREATE ADMIN ACCOUNT ==========")

    name = input("Enter Admin Name: ").strip()
    email = input("Enter Admin Email: ").strip().lower()
    password = getpass("Enter Admin Password: ")
    confirm_password = getpass("Confirm Admin Password: ")

    if not name or not email or not password:
        raise ValueError("All fields are required.")

    if password != confirm_password:
        raise ValueError("Passwords do not match.")

    if len(password) < 8:
        raise ValueError("Password must contain at least 8 characters.")

    existing_user = db.query(User).filter(
        User.email == email
    ).first()

    if existing_user:
        raise ValueError(
            "This email already exists. Use a new email for the Admin account."
        )

    admin_role = db.query(Role).filter(
        Role.name == "admin"
    ).first()

    admin_user = User(
        name=name,
        email=email,
        password_hash=hash_password(password),
        role_id=admin_role.id,
        is_active=True
    )

    db.add(admin_user)
    db.commit()

    print("\nAdmin account created successfully!")
    print("Admin Email:", email)
    print("You can now log in through login.html.")

except Exception as error:
    db.rollback()
    print("\nError:", error)

finally:
    db.close()