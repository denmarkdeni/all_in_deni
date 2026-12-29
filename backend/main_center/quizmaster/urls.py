# from django.urls import path, include
# from quizmaster import views
# from rest_framework.routers import DefaultRouter

# router = DefaultRouter()
# router.register(r'students', views.StudentViewSet)

# urlpatterns = [
#     path('', include(router.urls)),
#     path('login/', views.login_view, name='login'),
# ]

from django.urls import path
from . import views

urlpatterns = [
    # Authentication
    path('register/', views.register_user, name='register'),
    path('login/', views.login_user, name='login'),
    path('me/', views.current_user, name='current_user'),
    path('logout/', views.logout_user, name='logout'),
    path('refresh/', views.refresh_token, name='refresh_token'),
    
    # User Profile
    path('profile/', views.get_user_profile, name='get_user_profile'),
    path('profile/update/', views.update_user_profile, name='update_user_profile'),
    
    # Batch Management
    path('batches/', views.list_batches, name='list_batches'),
    path('batches/create/', views.create_batch, name='create_batch'),
    path('batches/<str:batch_code>/', views.get_batch, name='get_batch'),
    path('batches/<str:batch_code>/update/', views.update_batch, name='update_batch'),
    path('batches/<str:batch_code>/delete/', views.delete_batch, name='delete_batch'),
    
    # Quiz Management
    path('quizzes/', views.list_quizzes, name='list_quizzes'),
    path('quiz/create/', views.create_quiz, name='create_quiz'),
    
    path('start-quiz/', views.start_quiz, name='start_quiz'),
    path('submit-quiz/', views.submit_quiz, name='submit_quiz'),

    path('quiz/<str:quiz_id>/get/', views.get_quiz, name='get_quiz'),
    path('quiz/<str:quiz_id>/update/', views.update_quiz, name='update_quiz'),
    path('quiz/<str:quiz_id>/delete/', views.delete_quiz, name='delete_quiz'),
    path('quiz-results/<str:quiz_id>/', views.get_quiz_results, name='get_quiz_results'),
    
    path('students/', views.list_students, name='list_students'),
    path('students/<str:student_id>/', views.get_student, name='get_student'),
    path('students/<str:student_id>/update/', views.update_student, name='update_student'),
    path('students/<str:student_id>/delete/', views.delete_student, name='delete_student'),
    
    path('attempts/', views.get_student_attempts, name='get_student_attempts'),
    path('attempts/<str:attempt_id>/review/', views.review_attempt, name='review_attempt'),
    path('student-results/', views.get_student_results, name='get_student_results'),

    # Batch-wise Results (Admin)
    path('batch-results/', views.get_batch_results, name='get_batch_results'),

    path('dashboard/stats/',views.dashboard_stats,name='dashboard_stats'),
    path('leaderboard/', views.get_leaderboard, name='get_leaderboard'),
]
