import datetime
from pydantic import BaseModel, Field, ConfigDict, field_validator


class ChatMessageRequest(BaseModel):
    message: str = Field(..., min_length=2, max_length=3000)

    @field_validator("message")
    @classmethod
    def validate_message(cls, v: str) -> str:
        stripped = v.strip()
        if len(stripped) < 2:
            raise ValueError("Message cannot be empty.")
        return stripped


class ChatMessageOut(BaseModel):
    id: int
    role: str
    content: str
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)


class ChatResponseOut(BaseModel):
    user_message: ChatMessageOut
    assistant_message: ChatMessageOut
