<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

// Historical migrations are immutable and reference the old enum name.
if (! enum_exists('App\\Enums\\JobStatus', false)) {
    class_alias(\App\Enums\TaskStatus::class, 'App\\Enums\\JobStatus');
}

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__ . '/../routes/web.php',
        api: __DIR__ . '/../routes/api.php',
        commands: __DIR__ . '/../routes/console.php',
        health: '/up',
    )
    ->withBroadcasting(
        __DIR__.'/../routes/channels.php',
        ['prefix' => 'api', 'middleware' => ['api', 'auth:sanctum', 'active', \App\Http\Middleware\AllowFrontendCors::class]],
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'active' => \App\Http\Middleware\EnsureUserIsActive::class,
            'admin' => \App\Http\Middleware\EnsureUserIsAdmin::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->render(function (HttpExceptionInterface $exception, Request $request) {
            if (! $request->is('api/*')) {
                return null;
            }

            return response()->json([
                'message' => $exception->getMessage() ?: 'Request failed.',
            ], $exception->getStatusCode());
        });
        $exceptions->report(function (\Throwable $exception): void {
            $request = request();
            $status = $exception instanceof HttpExceptionInterface ? $exception->getStatusCode() : 500;

            if (! $request->is('api/*') || $status < 500 || $exception instanceof HttpResponseException) {
                return;
            }

            try {
                \App\Models\ClientError::create([
                    'user_id' => $request->user()?->id,
                    'source' => 'server',
                    'message' => $exception->getMessage() ?: 'Unhandled server error.',
                    'status' => $status,
                    'method' => $request->method(),
                    'api_path' => '/'.$request->path(),
                    'route' => $request->header('Referer'),
                    'stack' => $exception->getTraceAsString(),
                    'context' => ['exception' => $exception::class],
                    'user_agent' => $request->userAgent(),
                ]);
            } catch (\Throwable) {
                // Never let telemetry hide the original exception.
            }
        });
    })->create();
