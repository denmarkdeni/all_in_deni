from .models import User, Quiz, QuizAttempt


def get_student_stats(user):

    # All submitted attempts by this student
    attempts = QuizAttempt.objects(
        student_username=user.username,
        is_submitted=True
    )

    quizzes_attempted = len(set(
        attempt.quiz_id for attempt in attempts
    ))

    average_score = (
        sum(a.percentage for a in attempts) / len(attempts)
        if attempts else 0
    )

    # Total active quizzes assigned to this batch
    total_quizzes = Quiz.objects(
        batch=user.batch,
        is_active=True
    ).count() if user.batch else 0

    # Calculate batch rank
    batch_rank = None

    if user.batch and attempts:

        batch_attempts = QuizAttempt.objects(
            batch=user.batch,
            is_submitted=True
        )

        student_scores = {}

        for attempt in batch_attempts:
            student_scores.setdefault(
                attempt.student_username, []
            ).append(attempt.percentage)

        # Average score of each student
        student_averages = {
            username: sum(scores) / len(scores)
            for username, scores in student_scores.items()
        }

        # Competition ranking: 1, 2, 2, 4
        batch_rank = 1 + sum(
            score > average_score
            for score in student_averages.values()
        )

    return {
        "quizzes_attempted": quizzes_attempted,
        "average_score": round(average_score, 2),
        "batch_rank": batch_rank,
        "total_quizzes": total_quizzes
    }


def get_admin_stats():

    total_quizzes = Quiz.objects.count()

    total_students = User.objects(
        role__iexact="STUDENT",
        is_active=True
    ).count()

    attempts = list(
        QuizAttempt.objects(
            is_submitted=True
        ).only("percentage")
    )

    total_attempts = len(attempts)

    platform_average = (
        sum(a.percentage for a in attempts) / total_attempts
        if total_attempts else 0
    )

    return {
        "total_quizzes": total_quizzes,
        "total_students": total_students,
        "platform_average": round(platform_average, 2),
        "total_attempts": total_attempts
    }