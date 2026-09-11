<?php

use App\Http\Middleware\AllowFrontendCors;
use Illuminate\Support\Facades\Route;


use App\Http\Controllers\Api\V1\ClientController;
use App\Http\Controllers\Api\V1\ClientStatusController;
use App\Http\Controllers\Api\V1\JobPriorityController;
use App\Http\Controllers\Api\V1\JobController;
use App\Http\Controllers\Api\V1\MomentController;
use App\Http\Controllers\Api\V1\JobWorkStatusController;
use App\Http\Controllers\Api\V1\ExpenseController;
use App\Http\Controllers\Api\V1\ExpenseStatusController;
use App\Http\Controllers\Api\V1\ExpenseCategoryController;
use App\Http\Controllers\Api\V1\PaymentController;
use App\Http\Controllers\Api\V1\StatisticsController;

Route::prefix('v1')->middleware(['api', 'auth:sanctum', AllowFrontendCors::class])->group(function () {
    Route::get('statistics', StatisticsController::class);
    Route::apiResource('clients', ClientController::class);
    Route::post('clients/{client}/restore', [ClientController::class, 'restore']);
    Route::apiResource('client-statuses', ClientStatusController::class);
    Route::apiResource('job-priorities', JobPriorityController::class);
    Route::get('jobs/calendar', [JobController::class, 'calendar']);
    Route::get('jobs/unassigned', [JobController::class, 'unassigned']);
    Route::apiResource('jobs', JobController::class);
    Route::apiResource('moments', MomentController::class)->except(['show']);
    Route::post('jobs/group', [JobController::class, 'storeGroup']);
    Route::patch('jobs/{job}/date', [JobController::class, 'patchDate']);
    Route::patch('jobs/{job}/schedule', [JobController::class, 'patchSchedule']);
    Route::apiResource('expenses', ExpenseController::class);
    Route::apiResource('expense-categories', ExpenseCategoryController::class);
    Route::apiResource('payments', PaymentController::class);
});

// Auth (token-based)
use App\Http\Controllers\Api\V1\AuthController;

Route::prefix('v1')->middleware(['api', AllowFrontendCors::class])->group(function () {
    Route::post('register', [AuthController::class, 'register'])->middleware('throttle:3,1');
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:6,1');
});

Route::prefix('v1')->middleware(['api', 'auth:sanctum', AllowFrontendCors::class])->group(function () {
    Route::post('logout', [AuthController::class, 'logout']);
    Route::get('user', [AuthController::class, 'user']);
    Route::put('user', [AuthController::class, 'update']);
});

// Backwards compatible routes (no version prefix)
Route::middleware(['api', 'auth:sanctum', AllowFrontendCors::class])->group(function () {
    Route::get('statistics', StatisticsController::class);
    Route::apiResource('clients', ClientController::class);
    Route::post('clients/{client}/restore', [ClientController::class, 'restore']);
    Route::apiResource('client-statuses', ClientStatusController::class);
    Route::apiResource('job-priorities', JobPriorityController::class);
    Route::get('jobs/calendar', [JobController::class, 'calendar']);
    Route::get('jobs/unassigned', [JobController::class, 'unassigned']);
    Route::apiResource('jobs', JobController::class);
    Route::apiResource('moments', MomentController::class)->except(['show']);
    Route::post('jobs/group', [JobController::class, 'storeGroup']);
    Route::patch('jobs/{job}/date', [JobController::class, 'patchDate']);
    Route::patch('jobs/{job}/schedule', [JobController::class, 'patchSchedule']);
    Route::apiResource('expenses', ExpenseController::class);
    Route::apiResource('expense-categories', ExpenseCategoryController::class);
    Route::apiResource('payments', PaymentController::class);
});
