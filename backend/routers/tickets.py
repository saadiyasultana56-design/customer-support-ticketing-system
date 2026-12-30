from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import User, Ticket
from schemas import TicketCreate, TicketUpdate, TicketAssign, TicketResponse
from services.ticket_service import (
    create_ticket,
    get_customer_tickets,
    get_all_tickets,
    get_ticket_by_id,
    update_ticket,
    assign_ticket
)
from services.auth_service import get_current_user, require_permission

router = APIRouter(
    prefix="/api/tickets",
    tags=["Tickets"]
)


# Create a new ticket
@router.post("/", response_model=TicketResponse)
def create_new_ticket(
    ticket_data: TicketCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("ticket:create"))
):
    return create_ticket(db, ticket_data, current_user.id)


# Get logged-in customer's tickets
@router.get("/my", response_model=list[TicketResponse])
def get_my_tickets(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("ticket:view_own"))
):
    return get_customer_tickets(db, current_user.id)


# Get all tickets (agents/admins with permission)
@router.get("/", response_model=list[TicketResponse])
def get_tickets(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("ticket:view_all"))
):
    return get_all_tickets(db)


# Get ticket details
@router.get("/{ticket_id}", response_model=TicketResponse)
def get_ticket_details(
    ticket_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    ticket = get_ticket_by_id(db, ticket_id)

    if current_user.role.name == "customer":
        if ticket.customer_id != current_user.id:
            raise HTTPException(status_code=403, detail="Access denied")

    elif current_user.role.name == "support agent":
        if ticket.agent_id != current_user.id:
            raise HTTPException(status_code=403, detail="Access denied")

    return ticket


# Update ticket status and details
@router.patch("/{ticket_id}", response_model=TicketResponse)
def update_ticket_details(
    ticket_id: int,
    update_data: TicketUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("ticket:update"))
):
    ticket = get_ticket_by_id(db, ticket_id)

    if current_user.role.name == "support agent":
        if ticket.agent_id != current_user.id:
            raise HTTPException(status_code=403, detail="You can update only assigned tickets")

    return update_ticket(db, ticket_id, update_data)


# Assign ticket to an agent
@router.patch("/{ticket_id}/assign", response_model=TicketResponse)
def assign_ticket_to_agent(
    ticket_id: int,
    assignment: TicketAssign,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("agent:manage"))
):
    agent = db.query(User).filter(
        User.id == assignment.agent_id,
        User.is_active == True
    ).first()

    if not agent or agent.role.name != "support agent":
        raise HTTPException(status_code=404, detail="Active support agent not found")

    return assign_ticket(db, ticket_id, assignment.agent_id)


# Claim an unassigned ticket
@router.post("/{ticket_id}/claim", response_model=TicketResponse)
def claim_ticket(
    ticket_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("ticket:claim"))
):
    ticket = get_ticket_by_id(db, ticket_id)

    if ticket.agent_id is not None:
        raise HTTPException(status_code=400, detail="Ticket is already assigned")

    ticket.agent_id = current_user.id
    db.commit()
    db.refresh(ticket)

    return ticket