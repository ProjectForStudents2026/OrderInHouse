from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class RegisterRequest(BaseModel):
    username: str = Field(..., description="Уникальный логин", examples=["ivan"])
    password: str = Field(..., description="Пароль", examples=["secret123"])
    secret_key: str = Field(..., description="Ключ доступа к системе")
    fio: str = Field(..., description="ФИО жильца", examples=["Иванов Иван Иванович"])
    phone: str = Field(..., min_length=1, max_length=32, description="Телефон", examples=["+7 900 000-00-00"])
    email: str = Field(..., min_length=1, max_length=255, description="Электронная почта", examples=["ivan@example.com"])
    house_id: int = Field(..., description="Идентификатор дома из списка домов в управлении УК")
    entrance: str = Field(..., description="Номер подъезда", examples=["1"])
    apartment_number: str = Field(..., description="Номер квартиры", examples=["4"])
    floor: str = Field(..., description="Этаж", examples=["5"])
    agreement_accepted: bool = Field(False, description="Принятие пользовательского соглашения")


class LoginRequest(BaseModel):
    username: str = Field(..., description="Логин", examples=["ivan"])
    password: str = Field(..., description="Пароль", examples=["secret123"])
    secret_key: str = Field(..., description="Ключ доступа к системе")


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(..., description="Идентификатор пользователя")
    username: str = Field(..., description="Логин")
    role: str = Field(..., description="Роль: resident или admin")
    fio: str = Field(..., description="ФИО")
    house_id: int | None = Field(None, description="Идентификатор дома жильца")
    house_address: str | None = Field(None, description="Адрес дома жильца")
    entrance: str | None = Field(None, description="Номер подъезда")
    apartment_number: str | None = Field(None, description="Номер квартиры")
    floor: str | None = Field(None, description="Этаж")
    phone: str | None = Field(None, description="Телефон")
    email: str | None = Field(None, description="Электронная почта")
    email_verified: bool = Field(False, description="Почта подтверждена")
    avatar_url: str | None = Field(None, description="Ссылка на фото профиля")
    status: str = Field(..., description="Статус: pending, approved или rejected")
    agreement_accepted: bool = Field(..., description="Согласие с пользовательским соглашением")
    created_at: datetime = Field(..., description="Дата регистрации")


class ProfileUpdate(BaseModel):
    fio: str | None = Field(None, min_length=1, max_length=255, description="ФИО")
    phone: str | None = Field(None, max_length=32, description="Телефон")
    email: str | None = Field(None, max_length=255, description="Электронная почта")
    entrance: str | None = Field(None, max_length=16, description="Номер подъезда")
    apartment_number: str | None = Field(None, max_length=32, description="Номер квартиры")
    floor: str | None = Field(None, max_length=16, description="Этаж")


class PasswordChange(BaseModel):
    current_password: str = Field(..., description="Текущий пароль")
    new_password: str = Field(..., min_length=6, max_length=128, description="Новый пароль (не короче 6 символов)")


class EmailBindRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=255, description="Адрес электронной почты для привязки")


class EmailBindConfirm(BaseModel):
    email: str = Field(..., min_length=3, max_length=255, description="Адрес электронной почты")
    code: str = Field(..., min_length=6, max_length=6, description="6-значный код из письма")


class ForgotPasswordRequest(BaseModel):
    identifier: str = Field(..., min_length=1, max_length=255, description="Логин или привязанная электронная почта")
    secret_key: str = Field(..., description="Ключ доступа к системе")


class ResetPasswordRequest(BaseModel):
    identifier: str = Field(..., min_length=1, max_length=255, description="Логин или привязанная электронная почта")
    code: str = Field(..., min_length=6, max_length=6, description="6-значный код из письма")
    new_password: str = Field(..., min_length=6, max_length=128, description="Новый пароль (не короче 6 символов)")
    secret_key: str = Field(..., description="Ключ доступа к системе")


class HouseCreate(BaseModel):
    address: str = Field(..., description="Адрес дома", examples=["г. Пенза, ул. Приборостроителей, д. 3"])
    apartments_count: int = Field(0, ge=0, le=500, description="Количество квартир в доме")
    monthly_fee: int = Field(5000, gt=0, description="Ежемесячный взнос с квартиры, ₽")
    margin_percent: int = Field(5, ge=0, le=50, description="Фиксированная маржа УК, %")


class HouseOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(..., description="Идентификатор дома")
    address: str = Field(..., description="Адрес дома")


