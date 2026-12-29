from datetime import datetime, timedelta, timezone
from django.conf import settings
from rest_framework.permissions import BasePermission
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed
from mongoengine.errors import DoesNotExist
from .models import User, RefreshSession
import jwt, uuid


def generate_access_token(user):

    now = datetime.now(timezone.utc)

    payload = {
        "user_id": str(user.id),
        "username": user.username,
        "role": user.role,
        "type": "access",
        "iat": now,
        "exp": now + settings.JWT_ACCESS_TOKEN_LIFETIME,
        "jti": str(uuid.uuid4()),
    }

    return jwt.encode(
        payload,
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM
    )


def generate_refresh_token(user):

    now = datetime.now(timezone.utc)
    expires_at = now + settings.JWT_REFRESH_TOKEN_LIFETIME
    jti = str(uuid.uuid4())

    payload = {
        "user_id": str(user.id),
        "type": "refresh",
        "iat": now,
        "exp": expires_at,
        "jti": jti,
    }

    token = jwt.encode(
        payload,
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM
    )

    RefreshSession(
        jti=jti,
        user_id=str(user.id),
        expires_at=expires_at
    ).save()

    return token


class JWTAuthentication(BaseAuthentication):

    def authenticate(self, request):

        auth_header = request.headers.get("Authorization")

        if not auth_header:
            return None

        try:
            scheme, token = auth_header.split()

            if scheme.lower() != "bearer":
                raise AuthenticationFailed("Invalid authentication scheme.")

            payload = jwt.decode(
                token,
                settings.JWT_SECRET_KEY,
                algorithms=[settings.JWT_ALGORITHM]
            )

            if payload.get("type") != "access":
                raise AuthenticationFailed("Invalid access token.")

            user = User.objects(id=payload["user_id"]).first()

            if not user:
                raise AuthenticationFailed("User not found.")

            if not user.is_active:
                raise AuthenticationFailed("Account is inactive.")

            return (user, payload)

        except jwt.ExpiredSignatureError:
            raise AuthenticationFailed("Access token expired.")

        except jwt.InvalidTokenError:
            raise AuthenticationFailed("Invalid token.")

        except ValueError:
            raise AuthenticationFailed("Invalid authorization header.")

    def authenticate_header(self, request):
        return "Bearer"

def decode_refresh_token(token):

    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM]
        )

        if payload.get("type") != "refresh":
            raise AuthenticationFailed("Invalid refresh token.")

        return payload

    except jwt.ExpiredSignatureError:
        raise AuthenticationFailed("Refresh token expired.")

    except jwt.InvalidTokenError:
        raise AuthenticationFailed("Invalid refresh token.")

class IsAdminRole(BasePermission):
    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role.lower() == "admin"
        )