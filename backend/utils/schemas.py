from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class RegisterRequest(BaseModel):
    username: str = Field(..., description="Уникальный логин", examples=["ivan"])
    password: str = Field(..., description="Пароль", examples=["secret123"])
    fio: str = Field(..., description="ФИО жильца", examples=["Иванов Иван Иванович"])
    city: str = Field(..., description="Город", examples=["Пенза"])
    street: str = Field(..., description="Улица", examples=["Приборостроителей"])
    house_number: str = Field(..., description="Номер дома", examples=["3"])
    entrance: str = Field(..., description="Номер подъезда", examples=["1"])
    apartment_number: str = Field(..., description="Номер квартиры", examples=["4"])
    floor: str = Field(..., description="Этаж", examples=["5"])
    agreement_accepted: bool = Field(False, description="Принятие пользовательского соглашения")


class LoginRequest(BaseModel):
    username: str = Field(..., description="Логин", examples=["ivan"])
    password: str = Field(..., description="Пароль", examples=["secret123"])


class TokenResponse(BaseModel):
    access_token: str = Field(..., description="JWT-токен доступа")
    token_type: str = Field("bearer", description="Тип токена")


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(..., description="Идентификатор пользователя")
    username: str = Field(..., description="Логин")
    role: str = Field(..., description="Роль: resident или admin")
    fio: str = Field(..., description="ФИО")
    city: str = Field(..., description="Город")
    street: str = Field(..., description="Улица")
    house_number: str = Field(..., description="Номер дома")
    entrance: str = Field(..., description="Номер подъезда")
    apartment_number: str = Field(..., description="Номер квартиры")
    floor: str = Field(..., description="Этаж")
    status: str = Field(..., description="Статус: pending, approved или rejected")
    agreement_accepted: bool = Field(..., description="Согласие с пользовательским соглашением")
    created_at: datetime = Field(..., description="Дата регистрации")
