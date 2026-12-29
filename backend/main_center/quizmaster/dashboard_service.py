from bson import ObjectId
from bson.errors import InvalidId
from .models import User, Quiz, QuizAttempt, Batch


def ensure_student_points_synced(user):
    """Backfill User.points from historical submitted attempts once (10 pts per correct answer)."""
    if getattr(user, "points_synced", False):
        return user.points or 0

    submitted_attempts = QuizAttempt.objects(
        student_username=user.username,
        is_submitted=True,
    )

    quiz_cache = {}
    total_correct = 0

    for attempt in submitted_attempts:
        qid = attempt.quiz_id
        if qid not in quiz_cache:
            try:
                quiz_cache[qid] = Quiz.objects(id=ObjectId(qid)).first()
            except InvalidId:
                quiz_cache[qid] = None

        quiz = quiz_cache[qid]
        if not quiz:
            continue

        answers = attempt.answers or []
        for i, question in enumerate(quiz.questions):
            if i < len(answers) and answers[i] != -1 and answers[i] == question.correct_answer:
                total_correct += 1

    total_points = total_correct * 10
    User.objects(id=user.id).update_one(
        set__points=total_points,
        set__points_synced=True,
    )
    user.points = total_points
    user.points_synced = True
    return total_points


def sync_all_unsynced_students(batch=None):
    """Ensure all active students in scope have points synced."""
    query = {"role__iexact": "STUDENT", "is_active": True, "points_synced__ne": True}
    if batch:
        query["batch"] = batch
    for student in User.objects(**query):
        ensure_student_points_synced(student)


def _build_student_cards(quizzes_attempted, average_score, batch_rank, total_quizzes, points):
    if total_quizzes == 0:
        completed_card = {
            "value": quizzes_attempted,
            "title": "No Quizzes Yet",
            "subtitle": "New quizzes are on the way!",
        }
    elif quizzes_attempted == 0:
        completed_card = {
            "value": quizzes_attempted,
            "title": "Ready to Begin",
            "subtitle": f"0 of {total_quizzes} done — take your first quiz!",
        }
    elif quizzes_attempted >= total_quizzes:
        completed_card = {
            "value": quizzes_attempted,
            "title": "All Quizzes Mastered!",
            "subtitle": f"All {total_quizzes} completed — you are a master!",
        }
    elif (quizzes_attempted / total_quizzes) >= 0.5:
        completed_card = {
            "value": quizzes_attempted,
            "title": "Great Momentum",
            "subtitle": f"{quizzes_attempted} of {total_quizzes} done — keep the pace!",
        }
    else:
        completed_card = {
            "value": quizzes_attempted,
            "title": "More Quizzes Await",
            "subtitle": f"{quizzes_attempted} of {total_quizzes} done — keep going!",
        }

    rounded_avg = round(average_score, 2)
    if quizzes_attempted == 0:
        average_card = {
            "value": f"{rounded_avg}%",
            "title": "No Score Yet",
            "subtitle": "Complete a quiz to unlock your average.",
        }
    elif rounded_avg >= 80:
        average_card = {
            "value": f"{rounded_avg}%",
            "title": "Splendid Mastery!",
            "subtitle": "Above 80% — you are truly worth it!",
        }
    elif rounded_avg >= 50:
        average_card = {
            "value": f"{rounded_avg}%",
            "title": "Good Progress",
            "subtitle": "Above 50% — you can still move higher!",
        }
    else:
        average_card = {
            "value": f"{rounded_avg}%",
            "title": "Needs Improvement",
            "subtitle": "Below 50% — review and bounce back!",
        }

    if batch_rank is None:
        rank_card = {
            "value": "N/A",
            "title": "Unranked Yet",
            "subtitle": "Attempt a quiz to enter the leaderboard.",
        }
    elif batch_rank == 1:
        rank_card = {
            "value": f"#{batch_rank}",
            "title": "Batch Topper!",
            "subtitle": "Rank #1 — leading the pack!",
        }
    elif batch_rank <= 3:
        rank_card = {
            "value": f"#{batch_rank}",
            "title": "Top Contender",
            "subtitle": "Podium spot — #1 is within reach!",
        }
    else:
        rank_card = {
            "value": f"#{batch_rank}",
            "title": "Rising Challenger",
            "subtitle": "Keep climbing the batch leaderboard!",
        }

    if points == 0:
        points_card = {
            "value": points,
            "title": "Start Earning Points",
            "subtitle": "10 pts for every correct answer!",
        }
    elif points < 100:
        points_card = {
            "value": points,
            "title": "Points Earned",
            "subtitle": "Keep answering correctly to level up!",
        }
    elif points < 300:
        points_card = {
            "value": points,
            "title": "Strong Scorer",
            "subtitle": "Great point tally — climb the leaderboard!",
        }
    else:
        points_card = {
            "value": points,
            "title": "Point Master!",
            "subtitle": "Outstanding score across quizzes!",
        }

    return {
        "completed": completed_card,
        "average": average_card,
        "rank": rank_card,
        "points": points_card,
    }


