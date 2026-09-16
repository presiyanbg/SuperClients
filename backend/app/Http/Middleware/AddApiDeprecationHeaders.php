<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AddApiDeprecationHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        return $next($request)
            ->header('Deprecation', 'true')
            ->header('Sunset', 'Wed, 16 Sep 2027 00:00:00 GMT')
            ->header('Link', '</api/v1>; rel="successor-version"');
    }
}
