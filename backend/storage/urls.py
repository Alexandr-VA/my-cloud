from django.urls import path
from . import views

urlpatterns = [
    path('', views.FileListView.as_view(), name='file-list'),
    path('<int:pk>/', views.FileDetailView.as_view(), name='file-detail'),
    path('<int:pk>/download/', views.FileDownloadView.as_view(), name='file-download'),
    path('<int:pk>/link/', views.FilePublicLinkView.as_view(), name='file-public-link'),
    path('public/<uuid:token>/', views.PublicDownloadView.as_view(), name='file-public-download'),
]