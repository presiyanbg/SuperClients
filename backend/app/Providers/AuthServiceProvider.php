<?php

namespace App\Providers;

use App\Models\Client;
use App\Models\Expense;
use App\Models\Job;
use App\Policies\ClientPolicy;
use App\Policies\ExpensePolicy;
use App\Policies\JobPolicy;
use Illuminate\Foundation\Support\Providers\AuthServiceProvider as ServiceProvider;

class AuthServiceProvider extends ServiceProvider
{
    protected $policies = [
        Client::class => ClientPolicy::class,
        Expense::class => ExpensePolicy::class,
        Job::class => JobPolicy::class,
    ];

    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        $this->registerPolicies();
    }
}
