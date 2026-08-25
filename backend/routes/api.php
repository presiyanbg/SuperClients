<?php

use App\Http\Controllers\FrontendDataController;
use App\Http\Middleware\AllowFrontendCors;
use Illuminate\Support\Facades\Route;

Route::middleware(['api', AllowFrontendCors::class])->group(function () {
    Route::get('/clients', [FrontendDataController::class, 'clients']);
    Route::get('/jobs', [FrontendDataController::class, 'jobs']);
    Route::get('/expenses', [FrontendDataController::class, 'expenses']);
});

use App\Http\Controllers\Api\V1\ClientController;
use App\Http\Controllers\Api\V1\JobController;
use App\Http\Controllers\Api\V1\ExpenseController;

Route::prefix('v1')->middleware(['api', 'auth:sanctum', AllowFrontendCors::class])->group(function () {
    Route::apiResource('clients', ClientController::class);
    Route::apiResource('jobs', JobController::class);
    Route::patch('jobs/{job}/date', [JobController::class, 'patchDate']);
    Route::apiResource('expenses', ExpenseController::class);
});

// Auth (token-based)
use App\Http\Controllers\Api\V1\AuthController;

Route::prefix('v1')->middleware(['api', AllowFrontendCors::class])->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);
});

Route::prefix('v1')->middleware(['api', 'auth:sanctum', AllowFrontendCors::class])->group(function () {
    Route::post('logout', [AuthController::class, 'logout']);
    Route::get('user', [AuthController::class, 'user']);
});
