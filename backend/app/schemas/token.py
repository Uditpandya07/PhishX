from pydantic import BaseModel, Field

class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str

class GoogleFinish(BaseModel):
    code: str = Field(max_length=2000)
    verifier: str = Field(min_length=43, max_length=128)

class TokenPayload(BaseModel):
    sub: str
    type: str