class HouseResponse(BaseModel):
    id: int = Field(..., description="Идентификатор дома")
    address: str = Field(..., description="Адрес дома")
    apartments_count: int = Field(..., description="Количество квартир")
    monthly_fee: int = Field(..., description="Ежемесячный взнос с квартиры, ₽")
    margin_percent: int = Field(..., description="Фиксированная маржа УК, %")
    residents_count: int = Field(0, description="Количество одобренных жильцов")
    treasury: int = Field(0, description="Баланс дома, ₽")


class AnnouncementCreate(BaseModel):
    house_id: int = Field(..., description="Идентификатор дома")
    title: str = Field(..., description="Заголовок объявления", examples=["Отключение холодной воды"])
    body: str = Field(..., description="Текст объявления", examples=["12 декабря с 9:00 до 13:00 отключение холодной воды."])
    expires_in_minutes: int | None = Field(
        None,
        ge=1,
        le=525600,
        description="Через сколько минут объявление удалится автоматически (None — бессрочно)",
    )


class AnnouncementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(..., description="Идентификатор объявления")
    house_id: int = Field(..., description="Идентификатор дома")
    title: str = Field(..., description="Заголовок")
    body: str = Field(..., description="Текст объявления")
    expires_at: datetime | None = Field(None, description="Момент автоматического удаления")
    created_at: datetime = Field(..., description="Дата публикации")


class PhotoResponse(BaseModel):
    id: int = Field(..., description="Идентификатор фото")
    url: str = Field(..., description="Ссылка на файл фото")


class ResidentResponse(BaseModel):
    id: int = Field(..., description="Идентификатор пользователя")
    username: str = Field(..., description="Логин")
    fio: str = Field(..., description="ФИО")
    house_id: int | None = Field(None, description="Идентификатор дома")
    house_address: str | None = Field(None, description="Адрес дома")
    entrance: str | None = Field(None, description="Номер подъезда")
    apartment_number: str | None = Field(None, description="Номер квартиры")
    floor: str | None = Field(None, description="Этаж")
    status: str = Field(..., description="Статус заявки: pending, approved или rejected")
    agreement_accepted: bool = Field(..., description="Согласие с пользовательским соглашением")
    created_at: datetime = Field(..., description="Дата регистрации")
    photos: list[PhotoResponse] = Field(default_factory=list, description="Фото документов, подтверждающих личность")


class ResidentStatusUpdate(BaseModel):
    status: Literal["approved", "rejected", "blocked"] = Field(..., description="Новый статус заявки")


class PersonalFinance(BaseModel):
    paid_this_month: int = Field(0, description="Фактически оплачено квартирой за текущий месяц, ₽")
    fio: str = Field(..., description="ФИО жильца")
    house_address: str | None = Field(None, description="Адрес дома")
    apartment_number: str | None = Field(None, description="Номер квартиры")
    monthly_fee: int = Field(0, description="Ежемесячный взнос дома, ₽")
    amount_due: int = Field(..., description="Сумма к оплате за текущий месяц, ₽")
    treasury: int = Field(..., description="Общий баланс дома, ₽")


class FinanceSummary(BaseModel):
    treasury: int = Field(..., description="Общий баланс дома, ₽")
    monthly_fee: int = Field(..., description="Ежемесячный взнос с квартиры, ₽")
    apartments_count: int = Field(..., description="Количество квартир в доме")
    margin_percent: int = Field(..., description="Фиксированная маржа УК, %")
    expected_monthly_income: int = Field(..., description="Ожидаемый доход за месяц, ₽")
    income_total: int = Field(..., description="Поступило платежей всего, ₽")
    expense_total: int = Field(..., description="Расходы по услугам, ₽")


class BudgetItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(..., description="Идентификатор услуги")
    house_id: int = Field(..., description="Идентификатор дома")
    name: str = Field(..., description="Название услуги")
    cost_price: int = Field(..., description="Себестоимость, ₽")
    margin: int = Field(..., description="Маржа подрядчика, ₽")
    total: int = Field(..., description="Итоговая стоимость, ₽")
    period: str = Field(..., description="Период")


class PaymentCreate(BaseModel):
    house_id: int = Field(..., description="Идентификатор дома")
    apartment_number: str = Field(..., description="Номер квартиры", examples=["4"])
    amount: int = Field(..., gt=0, description="Сумма платежа, ₽", examples=[5000])
    paid_at: date | None = Field(None, description="Дата платежа (по умолчанию — сегодня)")


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(..., description="Идентификатор платежа")
    house_id: int = Field(..., description="Идентификатор дома")
    apartment_number: str = Field(..., description="Номер квартиры")
    amount: int = Field(..., description="Сумма платежа, ₽")
    paid_at: date = Field(..., description="Дата платежа")
    created_at: datetime = Field(..., description="Дата внесения записи")


