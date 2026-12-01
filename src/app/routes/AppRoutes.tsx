import { Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "../../features/auth/pages/LoginPage";
import ForgotPasswordPage from "../../features/auth/pages/ForgotPasswordPage";
import ResetPasswordPage from "../../features/auth/pages/ResetPasswordPage";
import RegisterPage from "../../features/auth/pages/RegisterPage";
import HomePage from "../../features/user/home/HomePage";

import DashboardPage from "../../features/admin/dashboard/DashboardPage";
import ProtectedRoute from "./ProtectedRoute";
import AdminLayout from "../../shared/layouts/AdminLayout";
import UserLayout from "../../shared/layouts/UserLayout";
import CoursePage from "../../features/admin/courses/CoursePage";
import ProfilePage from "../../features/user/profile/ProfilePage";
import ManagementCoursePage from "../../features/admin/courses/ManagementCoursePage";
import LessonFormPage from "../../features/admin/lessons/LessonFormPage";
import LessonDetailPage from "../../features/admin/lessons/LessonDetailPage";
import LessonDetailFormPage from "../../features/admin/lessons/LessonDetailFormPage";

import CoursePageUser from "../../features/user/courses/CoursePage";
import MyCoursesPage from "../../features/user/courses/MyCoursesPage";
import CourseDetailPage from "../../features/user/courses/CourseDetailPage";
import CourseLearningPage from "../../features/user/courses/CourseLearningPage";
import PaymentResultPage from "../../features/user/courses/PaymentResultPage";
import WritingPage from "../../features/user/ai-evaluation/WritingPage";
import TeacherManagementPage from "../../features/admin/management/TeacherManagementPage";
import StudentManagementPage from "../../features/admin/management/StudentManagementPage";
import LessonManagementPage from "../../features/admin/lessons/LessonManagementPage";
import AssignmentManagementPage from "../../features/admin/courses/AssignmentManagementPage";
import ReportsPage from "../../features/admin/reports/ReportsPage";
import WritingAIPage from "../../features/admin/dashboard/WritingAIPage";
import SpeakingAIPage from "../../features/admin/dashboard/SpeakingAIPage";
import SpeakingPage from "../../features/user/ai-evaluation/SpeakingPage";
import VocabularyPage from "../../features/user/vocabulary/VocabularyPage";
import VocabularyAdminPage from "../../features/admin/vocabulary/VocabularyAdminPage";
import SettingsPage from "../../features/user/settings/SettingsPage";
import { MistakeNotebookPage } from "../../features/user/mistake-notebook/MistakeNotebookPage";
import { ProgressPage } from "../../features/user/progress/ProgressPage";
import { StudyPlanPage } from "../../features/user/study-plan/StudyPlanPage";
import { SpeakingConversationPage } from "../../features/user/practice/SpeakingConversationPage";
import { FlashcardsPage, VocabularyReviewPage } from "../../features/user/vocabulary/VocabularyStudyPages";
import { ReadingListeningPracticeCenterPage } from "../../features/user/practice/ReadingListeningPracticeCenterPage";

function AppRoutes() {
    return (
        <Routes>

            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/register" element={<RegisterPage />} />

            /*Student route */
            <Route path="/" element={<UserLayout />} >
                <Route index element={<Navigate to="/home" replace />} />
                <Route path="/home" element={<HomePage />} />
                <Route path="/courses" element={<CoursePageUser />} />
                <Route path="/my-courses" element={<MyCoursesPage />} />
                <Route path="/courses/:courseId" element={<CourseDetailPage />} />
                <Route path="/courses/:courseId/learn" element={<CourseLearningPage />} />
                <Route path="/payment/result" element={<PaymentResultPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="/writingAI" element={<WritingPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/speakingAI" element={<SpeakingPage />} />
                <Route path="/vocabulary" element={<VocabularyPage />} />
                <Route path="/progress" element={<ProtectedRoute allowedRoles={["user"]}><ProgressPage /></ProtectedRoute>} />
                <Route path="/study-plan" element={<ProtectedRoute allowedRoles={["user"]}><StudyPlanPage /></ProtectedRoute>} />
                <Route path="/mistake-notebook" element={<ProtectedRoute allowedRoles={["user"]}><MistakeNotebookPage /></ProtectedRoute>} />
                <Route path="/practice-center" element={<ProtectedRoute allowedRoles={["user"]}><ReadingListeningPracticeCenterPage /></ProtectedRoute>} />
                <Route path="/speaking-conversation" element={<ProtectedRoute allowedRoles={["user"]}><SpeakingConversationPage /></ProtectedRoute>} />
                <Route path="/flashcards" element={<ProtectedRoute allowedRoles={["user"]}><FlashcardsPage /></ProtectedRoute>} />
                <Route path="/vocabulary/review" element={<ProtectedRoute allowedRoles={["user"]}><VocabularyReviewPage /></ProtectedRoute>} />
            </Route>

            /*Admin  route */
            <Route
                path="/admin"
                element={
                    <ProtectedRoute allowedRoles={["admin"]}>
                        <AdminLayout />
                    </ProtectedRoute>
                }
            >
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="writingAI" element={<WritingAIPage />} />
                <Route path="speakingAI" element={<SpeakingAIPage />} />
                <Route path="vocabulary" element={<VocabularyAdminPage />} />
                <Route path="teachers" element={<TeacherManagementPage />} />
                <Route path="students" element={<StudentManagementPage />} />
                <Route path="courses" element={<CoursePage />} />
                <Route path="lessons" element={<LessonManagementPage />} />
                <Route path="lessons/create" element={<LessonFormPage />} />
                <Route path="lessons/:lessonId/edit" element={<LessonFormPage />} />
                <Route path="assignments" element={<AssignmentManagementPage />} />
                <Route path="reports" element={<ReportsPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="settings" element={<SettingsPage isAdmin />} />
                <Route path="/admin/courses/:courseId" element={<ManagementCoursePage />} />
                <Route path="/admin/courses/:courseId/lessons/create" element={<LessonFormPage />} />
                <Route path="/admin/courses/:courseId/lessons/:lessonId/edit" element={<LessonFormPage />} />
                <Route path="/admin/courses/:courseId/lessons/:lessonId/details" element={<LessonDetailPage />}/>
                <Route path="/admin/courses/:courseId/lessons/:lessonId/details/create" element={<LessonDetailFormPage />}/>
                <Route path="/admin/courses/:courseId/lessons/:lessonId/details/:detailId/edit" element={<LessonDetailFormPage />}/>
                
            </Route>

        </Routes>


    );
}

export default AppRoutes;
