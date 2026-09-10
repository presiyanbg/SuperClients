<?php

namespace App\Providers;

use App\Models\Client;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\Job;
use App\Models\Payment;
use App\Models\ClientStatus;
use App\Models\JobPriority;
use App\Policies\ClientPolicy;
use App\Policies\ExpensePolicy;
use App\Policies\ExpenseCategoryPolicy;
use App\Policies\JobPolicy;
use App\Policies\PaymentPolicy;
use App\Policies\ClientStatusPolicy;
use App\Policies\JobPriorityPolicy;
use Illuminate\Foundation\Support\Providers\AuthServiceProvider as ServiceProvider;

class AuthServiceProvider extends ServiceProvider
{
    protected $policies = [
        Client::class => ClientPolicy::class,
        Expense::class => ExpensePolicy::class,
        ExpenseCategory::class => ExpenseCategoryPolicy::class,
        Job::class => JobPolicy::class,
        Payment::class => PaymentPolicy::class,
        ClientStatus::class => ClientStatusPolicy::class,
        JobPriority::class => JobPriorityPolicy::class,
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