class WorkCreate(BaseModel):
    house_id: int = Field(..., description="Идентификатор дома")
    title: str = Field(..., description="Название работы", examples=["Замена ламп в подъезде"])
    planned_date: date = Field(..., description="Плановая дата")
    cost: int = Field(..., ge=0, description="Стоимость, ₽", examples=[1500])
    description: str = Field(..., description="Описание работы")


class WorkResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(..., description="Идентификатор работы")
    house_id: int = Field(..., description="Идентификатор дома")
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
    apartment_number: str | None = Field(None, description="Номер квартиры")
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


class ExecutorCreate(BaseModel):
    house_id: int = Field(..., description="Идентификатор дома")
    fio: str = Field(..., description="ФИО исполнителя", examples=["Петров Пётр Петрович"])
    phone: str | None = Field(None, description="Телефон", examples=["+7 900 000-00-00"])
    specialization: Literal["Сантехника", "Электрика", "Прочее"] = Field("Прочее", description="Специализация")
    status: Literal["active", "inactive"] = Field("active", description="Статус: active или inactive")


class ExecutorUpdate(BaseModel):
    fio: str | None = Field(None, description="ФИО исполнителя")
    phone: str | None = Field(None, description="Телефон")
    specialization: Literal["Сантехника", "Электрика", "Прочее"] | None = Field(None, description="Специализация")
    status: Literal["active", "inactive"] | None = Field(None, description="Статус: active или inactive")


class ExecutorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(..., description="Идентификатор исполнителя")
    house_id: int = Field(..., description="Идентификатор дома")
    fio: str = Field(..., description="ФИО исполнителя")
    phone: str | None = Field(None, description="Телефон")
    specialization: str = Field(..., description="Специализация")
    status: str = Field(..., description="Статус: active или inactive")
    created_at: datetime = Field(..., description="Дата добавления")


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(..., description="Идентификатор уведомления")
    title: str = Field(..., description="Заголовок")
    body: str = Field(..., description="Текст уведомления")
    type: str = Field(..., description="Тип: info, request, payment, announcement")
    is_read: bool = Field(..., description="Прочитано ли уведомление")
    created_at: datetime = Field(..., description="Дата создания")


class UnreadCount(BaseModel):
    count: int = Field(..., description="Количество непрочитанных уведомлений")


class CountResponse(BaseModel):
    count: int = Field(..., description="Количество")


class PayRequest(BaseModel):
    amount: int | None = Field(None, gt=0, description="Сумма к оплате, ₽ (по умолчанию — текущая задолженность)")


class ChatMessageCreate(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000, description="Текст сообщения")


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(..., description="Идентификатор сообщения")
    sender: str = Field(..., description="Отправитель: resident или admin")
    sender_name: str | None = Field(None, description="ФИО отправителя")
    text: str = Field(..., description="Текст сообщения")
    created_at: datetime = Field(..., description="Дата отправки")


class ChatContact(BaseModel):
    fio: str | None = Field(None, description="ФИО представителя УК")
    phone: str | None = Field(None, description="Телефон УК")
    email: str | None = Field(None, description="Электронная почта УК")


class ResidentChatResponse(BaseModel):
    status: str = Field("none", description="Статус чата: none, open или closed")
    messages: list[ChatMessageResponse] = Field(default_factory=list, description="Сообщения чата")
    contact: ChatContact = Field(default_factory=ChatContact, description="Контакты УК для связи")


class ChatThreadItem(BaseModel):
    thread_id: int = Field(..., description="Идентификатор чата")
    user_id: int = Field(..., description="Идентификатор жильца")
    fio: str = Field(..., description="ФИО жильца")
    apartment_number: str | None = Field(None, description="Номер квартиры")
    status: str = Field(..., description="Статус чата: open или closed")
    unread: int = Field(0, description="Непрочитанных сообщений от жильца")
    last_message: str | None = Field(None, description="Последнее сообщение")
    last_at: datetime | None = Field(None, description="Дата последнего сообщения")


class AdminChatResponse(BaseModel):
    thread_id: int = Field(..., description="Идентификатор чата")
    user_id: int = Field(..., description="Идентификатор жильца")
    fio: str = Field(..., description="ФИО жильца")
    apartment_number: str | None = Field(None, description="Номер квартиры")
    status: str = Field(..., description="Статус чата: open или closed")
    messages: list[ChatMessageResponse] = Field(default_factory=list, description="Сообщения чата")


class AdminChatCreate(BaseModel):
    user_id: int = Field(..., description="Идентификатор жильца, которому пишем")
    text: str = Field(..., min_length=1, max_length=2000, description="Текст сообщения")
