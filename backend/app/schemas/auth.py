from pydantic import BaseModel, ConfigDict, EmailStr
from typing import Optional
from datetime import datetime


class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    role: Optional[str] = "user"


class UserCreate(UserBase):
    password: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserPreferenceUpdate(BaseModel):
    theme: Optional[str] = None
    high_contrast: Optional[bool] = None
    font_scale: Optional[str] = None
    dyslexia_font: Optional[bool] = None
    simplified_mode: Optional[bool] = None
    voice_navigation: Optional[bool] = None
    tts_enabled: Optional[bool] = None
    tts_rate: Optional[str] = None
    demo_mode: Optional[bool] = None


class UserPreferenceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    theme: str
    high_contrast: bool
    font_scale: str
    dyslexia_font: bool
    simplified_mode: bool
    voice_navigation: bool
    tts_enabled: bool
    tts_rate: str
    demo_mode: bool


class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    is_active: bool
    created_at: datetime
    preferences: Optional[UserPreferenceResponse] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
