from datetime import date, datetime
from typing import Literal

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


class AnnouncementCreate(BaseModel):
    title: str = Field(..., description="Заголовок объявления", examples=["Отключение холодной воды"])
    body: str = Field(..., description="Текст объявления", examples=["12 декабря с 9:00 до 13:00 отключение холодной воды."])


class AnnouncementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(..., description="Идентификатор объявления")
    title: str = Field(..., description="Заголовок")
    body: str = Field(..., description="Текст объявления")
    created_at: datetime = Field(..., description="Дата публикации")


class PhotoResponse(BaseModel):
    id: int = Field(..., description="Идентификатор фото")
    url: str = Field(..., description="Ссылка на файл фото")


class ResidentResponse(BaseModel):
    id: int = Field(..., description="Идентификатор пользователя")
    username: str = Field(..., description="Логин")
    fio: str = Field(..., description="ФИО")
    city: str = Field(..., description="Город")
    street: str = Field(..., description="Улица")
    house_number: str = Field(..., description="Номер дома")
    entrance: str = Field(..., description="Номер подъезда")
    apartment_number: str = Field(..., description="Номер квартиры")
    floor: str = Field(..., description="Этаж")
    status: str = Field(..., description="Статус заявки: pending, approved или rejected")
    agreement_accepted: bool = Field(..., description="Согласие с пользовательским соглашением")
    created_at: datetime = Field(..., description="Дата регистрации")
    photos: list[PhotoResponse] = Field(default_factory=list, description="Фото документов, подтверждающих личность")


class ResidentStatusUpdate(BaseModel):
    status: Literal["approved", "rejected"] = Field(..., description="Новый статус заявки")


class PersonalFinance(BaseModel):
    fio: str = Field(..., description="ФИО жильца")
    city: str = Field(..., description="Город")
    street: str = Field(..., description="Улица")
    house_number: str = Field(..., description="Номер дома")
    apartment_number: str = Field(..., description="Номер квартиры")
    amount_due: int = Field(..., description="Сумма к оплате за текущий месяц, ₽")
    treasury: int = Field(..., description="Общая казна дома, ₽")


class FinanceSummary(BaseModel):
    treasury: int = Field(..., description="Общая казна дома, ₽")
    monthly_fee: int = Field(..., description="Ежемесячный взнос с квартиры, ₽")
    apartments_count: int = Field(..., description="Количество квартир в доме")
    margin_percent: int = Field(..., description="Фиксированная маржа УК, %")
    expected_monthly_income: int = Field(..., description="Ожидаемый доход за месяц, ₽")
    income_total: int = Field(..., description="Поступило платежей всего, ₽")
    expense_total: int = Field(..., description="Расходы по услугам, ₽")


class BudgetItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(..., description="Идентификатор услуги")
    name: str = Field(..., description="Название услуги")
    cost_price: int = Field(..., description="Себестоимость, ₽")
    margin: int = Field(..., description="Маржа подрядчика, ₽")
    total: int = Field(..., description="Итоговая стоимость, ₽")
    period: str = Field(..., description="Период")


class PaymentCreate(BaseModel):
    apartment_number: str = Field(..., description="Номер квартиры", examples=["4"])
    amount: int = Field(..., gt=0, description="Сумма платежа, ₽", examples=[5000])
    paid_at: date | None = Field(None, description="Дата платежа (по умолчанию — сегодня)")


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(..., description="Идентификатор платежа")
    apartment_number: str = Field(..., description="Номер квартиры")
    amount: int = Field(..., description="Сумма платежа, ₽")
    paid_at: date = Field(..., description="Дата платежа")
    created_at: datetime = Field(..., description="Дата внесения записи")


class WorkCreate(BaseModel):
    title: str = Field(..., description="Название работы", examples=["Замена ламп в подъезде"])
    planned_date: date = Field(..., description="Плановая дата")
    cost: int = Field(..., ge=0, description="Стоимость, ₽", examples=[1500])
    description: str = Field(..., description="Описание работы")


class WorkResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(..., description="Идентификатор работы")
    title: str = Field(..., description="Название работы")
    planned_date: date = Field(..., description="Плановая дата")
    cost: int = Field(..., description="Стоимость, ₽")
    description: str = Field(..., description="Описание")
    status: str = Field(..., description="Статус: planned или completed")
    created_at: datetime = Field(..., description="Дата создания")


class WorkStatusUpdate(BaseModel):
    status: Literal["planned", "completed"] = Field(..., description="Статус работы: planned или completed")


class RequestCreate(BaseModel):
    category: Literal["Сантехника", "Электрика", "Прочее"] = Field(..., description="Категория проблемы")
    request_type: Literal["emergency", "planned"] = Field("planned", description="Тип: emergency или planned")
    description: str = Field(..., description="Описание проблемы")


class RequestUpdate(BaseModel):
    status: Literal["in_progress", "done"] | None = Field(None, description="Новый статус заявки")
    executor: str | None = Field(None, description="Исполнитель")


class RequestResponse(BaseModel):
    id: int = Field(..., description="Идентификатор заявки")
    fio: str = Field(..., description="ФИО жильца")
    apartment_number: str = Field(..., description="Номер квартиры")
    category: str = Field(..., description="Категория проблемы")
    request_type: str = Field(..., description="Тип: emergency или planned")
    description: str = Field(..., description="Описание проблемы")
    status: str = Field(..., description="Статус: sent, in_progress или done")
    executor: str | None = Field(None, description="Исполнитель")
    created_at: datetime = Field(..., description="Дата создания")
    updated_at: datetime = Field(..., description="Дата обновления")


class BotRequest(BaseModel):
    question: str = Field(..., description="Вопрос жильца", examples=["Сколько денег в кассе?"])


class BotResponse(BaseModel):
    answer: str = Field(..., description="Ответ бота")
