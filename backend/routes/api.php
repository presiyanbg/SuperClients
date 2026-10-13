<?php

use App\Http\Controllers\Api\V1\ClientController;
use App\Http\Controllers\Api\V1\ClientStatusController;
use App\Http\Controllers\Api\V1\ExpenseCategoryController;
use App\Http\Controllers\Api\V1\ExpenseController;
use App\Http\Controllers\Api\V1\MomentController;
use App\Http\Controllers\Api\V1\NoteController;
use App\Http\Controllers\Api\V1\PaymentController;
use App\Http\Controllers\Api\V1\StatisticsController;
use App\Http\Controllers\Api\V1\BalanceController;
use App\Http\Controllers\Api\V1\TaskController;
use App\Http\Controllers\Api\V1\TaskPriorityController;
use App\Http\Controllers\Api\V1\ReportController;
use App\Http\Controllers\Api\V1\ClientErrorController;
use App\Http\Controllers\Api\V1\ArchiveController;
use App\Http\Controllers\Api\Admin\AdminController;
use App\Http\Middleware\AllowFrontendCors;
use App\Http\Middleware\AddApiDeprecationHeaders;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->middleware(['api', 'auth:sanctum', 'active', AllowFrontendCors::class])->group(function () {
    Route::get('statistics', StatisticsController::class);
    Route::get('balance', BalanceController::class);
    Route::get('archive/records', [ArchiveController::class, 'index']);
    Route::get('archive/records/{entityType}/{id}', [ArchiveController::class, 'show']);
    Route::post('archive/records', [ArchiveController::class, 'archive']);
    Route::post('archive/records/restore', [ArchiveController::class, 'restore']);
    Route::delete('archive/records', [ArchiveController::class, 'destroy']);
    Route::apiResource('clients', ClientController::class);
    Route::post('clients/{client}/restore', [ClientController::class, 'restore']);
    Route::apiResource('client-statuses', ClientStatusController::class);
    Route::apiResource('task-priorities', TaskPriorityController::class);
    Route::get('tasks/calendar', [TaskController::class, 'calendar']);
    Route::get('tasks/unassigned', [TaskController::class, 'unassigned']);
    Route::patch('tasks/{task}/occurrences/{occurrenceDate}', [TaskController::class, 'updateOccurrence']);
    Route::delete('tasks/{task}/occurrences/{occurrenceDate}', [TaskController::class, 'destroyOccurrence']);
    Route::apiResource('tasks', TaskController::class);
    Route::apiResource('notes', NoteController::class)->only(['index', 'store']);
    Route::apiResource('moments', MomentController::class)->except(['show']);
    Route::patch('tasks/{task}/date', [TaskController::class, 'patchDate']);
    Route::patch('tasks/{task}/schedule', [TaskController::class, 'patchSchedule']);
    Route::apiResource('expenses', ExpenseController::class);
    Route::apiResource('expense-categories', ExpenseCategoryController::class);
    Route::get('payments/export', [PaymentController::class, 'export']);
    Route::apiResource('payments', PaymentController::class);
    Route::post('reports', [ReportController::class, 'store']);
    Route::get('report-notifications', [ReportController::class, 'notifications']);
    Route::post('reports/{report}/messages', [ReportController::class, 'reply']);
    Route::patch('reports/{report}/notifications/read', [ReportController::class, 'markRead']);
});

// Auth (token-based)
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\OauthController;

Route::match(['get', 'post'], 'auth/{provider}/callback', [OauthController::class, 'callback'])->middleware('throttle:oauth-auth');
Route::get('auth/{provider}/redirect', [OauthController::class, 'redirect'])->middleware('throttle:oauth-auth');
Route::get('report-screenshots/{report}', [ReportController::class, 'screenshot'])
    ->middleware('signed:relative')
    ->name('report-screenshot');

