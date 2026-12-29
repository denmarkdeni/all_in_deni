from rest_framework.response import Response
from rest_framework.decorators import api_view , permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.exceptions import AuthenticationFailed
from rest_framework import status
from django.conf import settings
from .models import User, Batch, Quiz, Question, QuizAttempt, RefreshSession
from .serializers import (
    UserSerializer, UserProfileSerializer, BatchSerializer, QuizSerializer, QuizListSerializer,
    QuizAttemptSerializer, QuizAttemptResultSerializer, QuestionSerializer
)
from .authentication import (
    generate_access_token , generate_refresh_token , decode_refresh_token,
    IsAdminRole
)
from datetime import datetime, timedelta, timezone
from bson import ObjectId
from bson.errors import InvalidId

@api_view(['POST'])
@permission_classes([AllowAny])
def register_user(request):
    serializer = UserSerializer(data=request.data)
    if serializer.is_valid():
        # Check if username/email already exists
        if User.objects(username=serializer.validated_data['username']).first():
            return Response({'error': 'Username already exists'}, status=status.HTTP_400_BAD_REQUEST)
        if User.objects(email=serializer.validated_data['email']).first():
            return Response({'error': 'Email already exists'}, status=status.HTTP_400_BAD_REQUEST)

        serializer.save()
        return Response({"success": True, 'message': 'Registration successful'}, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([AllowAny])
def login_user(request):
    username = request.data.get('username')
    password = request.data.get('password')

    if not username or not password:
        return Response(
            {"message": "Username and password are required."},
            status=status.HTTP_400_BAD_REQUEST
        )

    user = User.objects(username=username).first()

    if not user or not user.check_password(password):
        return Response(
            {"message": "Invalid username or password."},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    if not user.is_active:
        return Response(
            {"message": "Your account is inactive."},
            status=status.HTTP_403_FORBIDDEN
        )

    access_token = generate_access_token(user)
    refresh_token = generate_refresh_token(user)

    response = Response({
        "success": True,
        "message": "Login successful",
        "access": access_token,
        "user": {
            "id": str(user.id),
            "username": user.username,
            "email": user.email,
            "role": user.role,
            "full_name": user.full_name
        }
    })

    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        secure=not settings.DEBUG,
        samesite="Lax",
        max_age=7 * 24 * 60 * 60,
        path="/api/quizmaster/"
    )

    return response

@api_view(['POST'])
@permission_classes([AllowAny])
def refresh_token(request):

    token = request.COOKIES.get("refresh_token")

    if not token:
        return Response(
            {"message": "Refresh token missing."},
            status=status.HTTP_401_UNAUTHORIZED
        )

    try:
        payload = decode_refresh_token(token)

        user = User.objects(id=payload["user_id"]).first()

        if not user or not user.is_active:
            raise AuthenticationFailed("Invalid user.")

        # Atomically revoke the old token.
        # Only one request can successfully use it.
        session = RefreshSession.objects(
            jti=payload["jti"],
            user_id=str(user.id),
            revoked=False,
            expires_at__gt=datetime.now(timezone.utc)
        ).modify(
            new=True,
            set__revoked=True
        )

        if not session:
            raise AuthenticationFailed(
                "Refresh token already used or revoked."
            )

        new_access = generate_access_token(user)
        new_refresh = generate_refresh_token(user)

        response = Response({
            "success": True,
            "access": new_access
        })

        response.set_cookie(
            key="refresh_token",
            value=new_refresh,
            httponly=True,
            secure=not settings.DEBUG,
            samesite="Lax",
            max_age=7 * 24 * 60 * 60,
            path="/api/auth/"
        )

        return response

    except AuthenticationFailed as error:
        response = Response(
            {"message": str(error)},
            status=status.HTTP_401_UNAUTHORIZED
        )

        response.delete_cookie(
            "refresh_token",
            path="/api/auth/"
        )
        return response

@api_view(['POST'])
@permission_classes([AllowAny])
def logout_user(request):

    token = request.COOKIES.get("refresh_token")

    response = Response({
        "success": True,
        "message": "Logged out successfully."
    })

    # Delete cookie regardless of token validity.
    response.delete_cookie(
        key="refresh_token",
        path="/api/quizmaster/",
        samesite="Lax"
    )

    if not token:
        return response

    try:
        payload = decode_refresh_token(token)

        RefreshSession.objects(
            jti=payload["jti"],
            revoked=False
        ).update_one(
            set__revoked=True
        )

    except AuthenticationFailed:
        pass

    return response

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def current_user(request):

    user = request.user

    return Response({
        "success": True,
        "user": {
            "id": str(user.id),
            "username": user.username,
            "email": user.email,
            "role": user.role,
            "full_name": user.full_name,
        }
    })

# ==================== USER PROFILE MANAGEMENT ====================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_user_profile(request):
    """Get user profile information"""

    user = request.user
    
    profile_data = {
        'username': user.username,
        'email': user.email,
        'role': user.role,
        'batch': user.batch or '',
        'full_name': user.full_name or '',
        'education': user.education or '',
        'other_info': user.other_info or '',
        'created_at': user.created_at.isoformat() if user.created_at else None,
    }
    
    return Response({"success": True, "profile": profile_data})


@api_view(['PUT', 'PATCH'])
@permission_classes([IsAuthenticated])
def update_user_profile(request):
    """Update user profile information"""
    
    user = request.user

    serializer = UserProfileSerializer(data=request.data, partial=True)
    if serializer.is_valid():
        # Update allowed fields
        if 'email' in serializer.validated_data:
            # Check if email is already taken by another user
            existing_user = User.objects(email=serializer.validated_data['email']).first()
            if existing_user and existing_user.id != user.id:
                return Response(
                    {'error': 'Email already exists'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            user.email = serializer.validated_data['email']
        
        if 'batch' in serializer.validated_data:
            user.batch = serializer.validated_data['batch']
        
        if 'full_name' in serializer.validated_data:
            user.full_name = serializer.validated_data['full_name']
        
        if 'education' in serializer.validated_data:
            user.education = serializer.validated_data['education']
        
        if 'other_info' in serializer.validated_data:
            user.other_info = serializer.validated_data['other_info']
        
        user.save()
        
        profile_data = {
            'username': user.username,
            'email': user.email,
            'role': user.role,
            'batch': user.batch or '',
            'full_name': user.full_name or '',
            'education': user.education or '',
            'other_info': user.other_info or '',
            'created_at': user.created_at.isoformat() if user.created_at else None,
        }
        
        return Response({
            "success": True,
            "message": "Profile updated successfully",
            "profile": profile_data
        })
    
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ==================== BATCH MANAGEMENT ====================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_batches(request):
    """List all batches"""
    batches = Batch.objects(is_active=True).order_by('-created_at')
    serializer = BatchSerializer(batches, many=True)
    return Response({"success": True, "batches": serializer.data})


@api_view(['POST'])
@permission_classes([IsAdminRole])
def create_batch(request):
    """Create a new batch (Admin only)"""
    serializer = BatchSerializer(data=request.data)
    if serializer.is_valid():
        batch_code = serializer.validated_data['batch_code']
        if Batch.objects(batch_code=batch_code).first():
            return Response(
                {'error': 'Batch with this code already exists'},
                status=status.HTTP_400_BAD_REQUEST
            )
        batch = Batch(**serializer.validated_data)
        batch.save()
        return Response(
            {"success": True, "message": "Batch created successfully", "batch": BatchSerializer(batch).data},
            status=status.HTTP_201_CREATED
        )
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([IsAdminRole])
def get_batch(request, batch_code):
    """Get a single batch (Admin only)."""
    batch = Batch.objects(batch_code=batch_code, is_active=True).first()
    if not batch:
        return Response(
            {'error': 'Batch not found'},
            status=status.HTTP_404_NOT_FOUND
        )
    return Response({"success": True, "batch": BatchSerializer(batch).data})


@api_view(['PUT', 'PATCH'])
@permission_classes([IsAdminRole])
def update_batch(request, batch_code):
    """Update a batch (Admin only)."""
    batch = Batch.objects(batch_code=batch_code, is_active=True).first()
    if not batch:
        return Response(
            {'error': 'Batch not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    new_name = (request.data.get('name') or '').strip()
    new_code = (request.data.get('batch_code') or batch.batch_code).strip()

    if not new_name or not new_code:
        return Response(
            {'error': 'Batch code and name are required'},
            status=status.HTTP_400_BAD_REQUEST
        )

    if new_code != batch.batch_code:
        if Batch.objects(batch_code=new_code).first():
            return Response(
                {'error': 'Batch with this code already exists'},
                status=status.HTTP_400_BAD_REQUEST
            )
        old_code = batch.batch_code
        batch.batch_code = new_code
        batch.name = new_name
        batch.save()
        User.objects(batch=old_code).update(set__batch=new_code)
        Quiz.objects(batch=old_code).update(set__batch=new_code)
        QuizAttempt.objects(batch=old_code).update(set__batch=new_code)
    else:
        batch.name = new_name
        batch.save()

    return Response({
        "success": True,
        "message": "Batch updated successfully",
        "batch": BatchSerializer(batch).data,
    })


@api_view(['DELETE'])
@permission_classes([IsAdminRole])
def delete_batch(request, batch_code):
    """Soft-delete a batch (Admin only)."""
    batch = Batch.objects(batch_code=batch_code, is_active=True).first()
    if not batch:
        return Response(
            {'error': 'Batch not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    batch.is_active = False
    batch.save()

    return Response({
        "success": True,
        "message": "Batch deleted successfully",
    })


# ==================== QUIZ MANAGEMENT (ADMIN) ====================

@api_view(['POST'])
@permission_classes([IsAdminRole])
def create_quiz(request):
    """Create a new quiz (Admin only)"""
    
    serializer = QuizSerializer(data=request.data)
    if serializer.is_valid():
        # Validate batch exists
        batch_code = serializer.validated_data['batch']
        if not Batch.objects(batch_code=batch_code).first():
            return Response(
                {'error': f'Batch {batch_code} does not exist'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Validate questions
        questions = serializer.validated_data['questions']
        if not questions or len(questions) == 0:
            return Response(
                {'error': 'Quiz must have at least one question'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        for i, q in enumerate(questions):
            if len(q['options']) < 2:
                return Response(
                    {'error': f'Question {i+1} must have at least 2 options'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            if q['correct_answer'] < 0 or q['correct_answer'] >= len(q['options']):
                return Response(
                    {'error': f'Question {i+1} has invalid correct answer index'},
                    status=status.HTTP_400_BAD_REQUEST
                )
        
        quiz_data = serializer.validated_data.copy()
        quiz_data['created_by'] = request.user.username
        quiz = serializer.create(quiz_data)
        
        return Response(
            {
                "success": True,
                "message": "Quiz created successfully",
                "quiz_id": str(quiz.id),
                "total_points": quiz.total_points
            },
            status=status.HTTP_201_CREATED
        )
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_quizzes(request):
    """List all quizzes (Admin sees all, Student sees their batch)"""
   
    batch = request.GET.get('batch')  # Optional filter
    
    user = request.user
    
    submitted_quiz_ids = set()

    # Admin sees all quizzes, Student sees only unattempted quizzes in their batch
    if user.role.upper() == 'ADMIN':
        if batch:
            quizzes = Quiz.objects(batch=batch, is_active=True).order_by('-created_at')
        else:
            quizzes = Quiz.objects(is_active=True).order_by('-created_at')
    else:
        user_batch = batch or user.batch
        if not user_batch:
            return Response(
                {"success": True, "quizzes": [], "message": "No batch assigned to user"}
            )
        quizzes = Quiz.objects(batch=user_batch, is_active=True).order_by('-created_at')
        submitted_quiz_ids = set(
            attempt.quiz_id
            for attempt in QuizAttempt.objects(
                student_username=user.username,
                is_submitted=True
            ).only('quiz_id')
        )
    
    quiz_list = []
    for quiz in quizzes:
        if str(quiz.id) in submitted_quiz_ids:
            continue
        quiz_data = {
            'id': str(quiz.id),
            'title': quiz.title,
            'description': quiz.description or '',
            'batch': quiz.batch,
            'total_points': quiz.total_points,
            'duration_minutes': quiz.duration_minutes,
            'created_at': quiz.created_at.isoformat() if quiz.created_at else None,
            'is_active': quiz.is_active,
            'start_date': quiz.start_date.isoformat() if quiz.start_date else None,
            'end_date': quiz.end_date.isoformat() if quiz.end_date else None,
            'question_count': len(quiz.questions)
        }
        quiz_list.append(quiz_data)
    
    return Response({"success": True, "quizzes": quiz_list})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_quiz(request, quiz_id):
    """Get quiz details with questions (for taking quiz)"""
    
    try:
        quiz = Quiz.objects.get(id=ObjectId(quiz_id), is_active=True)
    except (InvalidId, Quiz.DoesNotExist):
        return Response(
            {'error': 'Quiz not found'},
            status=status.HTTP_404_NOT_FOUND
        )
    
    user = request.user
    
    # Check if student belongs to the quiz's batch
    # if user.role.upper() != 'ADMIN' and user.batch != quiz.batch:
    #     return Response(
    #         {'error': 'You do not have access to this quiz'},
    #         status=status.HTTP_403_FORBIDDEN
    #     )
    
    # Check if quiz is within time window (students only; admins can always view/edit)
    if user.role.upper() != 'ADMIN':
        now = datetime.now(timezone.utc)
        if quiz.start_date and now < _ensure_utc(quiz.start_date):
            return Response(
                {'error': 'Quiz has not started yet'},
                status=status.HTTP_400_BAD_REQUEST
            )
        if quiz.end_date and now > _ensure_utc(quiz.end_date):
            return Response(
                {'error': 'Quiz has expired'},
                status=status.HTTP_400_BAD_REQUEST
            )
    
    # Check if student already attempted
    attempt = QuizAttempt.objects(
        student_username=user.username,
        quiz_id=str(quiz.id),
        is_submitted=True
    ).first()
    
    if attempt and user.role.upper() != 'ADMIN':
        return Response(
            {'error': 'You have already submitted this quiz'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Return quiz without correct answers for students
    questions_data = []
    for q in quiz.questions:
        question = {
            'question_text': q.question_text,
            'options': q.options,
            'points': q.points
        }
        # Only include correct answer for admin
        if user.role.upper() == 'ADMIN':
            question['correct_answer'] = q.correct_answer
        questions_data.append(question)
    
    quiz_data = {
        'id': str(quiz.id),
        'title': quiz.title,
        'description': quiz.description or '',
        'batch': quiz.batch,
        'total_points': quiz.total_points,
        'duration_minutes': quiz.duration_minutes,
        'questions': questions_data,
        'start_date': _ensure_utc(quiz.start_date).isoformat() if quiz.start_date else None,
        'end_date': _ensure_utc(quiz.end_date).isoformat() if quiz.end_date else None,
    }
    
    return Response({"success": True, "quiz": quiz_data})


# =====================================================
# HELPER FUNCTIONS
# =====================================================

def _ensure_utc(dt):
    """Attach UTC timezone to naive datetimes returned by MongoEngine."""
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def is_admin(user):
    return user.role.upper() == 'ADMIN'


# =====================================================
# START QUIZ
# =====================================================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def start_quiz(request):
    """Start a quiz attempt (track start time)."""

    user = request.user
    quiz_id = request.data.get('quiz_id')

    if not quiz_id:
        return Response(
            {'error': 'quiz_id required'},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        quiz = Quiz.objects.get(
            id=ObjectId(quiz_id),
            is_active=True
        )

    except (InvalidId, Quiz.DoesNotExist):
        return Response(
            {'error': 'Quiz not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Check batch access
    if not is_admin(user) and user.batch != quiz.batch:
        return Response(
            {'error': 'You do not have access to this quiz'},
            status=status.HTTP_403_FORBIDDEN
        )

    now = datetime.now(timezone.utc)

    # Check quiz start date
    if quiz.start_date and now < _ensure_utc(quiz.start_date):
        return Response(
            {'error': 'Quiz has not started yet'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Check quiz end date
    if quiz.end_date and now > _ensure_utc(quiz.end_date):
        return Response(
            {'error': 'Quiz has expired'},
            status=status.HTTP_400_BAD_REQUEST
        )

    username = user.username

    # Check already submitted attempt
    existing_attempt = QuizAttempt.objects(
        student_username=username,
        quiz_id=quiz_id,
        is_submitted=True
    ).first()

    if existing_attempt:
        return Response(
            {'error': 'You have already submitted this quiz'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Check existing unfinished attempt
    attempt = QuizAttempt.objects(
        student_username=username,
        quiz_id=quiz_id,
        is_submitted=False
    ).first()

    # Create new attempt only if one doesn't exist
    if not attempt:

        attempt = QuizAttempt(
            student_username=username,
            quiz_id=quiz_id,
            batch=user.batch or quiz.batch,
            started_at=now,
            answers=[],
            submitted_at=None,
            time_taken_minutes=0
        )

        attempt.save()

    return Response({
        "success": True,
        "message": "Quiz started",
        "attempt_id": str(attempt.id),
        "started_at": (
            _ensure_utc(attempt.started_at).isoformat()
            if attempt.started_at else None
        ),
        "duration_minutes": quiz.duration_minutes
    })


# =====================================================
# SUBMIT QUIZ
# =====================================================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def submit_quiz(request):
    """Submit quiz answers and calculate score."""

    user = request.user

    serializer = QuizAttemptSerializer(data=request.data)

    if not serializer.is_valid():
        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    quiz_id = serializer.validated_data['quiz_id']
    answers = serializer.validated_data['answers']

    try:
        quiz = Quiz.objects.get(
            id=ObjectId(quiz_id),
            is_active=True
        )

    except (InvalidId, Quiz.DoesNotExist):
        return Response(
            {'error': 'Quiz not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Check batch access
    if not is_admin(user) and user.batch != quiz.batch:
        return Response(
            {'error': 'You do not have access to this quiz'},
            status=status.HTTP_403_FORBIDDEN
        )

    # Validate answer count
    if len(answers) != len(quiz.questions):
        return Response(
            {'error': 'Answer count does not match question count'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Validate answer indexes (-1 represents an unanswered question)
    for i, answer in enumerate(answers):

        if (
            not isinstance(answer, int)
            or isinstance(answer, bool)
            or answer < -1
            or answer >= len(quiz.questions[i].options)
        ):
            return Response(
                {'error': f'Invalid answer for question {i + 1}'},
                status=status.HTTP_400_BAD_REQUEST
            )

    username = user.username

    # Find existing unfinished attempt
    attempt = QuizAttempt.objects(
        student_username=username,
        quiz_id=quiz_id,
        is_submitted=False
    ).first()

    if not attempt:
        return Response(
            {
                'error': 'No active quiz attempt found. Start the quiz first.'
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    if not attempt.started_at:
        return Response(
            {'error': 'Quiz start time not found'},
            status=status.HTTP_400_BAD_REQUEST
        )

    now = datetime.now(timezone.utc)
    started_at = _ensure_utc(attempt.started_at)

    time_diff = now - started_at

    # Check quiz duration (5s grace window for automatic submission network latency)
    if time_diff.total_seconds() > (quiz.duration_minutes * 60) + 5:
        return Response(
            {'error': 'Quiz time has expired'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Check quiz end date
    if quiz.end_date and now > _ensure_utc(quiz.end_date):
        return Response(
            {'error': 'Quiz submission deadline has passed'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Calculate score & earned points (10 pts per correct answer)
    score = 0.0
    total_points = 0.0
    correct_count = 0

    for i, question in enumerate(quiz.questions):

        total_points += question.points

        if answers[i] != -1 and answers[i] == question.correct_answer:
            score += question.points
            correct_count += 1

    earned_points = correct_count * 10

    percentage = (
        (score / total_points) * 100
        if total_points > 0 else 0
    )

    time_taken_minutes = max(0, int(time_diff.total_seconds() / 60))

    # Atomically claim and finalize the unfinished attempt to prevent concurrent double submissions
    updated_attempt = QuizAttempt.objects(
        id=attempt.id,
        is_submitted=False
    ).modify(
        new=True,
        set__answers=answers,
        set__score=score,
        set__total_points=total_points,
        set__percentage=percentage,
        set__submitted_at=now,
        set__is_submitted=True,
        set__time_taken_minutes=time_taken_minutes
    )

    if not updated_attempt:
        return Response(
            {'error': 'Quiz has already been submitted'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Atomically update student's live points (or backfill if not yet synced)
    if getattr(user, 'points_synced', False):
        if earned_points > 0:
            User.objects(id=user.id).update_one(inc__points=earned_points)
    else:
        ensure_student_points_synced(user)

    return Response({
        "success": True,
        "message": "Quiz submitted successfully",
        "score": score,
        "total_points": total_points,
        "percentage": round(percentage, 2),
        "earned_points": earned_points,
        "attempt_id": str(updated_attempt.id)
    })


# =====================================================
# GET QUIZ RESULTS
# =====================================================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_quiz_results(request, quiz_id):
    """Get results for a specific quiz.
    
    Admin: Sees all student results.
    Student: Sees only their own result.
    """

    user = request.user

    try:
        quiz = Quiz.objects.get(
            id=ObjectId(quiz_id)
        )

    except (InvalidId, Quiz.DoesNotExist):
        return Response(
            {'error': 'Quiz not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    if is_admin(user):

        attempts = QuizAttempt.objects(
            quiz_id=quiz_id,
            is_submitted=True
        ).order_by('-submitted_at')

    else:

        attempts = QuizAttempt.objects(
            quiz_id=quiz_id,
            student_username=user.username,
            is_submitted=True
        ).order_by('-submitted_at')

    results = []

    for attempt in attempts:

        results.append({
            'id': str(attempt.id),
            'student_username': attempt.student_username,
            'batch': attempt.batch,
            'score': attempt.score,
            'total_points': attempt.total_points,
            'percentage': round(attempt.percentage, 2),
            'submitted_at': (
                attempt.submitted_at.isoformat()
                if attempt.submitted_at else None
            ),
            'time_taken_minutes': attempt.time_taken_minutes
        })

    return Response({
        "success": True,
        "quiz_title": quiz.title,
        "results": results
    })


# =====================================================
# GET STUDENT RESULTS
# =====================================================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_student_results(request):
    """Get authenticated student's quiz results."""

    user = request.user

    attempts = QuizAttempt.objects(
        student_username=user.username,
        is_submitted=True
    ).order_by('-submitted_at')

    results = []

    for attempt in attempts:

        try:
            quiz = Quiz.objects.get(
                id=ObjectId(attempt.quiz_id)
            )

            quiz_title = quiz.title

        except (InvalidId, Quiz.DoesNotExist):
            quiz_title = "Unknown Quiz"

        results.append({
            'id': str(attempt.id),
            'quiz_id': attempt.quiz_id,
            'quiz_title': quiz_title,
            'score': attempt.score,
            'total_points': attempt.total_points,
            'percentage': round(attempt.percentage, 2),
            'submitted_at': (
                attempt.submitted_at.isoformat()
                if attempt.submitted_at else None
            ),
            'time_taken_minutes': attempt.time_taken_minutes
        })

    return Response({
        "success": True,
        "results": results
    })


# =====================================================
# BATCH-WISE RESULTS (ADMIN)
# =====================================================

@api_view(['GET'])
@permission_classes([IsAdminRole])
def get_batch_results(request):
    """Get all results grouped by batch (Admin only)."""

    batch = request.query_params.get('batch')
    quiz_id = request.query_params.get('quiz_id')

    filters = {'is_submitted': True}
    if batch:
        filters['batch'] = batch
    if quiz_id:
        filters['quiz_id'] = quiz_id

    attempts = QuizAttempt.objects(**filters).order_by('-submitted_at')

    batch_results = {}

    for attempt in attempts:

        batch_code = attempt.batch

        if batch_code not in batch_results:

            batch_results[batch_code] = {
                'batch': batch_code,
                'total_attempts': 0,
                'students': [],
                'quizzes': {}
            }

        batch_results[batch_code]['total_attempts'] += 1

        # Get quiz information
        try:

            quiz = Quiz.objects.get(
                id=ObjectId(attempt.quiz_id)
            )

            quiz_title = quiz.title

        except (InvalidId, Quiz.DoesNotExist):

            quiz_title = "Unknown Quiz"

        if quiz_title not in batch_results[batch_code]['quizzes']:

            batch_results[batch_code]['quizzes'][quiz_title] = []

        result_data = {
            'id': str(attempt.id),
            'student_username': attempt.student_username,
            'quiz_id': attempt.quiz_id,
            'quiz_title': quiz_title,
            'score': attempt.score,
            'total_points': attempt.total_points,
            'percentage': round(attempt.percentage, 2),
            'submitted_at': (
                attempt.submitted_at.isoformat()
                if attempt.submitted_at else None
            )
        }

        batch_results[batch_code]['quizzes'][quiz_title].append(
            result_data
        )

        # Track unique students
        if (
            attempt.student_username
            not in batch_results[batch_code]['students']
        ):

            batch_results[batch_code]['students'].append(
                attempt.student_username
            )

    # Convert dictionary into list
    result_list = []

    for batch_code, data in batch_results.items():

        data['student_count'] = len(data['students'])

        result_list.append(data)

    return Response({
        "success": True,
        "batch_results": result_list
    })


# =====================================================
# GET STUDENT ATTEMPTS
# =====================================================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_student_attempts(request):
    """Get all submitted quiz attempts for a student.
    
    Admin: Can view any student's attempts.
    Student: Can view only their own attempts.
    """

    user = request.user

    student_username = request.query_params.get(
        'student_username'
    )

    # Students can only view their own attempts
    if not is_admin(user):

        student_username = user.username

    # Admin must provide a student username
    elif not student_username:

        return Response(
            {'error': 'student_username required'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Verify student exists
    student = User.objects(
        username=student_username
    ).first()

    if not student:

        return Response(
            {'error': 'Student not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    attempts = QuizAttempt.objects(
        student_username=student_username,
        is_submitted=True
    ).order_by('-submitted_at')

    results = []

    for attempt in attempts:

        try:

            quiz = Quiz.objects.get(
                id=ObjectId(attempt.quiz_id)
            )

            quiz_title = quiz.title

        except (InvalidId, Quiz.DoesNotExist):

            quiz_title = "Unknown Quiz"

        results.append({
            'id': str(attempt.id),
            'quiz_id': attempt.quiz_id,
            'quiz_title': quiz_title,
            'batch': attempt.batch,
            'score': attempt.score,
            'total_points': attempt.total_points,
            'percentage': round(attempt.percentage, 2),
            'submitted_at': (
                attempt.submitted_at.isoformat()
                if attempt.submitted_at else None
            ),
            'time_taken_minutes': attempt.time_taken_minutes
        })

    return Response({
        "success": True,
        "student_username": student_username,
        "attempts": results
    })

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def review_attempt(request, attempt_id):
    """Return question-by-question review for a submitted quiz attempt."""

    user = request.user

    try:
        attempt = QuizAttempt.objects.get(
            id=ObjectId(attempt_id),
            is_submitted=True
        )
    except (InvalidId, QuizAttempt.DoesNotExist):
        return Response(
            {'error': 'Quiz attempt not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    if not is_admin(user) and attempt.student_username != user.username:
        return Response(
            {'error': 'You do not have permission to review this attempt'},
            status=status.HTTP_403_FORBIDDEN
        )

    try:
        quiz = Quiz.objects.get(id=ObjectId(attempt.quiz_id))
    except (InvalidId, Quiz.DoesNotExist):
        return Response(
            {'error': 'Quiz not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    questions_review = []
    answers = attempt.answers or []

    for i, question in enumerate(quiz.questions):
        selected_answer = answers[i] if i < len(answers) else -1
        is_correct = (
            selected_answer != -1
            and selected_answer == question.correct_answer
        )
        questions_review.append({
            'question_index': i,
            'question_text': question.question_text,
            'options': question.options,
            'points': question.points,
            'selected_answer': selected_answer,
            'correct_answer': question.correct_answer,
            'is_correct': is_correct,
        })

    return Response({
        "success": True,
        "review": {
            "attempt_id": str(attempt.id),
            "quiz_id": attempt.quiz_id,
            "quiz_title": quiz.title,
            "quiz_description": quiz.description or "",
            "student_username": attempt.student_username,
            "batch": attempt.batch,
            "score": attempt.score,
            "total_points": attempt.total_points,
            "percentage": round(attempt.percentage, 2),
            "submitted_at": (
                _ensure_utc(attempt.submitted_at).isoformat()
                if attempt.submitted_at else None
            ),
            "time_taken_minutes": attempt.time_taken_minutes,
            "questions": questions_review,
        }
    })


# ==================== QUIZ MANAGEMENT (ADMIN UPDATE / DELETE) ====================

@api_view(['PUT', 'PATCH'])
@permission_classes([IsAdminRole])
def update_quiz(request, quiz_id):
    """Update an existing quiz (Admin only)."""

    try:
        quiz = Quiz.objects.get(id=ObjectId(quiz_id), is_active=True)
    except (InvalidId, Quiz.DoesNotExist):
        return Response(
            {'error': 'Quiz not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    serializer = QuizSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    data = serializer.validated_data
    batch_code = data['batch']
    if not Batch.objects(batch_code=batch_code).first():
        return Response(
            {'error': f'Batch {batch_code} does not exist'},
            status=status.HTTP_400_BAD_REQUEST
        )

    questions = data['questions']
    if not questions:
        return Response(
            {'error': 'Quiz must have at least one question'},
            status=status.HTTP_400_BAD_REQUEST
        )

    for i, q in enumerate(questions):
        if len(q['options']) < 2:
            return Response(
                {'error': f'Question {i + 1} must have at least 2 options'},
                status=status.HTTP_400_BAD_REQUEST
            )
        if q['correct_answer'] < 0 or q['correct_answer'] >= len(q['options']):
            return Response(
                {'error': f'Question {i + 1} has invalid correct answer index'},
                status=status.HTTP_400_BAD_REQUEST
            )

    quiz.title = data['title']
    quiz.description = data.get('description', '')
    quiz.batch = batch_code
    quiz.duration_minutes = data.get('duration_minutes', quiz.duration_minutes)
    quiz.start_date = data.get('start_date', None)
    quiz.end_date = data.get('end_date', None)
    quiz.questions = [Question(**q) for q in questions]
    quiz.calculate_total_points()
    quiz.save()

    return Response({
        "success": True,
        "message": "Quiz updated successfully",
        "quiz_id": str(quiz.id),
        "total_points": quiz.total_points,
    })


@api_view(['DELETE'])
@permission_classes([IsAdminRole])
def delete_quiz(request, quiz_id):
    """Soft-delete a quiz (Admin only)."""

    try:
        quiz = Quiz.objects.get(id=ObjectId(quiz_id), is_active=True)
    except (InvalidId, Quiz.DoesNotExist):
        return Response(
            {'error': 'Quiz not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    quiz.is_active = False
    quiz.save()

    return Response({
        "success": True,
        "message": "Quiz deleted successfully",
    })


# ==================== STUDENT MANAGEMENT (ADMIN) ====================

def _serialize_student(student):
    return {
        'id': str(student.id),
        'username': student.username,
        'email': student.email,
        'role': student.role,
        'batch': student.batch or '',
        'full_name': student.full_name or '',
        'education': student.education or '',
        'other_info': student.other_info or '',
        'is_active': student.is_active,
        'created_at': (
            _ensure_utc(student.created_at).isoformat()
            if student.created_at else None
        ),
    }


@api_view(['GET'])
@permission_classes([IsAdminRole])
def list_students(request):
    """List all students (Admin only)."""
    students = User.objects(role__iexact="STUDENT").order_by('-created_at')
    return Response({
        "success": True,
        "students": [_serialize_student(s) for s in students],
    })


@api_view(['GET'])
@permission_classes([IsAdminRole])
def get_student(request, student_id):
    """Get a single student's full details (Admin only)."""
    try:
        student = User.objects.get(id=ObjectId(student_id), role__iexact="STUDENT")
    except (InvalidId, User.DoesNotExist):
        return Response(
            {'error': 'Student not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    return Response({
        "success": True,
        "student": _serialize_student(student),
    })


@api_view(['PUT', 'PATCH'])
@permission_classes([IsAdminRole])
def update_student(request, student_id):
    """Update a student's details except username (Admin only)."""
    try:
        student = User.objects.get(id=ObjectId(student_id), role__iexact="STUDENT")
    except (InvalidId, User.DoesNotExist):
        return Response(
            {'error': 'Student not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    serializer = UserProfileSerializer(data=request.data, partial=True)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    data = serializer.validated_data

    if 'email' in data:
        existing = User.objects(email=data['email']).first()
        if existing and existing.id != student.id:
            return Response(
                {'error': 'Email already exists'},
                status=status.HTTP_400_BAD_REQUEST
            )
        student.email = data['email']

    if 'batch' in data:
        student.batch = data['batch']
    if 'full_name' in data:
        student.full_name = data['full_name']
    if 'education' in data:
        student.education = data['education']
    if 'other_info' in data:
        student.other_info = data['other_info']
    if 'is_active' in request.data and isinstance(request.data.get('is_active'), bool):
        student.is_active = request.data.get('is_active')

    student.save()

    return Response({
        "success": True,
        "message": "Student updated successfully",
        "student": _serialize_student(student),
    })


@api_view(['DELETE'])
@permission_classes([IsAdminRole])
def delete_student(request, student_id):
    """Delete a student account (Admin only)."""
    try:
        student = User.objects.get(id=ObjectId(student_id), role__iexact="STUDENT")
    except (InvalidId, User.DoesNotExist):
        return Response(
            {'error': 'Student not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    student.delete()

    return Response({
        "success": True,
        "message": "Student deleted successfully",
    })


# ==================== QUIZ DASHBOARD VIEWS ====================

from .dashboard_service import (
    get_student_stats,
    get_admin_stats,
    ensure_student_points_synced,
    sync_all_unsynced_students,
)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_leaderboard(request):
    """Return batch-wise or global-wise student leaderboard ordered by points."""
    user = request.user
    scope = request.query_params.get('scope', 'batch').lower()

    if scope not in ('batch', 'global'):
        scope = 'batch'

    if scope == 'batch':
        if not user.batch:
            return Response({
                "success": True,
                "scope": "batch",
                "batch": None,
                "message": "No batch assigned to your profile yet.",
                "leaderboard": [],
                "current_user_rank": None,
                "current_user_points": ensure_student_points_synced(user) if user.role.upper() != "ADMIN" else 0,
            })

        sync_all_unsynced_students(batch=user.batch)
        students = list(
            User.objects(
                role__iexact="STUDENT",
                is_active=True,
                batch=user.batch,
            ).order_by('-points', 'username')
        )
    else:
        sync_all_unsynced_students()
        students = list(
            User.objects(
                role__iexact="STUDENT",
                is_active=True,
            ).order_by('-points', 'username')
        )

    leaderboard = []
    current_user_rank = None
    current_user_points = 0

    prev_points = None
    current_rank = 0

    for idx, student in enumerate(students, start=1):
        pts = student.points or 0
        if prev_points is None or pts != prev_points:
            current_rank = idx
            prev_points = pts

        is_current = student.username == user.username
        if is_current:
            current_user_rank = current_rank
            current_user_points = pts

        leaderboard.append({
            "rank": current_rank,
            "username": student.username,
            "full_name": student.full_name or student.username,
            "batch": student.batch or "",
            "points": pts,
            "is_current_user": is_current,
        })

    return Response({
        "success": True,
        "scope": scope,
        "batch": user.batch or None,
        "leaderboard": leaderboard,
        "current_user_rank": current_user_rank,
        "current_user_points": current_user_points,
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard_stats(request):

    user = request.user

    if user.role.upper() == "ADMIN":
        stats = get_admin_stats()
    else:
        stats = get_student_stats(user)

    return Response({
        "success": True,
        "role": user.role,
        "stats": stats
    })
