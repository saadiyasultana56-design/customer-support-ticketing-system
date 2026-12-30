from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import User, Ticket, Role
from services.auth_service import require_permission
from services.ticket_service import get_all_tickets

router = APIRouter(
    prefix="/api/admin",
    tags=["Admin"]
)


# Admin dashboard statistics
@router.get("/dashboard")
def admin_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("report:view"))
):
    total_users = db.query(User).count()
    total_customers = db.query(User).join(Role).filter(Role.name == "customer").count()
    total_agents = db.query(User).join(Role).filter(Role.name == "support agent").count()

    total_tickets = db.query(Ticket).count()
    open_tickets = db.query(Ticket).filter(Ticket.status == "Open").count()
    in_progress_tickets = db.query(Ticket).filter(Ticket.status == "In Progress").count()
    resolved_tickets = db.query(Ticket).filter(Ticket.status == "Resolved").count()
    closed_tickets = db.query(Ticket).filter(Ticket.status == "Closed").count()
    unassigned_tickets = db.query(Ticket).filter(Ticket.agent_id == None).count()

    return {
        "total_users": total_users,
        "total_customers": total_customers,
        "total_agents": total_agents,
        "total_tickets": total_tickets,
        "open_tickets": open_tickets,
        "in_progress_tickets": in_progress_tickets,
        "resolved_tickets": resolved_tickets,
        "closed_tickets": closed_tickets,
        "unassigned_tickets": unassigned_tickets
    }


# View all tickets
@router.get("/tickets")
def admin_tickets(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("ticket:view_all"))
):
    return get_all_tickets(db)


# View all support agents
@router.get("/agents")
def get_agents(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("agent:manage"))
):
    agents = (
        db.query(User)
        .join(Role)
        .filter(Role.name == "support agent")
        .order_by(User.created_at.desc())
        .all()
    )

    return [
        {
            "id": agent.id,
            "name": agent.name,
            "email": agent.email,
            "phone": agent.phone,
            "is_active": agent.is_active
        }
        for agent in agents
    ]


# Create a support agent
@router.post("/agents")
def create_agent(
    name: str,
    email: str,
    password: str,
    phone: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("agent:manage"))
):
    from services.auth_service import hash_password

    existing_user = db.query(User).filter(User.email == email).first()

    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")

    agent_role = db.query(Role).filter(Role.name == "support agent").first()

    if not agent_role:
        raise HTTPException(status_code=500, detail="Support agent role not configured")

    agent = User(
        name=name,
        email=email,
        phone=phone,
        password_hash=hash_password(password),
        role_id=agent_role.id,
        is_active=True
    )

    db.add(agent)
    db.commit()
    db.refresh(agent)

    return {
        "message": "Support agent created successfully",
        "agent_id": agent.id,
        "name": agent.name,
        "email": agent.email
    }


# Ticket assignment report
@router.get("/reports/agent-workload")
def agent_workload(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("report:view"))
):
    agents = (
        db.query(User)
        .join(Role)
        .filter(Role.name == "support agent")
        .all()
    )

    report = []

    for agent in agents:
        assigned = db.query(Ticket).filter(Ticket.agent_id == agent.id).count()

        pending = (
            db.query(Ticket)
            .filter(
                Ticket.agent_id == agent.id,
                Ticket.status.in_(["Open", "In Progress"])
            )
            .count()
        )

        resolved = (
            db.query(Ticket)
            .filter(
                Ticket.agent_id == agent.id,
                Ticket.status == "Resolved"
            )
            .count()
        )

        report.append({
            "agent_id": agent.id,
            "agent_name": agent.name,
            "assigned_tickets": assigned,
            "pending_tickets": pending,
            "resolved_tickets": resolved
        })

    return report