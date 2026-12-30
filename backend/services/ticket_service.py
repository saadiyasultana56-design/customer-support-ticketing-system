from sqlalchemy.orm import Session
from fastapi import HTTPException
from models import Ticket
from datetime import datetime, timezone


def generate_ticket_number(db: Session):
    last_ticket = db.query(Ticket).order_by(Ticket.id.desc()).first()

    if last_ticket:
        next_id = last_ticket.id + 1
    else:
        next_id = 1

    return f"TKT-{next_id:05d}"


def create_ticket(db: Session, ticket_data, customer_id: int):
    ticket = Ticket(
        ticket_number=generate_ticket_number(db),
        subject=ticket_data.subject,
        description=ticket_data.description,
        category=ticket_data.category,
        priority=ticket_data.priority,
        customer_id=customer_id
    )

    db.add(ticket)
    db.commit()
    db.refresh(ticket)

    return ticket


def get_customer_tickets(db: Session, customer_id: int):
    return (
        db.query(Ticket)
        .filter(Ticket.customer_id == customer_id)
        .order_by(Ticket.created_at.desc())
        .all()
    )


def get_all_tickets(db: Session):
    return db.query(Ticket).order_by(Ticket.created_at.desc()).all()


def get_ticket_by_id(db: Session, ticket_id: int):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()

    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    return ticket


def update_ticket(db: Session, ticket_id: int, update_data):
    ticket = get_ticket_by_id(db, ticket_id)

    update_values = update_data.model_dump(exclude_unset=True)

    for field, value in update_values.items():
        setattr(ticket, field, value)

    ticket.updated_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(ticket)

    return ticket


def assign_ticket(db: Session, ticket_id: int, agent_id: int):
    ticket = get_ticket_by_id(db, ticket_id)

    ticket.agent_id = agent_id

    db.commit()
    db.refresh(ticket)

    return ticket