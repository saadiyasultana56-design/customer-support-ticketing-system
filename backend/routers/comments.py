from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import User, Comment
from schemas import CommentCreate, CommentResponse
from services.ticket_service import get_ticket_by_id
from services.auth_service import get_current_user, require_permission

router = APIRouter(
    prefix="/api/comments",
    tags=["Comments"]
)


# Add a comment or reply to a ticket
@router.post("/{ticket_id}", response_model=CommentResponse)
def add_comment(
    ticket_id: int,
    comment_data: CommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("ticket:reply"))
):
    ticket = get_ticket_by_id(db, ticket_id)

    # Customers can reply only to their own tickets
    if current_user.role.name == "customer":
        if ticket.customer_id != current_user.id:
            raise HTTPException(status_code=403, detail="Access denied")

    # Agents can reply only to tickets assigned to them
    elif current_user.role.name == "support agent":
        if ticket.agent_id != current_user.id:
            raise HTTPException(status_code=403, detail="Access denied")

    comment = Comment(
        message=comment_data.message,
        ticket_id=ticket_id,
        author_id=current_user.id
    )

    db.add(comment)
    db.commit()
    db.refresh(comment)

    return comment


# Get comments for a ticket
@router.get("/{ticket_id}", response_model=list[CommentResponse])
def get_ticket_comments(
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

    return (
        db.query(Comment)
        .filter(Comment.ticket_id == ticket_id)
        .order_by(Comment.created_at.asc())
        .all()
    )