def _build_admin_cards(total_quizzes, total_students, total_batches, total_attempts):
    if total_quizzes == 0:
        quizzes_card = {
            "value": total_quizzes,
            "title": "No Quizzes Created",
            "subtitle": "Create your first quiz to engage students.",
        }
    elif total_quizzes < 5:
        quizzes_card = {
            "value": total_quizzes,
            "title": "Growing Quiz Bank",
            "subtitle": "Add more quizzes to challenge your batches.",
        }
    else:
        quizzes_card = {
            "value": total_quizzes,
            "title": "Rich Quiz Bank",
            "subtitle": "Great collection ready for students!",
        }

    if total_students == 0:
        students_card = {
            "value": total_students,
            "title": "No Active Students",
            "subtitle": "Waiting for students to join.",
        }
    elif total_students < 10:
        students_card = {
            "value": total_students,
            "title": "Growing Community",
            "subtitle": "Active learners on the platform.",
        }
    else:
        students_card = {
            "value": total_students,
            "title": "Thriving Classroom",
            "subtitle": "Strong active student base!",
        }

    if total_batches == 0:
        batches_card = {
            "value": total_batches,
            "title": "No Active Batches",
            "subtitle": "Create a batch to organize students.",
        }
    elif total_batches == 1:
        batches_card = {
            "value": total_batches,
            "title": "1 Active Batch",
            "subtitle": "Add more batches as your cohorts grow.",
        }
    else:
        batches_card = {
            "value": total_batches,
            "title": "Organized Cohorts",
            "subtitle": "Batches running smoothly.",
        }

    if total_attempts == 0:
        attempts_card = {
            "value": total_attempts,
            "title": "No Attempts Yet",
            "subtitle": "Student submissions will appear here.",
        }
    elif total_attempts < 10:
        attempts_card = {
            "value": total_attempts,
            "title": "Early Engagement",
            "subtitle": "Students are starting to submit quizzes.",
        }
    else:
        attempts_card = {
            "value": total_attempts,
            "title": "High Engagement",
            "subtitle": "Awesome participation across quizzes!",
        }

    return {
        "quizzes": quizzes_card,
        "students": students_card,
        "batches": batches_card,
        "attempts": attempts_card,
    }


def get_student_stats(user):

    points = ensure_student_points_synced(user)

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

    # Total active quizzes across all batches
    total_quizzes = Quiz.objects(
        is_active=True
    ).count()

    # Calculate batch rank based on points
    batch_rank = None

    if user.batch:
        sync_all_unsynced_students(batch=user.batch)
        higher_count = User.objects(
            role__iexact="STUDENT",
            is_active=True,
            batch=user.batch,
            points__gt=points,
        ).count()
        batch_rank = 1 + higher_count

    return {
        "quizzes_attempted": quizzes_attempted,
        "average_score": round(average_score, 2),
        "batch_rank": batch_rank,
        "points": points,
        "cards": _build_student_cards(
            quizzes_attempted,
            average_score,
            batch_rank,
            total_quizzes,
            points,
        ),
    }


def get_admin_stats():

    total_quizzes = Quiz.objects(is_active=True).count()

    total_students = User.objects(
        role__iexact="STUDENT",
        is_active=True
    ).count()

    total_batches = Batch.objects(
        is_active=True
    ).count()

    total_attempts = QuizAttempt.objects(
        is_submitted=True
    ).count()

    return {
        "total_quizzes": total_quizzes,
        "total_students": total_students,
        "total_batches": total_batches,
        "total_attempts": total_attempts,
        "cards": _build_admin_cards(
            total_quizzes,
            total_students,
            total_batches,
            total_attempts,
        ),
    }