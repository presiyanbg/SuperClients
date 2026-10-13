<?php

namespace Tests;

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Foundation\Application;

trait CreatesApplication
{
    /**
     * Creates the application.
     */
    public function createApplication(): Application
    {
        $app = require __DIR__ . '/../bootstrap/app.php';

        $app->make(Kernel::class)->bootstrap();

        $connection = (string) $app['config']->get('database.default');
        $database = (string) $app['config']->get("database.connections.{$connection}.database");
        $usesDisposableDatabase = $database === ':memory:' || str_ends_with($database, '_test');
        if (! $app->environment('testing') || ! $usesDisposableDatabase) {
            throw new \RuntimeException(
                'Refusing to run tests outside the testing environment and a disposable test database.',
            );
        }

        return $app;
    }
}
