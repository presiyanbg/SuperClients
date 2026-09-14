<?php

namespace App\Providers;

use App\Contracts\ArchiveRepositoryInterface;
use App\Models\ClientStatus;
use App\Models\TaskPriority;
use App\Models\User;
use App\Repositories\EloquentArchiveRepository;
use Illuminate\Support\Facades\Event;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Support\ServiceProvider;
use SocialiteProviders\Apple\Provider;
use SocialiteProviders\Manager\SocialiteWasCalled;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(ArchiveRepositoryInterface::class, EloquentArchiveRepository::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        ResetPassword::createUrlUsing(fn (User $user, string $token) => rtrim((string) env('FRONTEND_URL', config('app.url')), '/')
            . '/reset-password?token='.$token.'&email='.urlencode($user->email));

        Event::listen(function (SocialiteWasCalled $event): void {
            $event->extendSocialite('apple', Provider::class);
            $event->extendSocialite('yahoo', \SocialiteProviders\Yahoo\Provider::class);
        });

        User::created(function (User $user) {
            foreach (['Lead', 'Active', 'Inactive'] as $order => $name) {
                ClientStatus::withoutGlobalScopes()->create([
                    'user_id' => $user->id,
                    'name' => $name,
                    'sort_order' => $order,
                ]);
            }
            foreach (['Low', 'Medium', 'High'] as $order => $name) {
                TaskPriority::withoutGlobalScopes()->create([
                    'user_id' => $user->id,
                    'name' => $name,
                    'sort_order' => $order,
                ]);
            }
        });
    }
}
