"""Idempotent seed script for FINNOVA demonstration accounts and transactions."""

import sys
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models.merchant import Merchant
from app.models.transaction import PaymentMethod, RiskLevel, Transaction, TransactionStatus
from app.models.user import User, UserRole


def _get_or_create_user(
    db, *, name: str, email: str, password: str, role: UserRole
) -> tuple[User, bool]:
    existing = db.query(User).filter(User.email == email.lower()).first()
    if existing:
        return existing, False
    user = User(
        name=name,
        email=email.lower(),
        password_hash=hash_password(password),
        role=role,
    )
    db.add(user)
    db.flush()
    return user, True


def _get_or_create_merchant(
    db, *, name: str, email: str, password: str, business_name: str, category: str
) -> Merchant:
    user, _ = _get_or_create_user(
        db, name=name, email=email, password=password, role=UserRole.MERCHANT
    )
    merchant = db.query(Merchant).filter(Merchant.user_id == user.id).first()
    if merchant:
        return merchant
    merchant = Merchant(
        user_id=user.id,
        business_name=business_name,
        category=category,
    )
    db.add(merchant)
    db.flush()
    return merchant


def seed() -> None:
    settings = get_settings()
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # 1. Admin account
        admin, created = _get_or_create_user(
            db,
            name=settings.SEED_ADMIN_NAME,
            email=settings.SEED_ADMIN_EMAIL,
            password=settings.SEED_ADMIN_PASSWORD,
            role=UserRole.ADMIN,
        )
        print(f"Admin: {admin.email} ({'created' if created else 'exists'})")

        # 2. Demo customers
        customers_spec = [
            ("Aarav Sharma", "customer@finnova.edu", "Customer@2026"),
            ("Priya Nair", "priya.nair@finnova.edu", "Customer@2026"),
            ("Rohan Mehta", "rohan.mehta@finnova.edu", "Customer@2026"),
            ("Sneha Kulkarni", "sneha.k@finnova.edu", "Customer@2026"),
        ]
        customers = []
        for name, email, pw in customers_spec:
            u, c = _get_or_create_user(db, name=name, email=email, password=pw, role=UserRole.CUSTOMER)
            customers.append(u)
            print(f"Customer: {u.email} ({'created' if c else 'exists'})")

        # 3. Demo merchants
        merchants_spec = [
            ("Vikram Rao", "merchant@finnova.edu", "Merchant@2026", "NovaMart Electronics", "Electronics"),
            ("Kavita Deshmukh", "campusbrew@finnova.edu", "Merchant@2026", "CampusBrew Cafe", "Food & Beverage"),
            ("Arjun Kapoor", "edubooks@finnova.edu", "Merchant@2026", "EduBooks Store", "Education"),
            ("Meera Iyer", "swifttransit@finnova.edu", "Merchant@2026", "SwiftTransit Mobility", "Travel & Transit"),
            ("Siddharth Jain", "cloudgrid@finnova.edu", "Merchant@2026", "CloudGrid Hosting", "Software & Cloud"),
        ]
        merchants = []
        for name, email, pw, biz, cat in merchants_spec:
            m = _get_or_create_merchant(
                db, name=name, email=email, password=pw, business_name=biz, category=cat
            )
            merchants.append(m)
            print(f"Merchant: {m.business_name} ({email})")

        # 4. Demo transactions (only seed if empty so re-running never duplicates)
        existing_txn_count = db.query(Transaction).count()
        if existing_txn_count > 0:
            db.commit()
            print(f"Transactions table already has {existing_txn_count} rows — skipping sample transactions.")
            return

        now = datetime.now(timezone.utc)
        # (txn_id, cust_idx, merch_idx, amount, method, status, score, level, reason, ref, days_ago, mins_ago)
        sample_rows = [
            ("FNV-DEMO-1001", 0, 1, "420.00", PaymentMethod.UPI, TransactionStatus.SUCCESS, 0, RiskLevel.LOW, "No suspicious patterns detected. Transaction passed all rule checks.", "aarav@finnova", 13, 180),
            ("FNV-DEMO-1002", 1, 2, "1850.00", PaymentMethod.CARD, TransactionStatus.SUCCESS, 0, RiskLevel.LOW, "No suspicious patterns detected. Transaction passed all rule checks.", "VISA •••• 4242", 13, 95),
            ("FNV-DEMO-1003", 2, 0, "14999.00", PaymentMethod.CARD, TransactionStatus.SUCCESS, 0, RiskLevel.LOW, "No suspicious patterns detected. Transaction passed all rule checks.", "MASTERCARD •••• 8812", 12, 240),
            ("FNV-DEMO-1004", 3, 3, "680.50", PaymentMethod.WALLET, TransactionStatus.SUCCESS, 0, RiskLevel.LOW, "No suspicious patterns detected. Transaction passed all rule checks.", "Finnova Demo Wallet", 12, 110),
            ("FNV-DEMO-1005", 0, 2, "2390.00", PaymentMethod.UPI, TransactionStatus.FAILED, 10, RiskLevel.LOW, "Recent failed attempt detected within the last 15 minutes.", "aarav@finnova", 11, 310),
            ("FNV-DEMO-1006", 0, 2, "2390.00", PaymentMethod.UPI, TransactionStatus.SUCCESS, 10, RiskLevel.LOW, "Recent failed attempt detected within the last 15 minutes.", "aarav@finnova", 11, 305),
            ("FNV-DEMO-1007", 1, 4, "4200.00", PaymentMethod.CARD, TransactionStatus.SUCCESS, 0, RiskLevel.LOW, "No suspicious patterns detected. Transaction passed all rule checks.", "RUPAY •••• 1039", 10, 420),
            ("FNV-DEMO-1008", 2, 1, "315.00", PaymentMethod.UPI, TransactionStatus.PENDING, 0, RiskLevel.LOW, "No suspicious patterns detected. Transaction passed all rule checks.", "rohan@finnova", 10, 130),
            ("FNV-DEMO-1009", 0, 0, "28500.00", PaymentMethod.CARD, TransactionStatus.SUCCESS, 25, RiskLevel.LOW, "Unusually high transaction amount (₹28,500.00 >= ₹25,000).", "VISA •••• 5590", 9, 260),
            ("FNV-DEMO-1010", 3, 0, "12450.00", PaymentMethod.UPI, TransactionStatus.SUCCESS, 0, RiskLevel.LOW, "No suspicious patterns detected. Transaction passed all rule checks.", "sneha@finnova", 9, 90),
            ("FNV-DEMO-1011", 1, 3, "1540.00", PaymentMethod.WALLET, TransactionStatus.SUCCESS, 0, RiskLevel.LOW, "No suspicious patterns detected. Transaction passed all rule checks.", "CampusPay Demo", 8, 220),
            ("FNV-DEMO-1012", 2, 4, "32000.00", PaymentMethod.CARD, TransactionStatus.FAILED, 35, RiskLevel.MEDIUM, "Unusually high transaction amount (₹32,000.00 >= ₹25,000). Recent failed attempt detected within the last 15 minutes.", "VISA •••• 7741", 8, 200),
            ("FNV-DEMO-1013", 2, 4, "32000.00", PaymentMethod.UPI, TransactionStatus.PENDING, 50, RiskLevel.MEDIUM, "Unusually high transaction amount (₹32,000.00 >= ₹25,000). Rapid succession: previous transaction occurred 35s ago (< 60s).", "rohan@finnova", 8, 199),
            ("FNV-DEMO-1014", 0, 1, "540.00", PaymentMethod.WALLET, TransactionStatus.SUCCESS, 0, RiskLevel.LOW, "No suspicious patterns detected. Transaction passed all rule checks.", "Finnova Demo Wallet", 7, 300),
            ("FNV-DEMO-1015", 3, 2, "1299.00", PaymentMethod.UPI, TransactionStatus.SUCCESS, 0, RiskLevel.LOW, "No suspicious patterns detected. Transaction passed all rule checks.", "sneha@finnova", 7, 150),
            ("FNV-DEMO-1016", 1, 0, "45999.00", PaymentMethod.CARD, TransactionStatus.SUCCESS, 25, RiskLevel.LOW, "Unusually high transaction amount (₹45,999.00 >= ₹25,000).", "MASTERCARD •••• 3318", 6, 400),
            ("FNV-DEMO-1017", 0, 3, "890.00", PaymentMethod.UPI, TransactionStatus.SUCCESS, 0, RiskLevel.LOW, "No suspicious patterns detected. Transaction passed all rule checks.", "aarav@finnova", 6, 180),
            ("FNV-DEMO-1018", 2, 0, "84500.00", PaymentMethod.CARD, TransactionStatus.FAILED, 70, RiskLevel.HIGH, "Very high transaction amount (₹84,500.00 >= ₹75,000). Rapid succession: previous transaction occurred 22s ago (< 60s).", "VISA •••• 9901", 5, 290),
            ("FNV-DEMO-1019", 3, 1, "760.00", PaymentMethod.UPI, TransactionStatus.SUCCESS, 0, RiskLevel.LOW, "No suspicious patterns detected. Transaction passed all rule checks.", "sneha@finnova", 5, 110),
            ("FNV-DEMO-1020", 1, 4, "5600.00", PaymentMethod.UPI, TransactionStatus.SUCCESS, 0, RiskLevel.LOW, "No suspicious patterns detected. Transaction passed all rule checks.", "priya@finnova", 4, 340),
            ("FNV-DEMO-1021", 0, 4, "7999.00", PaymentMethod.WALLET, TransactionStatus.PENDING, 0, RiskLevel.LOW, "No suspicious patterns detected. Transaction passed all rule checks.", "Finnova Demo Wallet", 4, 160),
            ("FNV-DEMO-1022", 2, 2, "2150.00", PaymentMethod.CARD, TransactionStatus.SUCCESS, 0, RiskLevel.LOW, "No suspicious patterns detected. Transaction passed all rule checks.", "RUPAY •••• 6204", 3, 270),
            ("FNV-DEMO-1023", 3, 0, "92000.00", PaymentMethod.CARD, TransactionStatus.PENDING, 75, RiskLevel.HIGH, "Very high transaction amount (₹92,000.00 >= ₹75,000). High velocity: 4 transactions within 5 minutes.", "MASTERCARD •••• 4011", 3, 120),
            ("FNV-DEMO-1024", 1, 1, "485.00", PaymentMethod.UPI, TransactionStatus.SUCCESS, 0, RiskLevel.LOW, "No suspicious patterns detected. Transaction passed all rule checks.", "priya@finnova", 2, 240),
            ("FNV-DEMO-1025", 0, 0, "18750.00", PaymentMethod.UPI, TransactionStatus.SUCCESS, 0, RiskLevel.LOW, "No suspicious patterns detected. Transaction passed all rule checks.", "aarav@finnova", 2, 130),
            ("FNV-DEMO-1026", 0, 1, "610.00", PaymentMethod.WALLET, TransactionStatus.SUCCESS, 0, RiskLevel.LOW, "No suspicious patterns detected. Transaction passed all rule checks.", "Finnova Demo Wallet", 1, 310),
            ("FNV-DEMO-1027", 2, 3, "1980.00", PaymentMethod.UPI, TransactionStatus.FAILED, 35, RiskLevel.MEDIUM, "Repeated failures: 2 failed attempts in the last 15 minutes. Recent failed attempt detected within the last 15 minutes.", "rohan@finnova", 1, 190),
            ("FNV-DEMO-1028", 1, 2, "3450.00", PaymentMethod.CARD, TransactionStatus.SUCCESS, 0, RiskLevel.LOW, "No suspicious patterns detected. Transaction passed all rule checks.", "VISA •••• 4242", 1, 75),
            ("FNV-DEMO-1029", 3, 4, "8990.00", PaymentMethod.UPI, TransactionStatus.SUCCESS, 0, RiskLevel.LOW, "No suspicious patterns detected. Transaction passed all rule checks.", "sneha@finnova", 0, 210),
            ("FNV-DEMO-1030", 0, 0, "34200.00", PaymentMethod.CARD, TransactionStatus.SUCCESS, 25, RiskLevel.LOW, "Unusually high transaction amount (₹34,200.00 >= ₹25,000).", "VISA •••• 5590", 0, 120),
            ("FNV-DEMO-1031", 1, 0, "78500.00", PaymentMethod.UPI, TransactionStatus.PENDING, 60, RiskLevel.HIGH, "Very high transaction amount (₹78,500.00 >= ₹75,000). Elevated velocity: 3 transactions within 5 minutes.", "priya@finnova", 0, 65),
            ("FNV-DEMO-1032", 0, 2, "1250.00", PaymentMethod.UPI, TransactionStatus.SUCCESS, 0, RiskLevel.LOW, "No suspicious patterns detected. Transaction passed all rule checks.", "aarav@finnova", 0, 35),
        ]

        for row in sample_rows:
            (
                txn_id,
                cust_idx,
                merch_idx,
                amount,
                method,
                status,
                score,
                level,
                reason,
                ref,
                days_ago,
                mins_ago,
            ) = row
            created_at = now - timedelta(days=days_ago, minutes=mins_ago)
            db.add(
                Transaction(
                    transaction_id=txn_id,
                    customer_id=customers[cust_idx].id,
                    merchant_id=merchants[merch_idx].id,
                    amount=Decimal(amount),
                    payment_method=method,
                    status=status,
                    risk_score=score,
                    risk_level=level,
                    risk_reason=reason,
                    payment_reference=ref,
                    created_at=created_at,
                )
            )

        db.commit()
        print(f"Seeded {len(sample_rows)} realistic demo transactions successfully.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
