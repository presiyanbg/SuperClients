<?php

use App\Http\Controllers\FrontendDataController;
use App\Http\Middleware\AllowFrontendCors;
use Illuminate\Support\Facades\Route;

Route::middleware(['api', AllowFrontendCors::class])->group(function () {
    Route::get('/clients', [FrontendDataController::class, 'clients']);
    Route::get('/jobs', [FrontendDataController::class, 'jobs']);
    Route::get('/expenses', [FrontendDataController::class, 'expenses']);
});