Route::prefix('v1')->middleware(['api', AllowFrontendCors::class])->group(function () {
    Route::post('register', [AuthController::class, 'register'])->middleware('throttle:auth-register');
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:auth-login');
    Route::post('forgot-password', [AuthController::class, 'requestPasswordReset'])->middleware('throttle:password-reset-request');
    Route::post('reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:password-reset');
    Route::post('client-errors', [ClientErrorController::class, 'store'])->middleware('throttle:client-errors');
});

Route::prefix('v1')->middleware(['api', 'auth:sanctum', 'active', AllowFrontendCors::class])->group(function () {
    Route::post('logout', [AuthController::class, 'logout']);
    Route::get('user', [AuthController::class, 'user']);
    Route::put('user', [AuthController::class, 'update']);
    Route::post('user/onboarding/complete', [AuthController::class, 'completeOnboarding']);
    Route::get('oauth-providers', [OauthController::class, 'index']);
    Route::post('oauth-providers/{provider}/link', [OauthController::class, 'link']);
    Route::delete('oauth-providers/{oauthProvider}', [OauthController::class, 'destroy']);
});

// Backwards compatible routes (no version prefix)
Route::middleware(['api', 'auth:sanctum', 'active', AllowFrontendCors::class, AddApiDeprecationHeaders::class])->group(function () {
    Route::get('statistics', StatisticsController::class);
    Route::get('balance', BalanceController::class);
    Route::get('archive/records', [ArchiveController::class, 'index']);
    Route::get('archive/records/{entityType}/{id}', [ArchiveController::class, 'show']);
    Route::post('archive/records', [ArchiveController::class, 'archive']);
    Route::post('archive/records/restore', [ArchiveController::class, 'restore']);
    Route::delete('archive/records', [ArchiveController::class, 'destroy']);
    Route::apiResource('clients', ClientController::class);
    Route::post('clients/{client}/restore', [ClientController::class, 'restore']);
    Route::apiResource('client-statuses', ClientStatusController::class);
    Route::apiResource('task-priorities', TaskPriorityController::class);
    Route::get('tasks/calendar', [TaskController::class, 'calendar']);
    Route::get('tasks/unassigned', [TaskController::class, 'unassigned']);
    Route::patch('tasks/{task}/occurrences/{occurrenceDate}', [TaskController::class, 'updateOccurrence']);
    Route::delete('tasks/{task}/occurrences/{occurrenceDate}', [TaskController::class, 'destroyOccurrence']);
    Route::apiResource('tasks', TaskController::class);
    Route::apiResource('notes', NoteController::class)->only(['index', 'store']);
    Route::apiResource('moments', MomentController::class)->except(['show']);
    Route::patch('tasks/{task}/date', [TaskController::class, 'patchDate']);
    Route::patch('tasks/{task}/schedule', [TaskController::class, 'patchSchedule']);
    Route::apiResource('expenses', ExpenseController::class);
    Route::apiResource('expense-categories', ExpenseCategoryController::class);
    Route::get('payments/export', [PaymentController::class, 'export']);
    Route::apiResource('payments', PaymentController::class);
});

Route::prefix('admin')->middleware(['api', 'auth:sanctum', 'active', 'admin', AllowFrontendCors::class])->group(function () {
    Route::get('users', [AdminController::class, 'users']);
    Route::get('users/{user}/statistics', [AdminController::class, 'statistics']);
    Route::post('users/{user}/reset-password', [AdminController::class, 'resetPassword']);
    Route::post('users/{user}/suspend', [AdminController::class, 'suspend']);
    Route::post('users/{user}/reactivate', [AdminController::class, 'reactivate']);
    Route::get('payments', [AdminController::class, 'payments']);
    Route::get('reports', [AdminController::class, 'reports']);
    Route::get('report-notifications', [AdminController::class, 'reportNotifications']);
    Route::patch('reports/{report}', [AdminController::class, 'updateReport']);
    Route::patch('reports/{report}/notifications/read', [AdminController::class, 'markReportNotificationsRead']);
    Route::get('client-errors', [AdminController::class, 'clientErrors']);
});
